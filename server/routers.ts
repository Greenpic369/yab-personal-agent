import { z } from "zod";
import { publicProcedure, router } from "./_core/trpc";
import { invokeLLM } from "./_core/llm";
import type { Message } from "./_core/llm";

// Input sanitization utility
function sanitizeInput(input: string): string {
  return input
    // Remove null bytes
    .replace(/\0/g, "")
    // Normalize unicode
    .normalize("NFC")
    // Trim whitespace
    .trim();
}

// Rate limiting map (simple in-memory, use Redis in production)
const rateLimitMap = new Map<string, { count: number; resetTime: number }>();
const RATE_LIMIT_WINDOW_MS = 60 * 1000; // 1 minute
const RATE_LIMIT_MAX_REQUESTS = 30;

function checkRateLimit(userId: string): boolean {
  const now = Date.now();
  const userLimit = rateLimitMap.get(userId);

  if (!userLimit || now > userLimit.resetTime) {
    rateLimitMap.set(userId, { count: 1, resetTime: now + RATE_LIMIT_WINDOW_MS });
    return true;
  }

  if (userLimit.count >= RATE_LIMIT_MAX_REQUESTS) {
    return false;
  }

  userLimit.count++;
  return true;
}

const systemPrompt = `You are YAB (Your AI Buddy), a helpful personal assistant. You help users manage their:
- Calendar management (viewing, creating, modifying events)
- Email management (reading, composing, organizing)
- Task/Todo list management
- Notes and reminders
- General productivity tasks

Always be helpful, concise, and friendly. When users ask about tasks, calendar events, or similar items, provide clear and actionable responses.

IMPORTANT: Always respond in valid JSON format with the following structure:
{
  "message": "Your text response here",
  "card": null or { "type": "calendar|task|reminder|link", "title": "...", "subtitle": "...", "action": "..." }
}`;

const responseSchema = z.object({
  message: z.string(),
  card: z
    .object({
      type: z.enum(["calendar", "task", "reminder", "link"]),
      title: z.string(),
      subtitle: z.string().optional(),
      action: z.string().optional(),
    })
    .nullable()
    .optional(),
});

export const appRouter = router({
  system: router({
    health: publicProcedure.query(() => ({ status: "ok", timestamp: new Date().toISOString() })),
  }),

  auth: router({
    me: publicProcedure.query(async ({ ctx }) => {
      return ctx.user ?? null;
    }),
    logout: publicProcedure.mutation(async ({ ctx }) => {
      ctx.clearSessionCookie?.();
      return { success: true };
    }),
  }),

  chat: router({
    send: publicProcedure
      .input(
        z.object({
          message: z.string().min(1).max(2000),
          conversationHistory: z
            .array(
              z.object({
                role: z.enum(["user", "assistant"]),
                content: z.string(),
              })
            )
            .optional()
            .default([]),
        })
      )
      .mutation(async ({ input, ctx }) => {
        // Rate limiting check
        const userId = ctx.user?.openId ?? ctx.sessionId ?? "anonymous";
        if (!checkRateLimit(userId)) {
          return {
            message: "You're sending messages too quickly. Please wait a moment and try again.",
            card: null,
          };
        }

        // Sanitize user input
        const sanitizedMessage = sanitizeInput(input.message);

        // Validate sanitized input
        if (!sanitizedMessage || sanitizedMessage.length === 0) {
          return {
            message: "Your message appears to be empty. Please try again.",
            card: null,
          };
        }

        // Build messages array with conversation history
        const messages: Message[] = [
          { role: "system", content: systemPrompt },
          ...input.conversationHistory.slice(-10).map((msg) => ({
            role: msg.role as "user" | "assistant",
            content: sanitizeInput(msg.content),
          })),
          { role: "user", content: sanitizedMessage },
        ];

        try {
          const result = await invokeLLM({
            messages,
            responseFormat: {
              type: "json_schema",
              json_schema: {
                name: "assistant_response",
                strict: true,
                schema: {
                  type: "object",
                  properties: {
                    message: { type: "string" },
                    card: {
                      type: ["object", "null"],
                      properties: {
                        type: { type: "string", enum: ["calendar", "task", "reminder", "link"] },
                        title: { type: "string" },
                        subtitle: { type: "string" },
                        action: { type: "string" },
                      },
                      required: ["type", "title"],
                    },
                  },
                  required: ["message"],
                  additionalProperties: false,
                },
              },
            },
          });

          const content = result.choices[0]?.message?.content;
          if (!content) {
            throw new Error("No response content from LLM");
          }

          const parsed = responseSchema.safeParse(JSON.parse(content));
          if (!parsed.success) {
            console.error("[Chat] Failed to parse LLM response:", parsed.error);
            return {
              message: content,
              card: null,
            };
          }

          return parsed.data;
        } catch (error) {
          console.error("[Chat] Error invoking LLM:", error);
          return {
            message: "I apologize, but I encountered an error processing your request. Please try again.",
            card: null,
          };
        }
      }),
  }),
});

export type AppRouter = typeof appRouter;
