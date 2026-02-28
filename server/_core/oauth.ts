import type { Express, Request, Response } from "express";
import { ENV } from "./env";
import { upsertUser, getUserByOpenId } from "../db";
import type { InsertUser } from "../../drizzle/schema";
import { sdk } from "./sdk";
import { COOKIE_NAME } from "../../shared/const";

// Session configuration - security-conscious defaults
const SESSION_EXPIRY_MS = 7 * 24 * 60 * 60 * 1000; // 7 days (not 1 year!)
const REFRESH_THRESHOLD_MS = 24 * 60 * 60 * 1000; // Refresh if < 1 day left

interface TokenResponse {
  access_token: string;
  token_type: string;
  expires_in: number;
  refresh_token?: string;
  id_token?: string;
}

interface UserInfo {
  sub: string;
  name?: string;
  email?: string;
  picture?: string;
}

// Utility functions
function getQueryParam(req: Request, key: string): string | undefined {
  const value = req.query[key];
  return typeof value === "string" ? value : undefined;
}

function buildCookieOptions(maxAge: number = SESSION_EXPIRY_MS) {
  return {
    httpOnly: true,
    secure: ENV.isProduction,
    sameSite: ENV.isProduction ? ("strict" as const) : ("lax" as const),
    maxAge,
    path: "/",
  };
}

async function syncUser(userInfo: UserInfo): Promise<InsertUser & { id?: number }> {
  const userData: InsertUser = {
    openId: userInfo.sub,
    name: userInfo.name ?? null,
    email: userInfo.email ?? null,
    lastSignedIn: new Date(),
  };

  await upsertUser(userData);
  const user = await getUserByOpenId(userInfo.sub);

  return user ?? userData;
}

function buildUserResponse(user: InsertUser & { id?: number }) {
  return {
    id: user.id,
    openId: user.openId,
    name: user.name,
    email: user.email,
    role: user.role,
  };
}

async function exchangeCodeForTokens(code: string, redirectUri: string): Promise<TokenResponse> {
  const response = await fetch(`${ENV.oAuthServerUrl}/oauth/token`, {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: new URLSearchParams({
      grant_type: "authorization_code",
      code,
      redirect_uri: redirectUri,
      client_id: ENV.appId,
    }),
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`Token exchange failed: ${error}`);
  }

  return response.json();
}

async function getUserInfoFromProvider(accessToken: string): Promise<UserInfo> {
  const response = await fetch(`${ENV.oAuthServerUrl}/oauth/userinfo`, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });

  if (!response.ok) {
    throw new Error("Failed to fetch user info");
  }

  return response.json();
}

export function registerOAuthRoutes(app: Express) {
  // Web OAuth callback - exchanges code, creates a signed JWT session, and redirects
  app.get("/api/oauth/callback", async (req: Request, res: Response) => {
    try {
      const code = getQueryParam(req, "code");
      const state = getQueryParam(req, "state");

      if (!code) {
        return res.status(400).json({ error: "Missing authorization code" });
      }

      const redirectUri = `${req.protocol}://${req.get("host")}/api/oauth/callback`;
      const tokens = await exchangeCodeForTokens(code, redirectUri);
      const userInfo = await getUserInfoFromProvider(tokens.access_token);
      await syncUser(userInfo);

      // Create a signed JWT session (expires in 7 days) stored under shared cookie name
      const sessionToken = await sdk.signSession(
        { openId: userInfo.sub, appId: ENV.appId, name: userInfo.name ?? "" },
        { expiresInMs: SESSION_EXPIRY_MS },
      );

      res.cookie(COOKIE_NAME, sessionToken, buildCookieOptions());

      // Redirect to frontend
      const frontendUrl = state || "http://localhost:8081";
      res.redirect(frontendUrl);
    } catch (error) {
      console.error("[OAuth] Callback error:", error);
      res.status(500).json({ error: "Authentication failed" });
    }
  });

  // Mobile OAuth exchange - returns JSON with signed JWT session token
  app.get("/api/oauth/mobile", async (req: Request, res: Response) => {
    try {
      const code = getQueryParam(req, "code");

      if (!code) {
        return res.status(400).json({ error: "Missing authorization code" });
      }

      const redirectUri = `${req.protocol}://${req.get("host")}/api/oauth/mobile`;
      const tokens = await exchangeCodeForTokens(code, redirectUri);
      const userInfo = await getUserInfoFromProvider(tokens.access_token);
      const user = await syncUser(userInfo);

      // Create a signed JWT session (expires in 7 days)
      const sessionToken = await sdk.signSession(
        { openId: userInfo.sub, appId: ENV.appId, name: userInfo.name ?? "" },
        { expiresInMs: SESSION_EXPIRY_MS },
      );

      res.json({
        user: buildUserResponse(user),
        token: sessionToken,
        // app_session_id alias for backward compatibility with native client
        app_session_id: sessionToken,
        expiresIn: SESSION_EXPIRY_MS / 1000,
      });
    } catch (error) {
      console.error("[OAuth] Mobile exchange error:", error);
      res.status(500).json({ error: "Authentication failed" });
    }
  });

  // Get current user - also refreshes session proactively if close to expiry
  app.get("/api/auth/me", async (req: Request, res: Response) => {
    try {
      // Try cookie first, then Bearer token
      let token = req.cookies?.[COOKIE_NAME];

      if (!token) {
        const authHeader = req.headers.authorization;
        if (authHeader?.startsWith("Bearer ")) {
          token = authHeader.slice(7);
        }
      }

      if (!token) {
        return res.status(401).json({ error: "Not authenticated" });
      }

      const result = await sdk.verifySessionWithExpiry(token);
      if (!result) {
        return res.status(401).json({ error: "Invalid or expired session" });
      }

      const { session, expiresAt } = result;
      const user = await getUserByOpenId(session.openId);

      if (!user) {
        return res.status(401).json({ error: "User not found" });
      }

      // Proactively refresh the session if it is close to expiry
      const timeUntilExpiry = expiresAt - Date.now();
      if (timeUntilExpiry > 0 && timeUntilExpiry < REFRESH_THRESHOLD_MS) {
        const refreshed = await sdk.signSession(
          { openId: session.openId, appId: session.appId, name: session.name },
          { expiresInMs: SESSION_EXPIRY_MS },
        );
        res.cookie(COOKIE_NAME, refreshed, buildCookieOptions());
      }

      res.json({ user: buildUserResponse(user) });
    } catch (error) {
      console.error("[Auth] Get user error:", error);
      res.status(401).json({ error: "Invalid session" });
    }
  });

  // Explicitly refresh session token (useful for native clients)
  app.post("/api/auth/refresh", async (req: Request, res: Response) => {
    try {
      const token = req.cookies?.[COOKIE_NAME];

      if (!token) {
        return res.status(401).json({ error: "Not authenticated" });
      }

      const session = await sdk.verifySession(token);
      if (!session) {
        return res.status(401).json({ error: "Invalid or expired session" });
      }

      const refreshed = await sdk.signSession(
        { openId: session.openId, appId: session.appId, name: session.name },
        { expiresInMs: SESSION_EXPIRY_MS },
      );

      res.cookie(COOKIE_NAME, refreshed, buildCookieOptions());
      res.json({ success: true, expiresIn: SESSION_EXPIRY_MS / 1000 });
    } catch (error) {
      console.error("[Auth] Refresh error:", error);
      res.status(401).json({ error: "Session refresh failed" });
    }
  });

  // Establish session from Bearer token (for iframe previews)
  app.post("/api/auth/session", async (req: Request, res: Response) => {
    try {
      const authHeader = req.headers.authorization;
      if (!authHeader?.startsWith("Bearer ")) {
        return res.status(401).json({ error: "Missing Bearer token" });
      }

      const accessToken = authHeader.slice(7);
      const userInfo = await getUserInfoFromProvider(accessToken);
      await syncUser(userInfo);

      // Create a signed JWT session
      const sessionToken = await sdk.signSession(
        { openId: userInfo.sub, appId: ENV.appId, name: userInfo.name ?? "" },
        { expiresInMs: SESSION_EXPIRY_MS },
      );

      res.cookie(COOKIE_NAME, sessionToken, buildCookieOptions());
      res.json({ success: true });
    } catch (error) {
      console.error("[Auth] Session establishment error:", error);
      res.status(401).json({ error: "Invalid token" });
    }
  });

  // Logout - clear session
  app.post("/api/auth/logout", (_req: Request, res: Response) => {
    res.cookie(COOKIE_NAME, "", { ...buildCookieOptions(-1), maxAge: -1 });
    res.json({ success: true });
  });
}
