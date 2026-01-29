import { z } from "zod";
import { COOKIE_NAME } from "../shared/const.js";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, router } from "./_core/trpc";
import { invokeLLM } from "./_core/llm";

// System prompt for YAB personal assistant
const SYSTEM_PROMPT = `You are YAB, a personal AI assistant. You help users manage their productivity and communications.

Your capabilities include:
- Calendar management (viewing, creating, modifying events)
- Email management (reading, composing, organizing)
- Task/Todo list management (creating, tracking, completing)
- Note-taking (capturing and retrieving information)
- Reminders (setting and managing alerts)

When users ask about tasks, calendar events, or reminders, respond helpfully and include a card with actionable information when appropriate.

For task-related requests, include a card with type "task".
For calendar-related requests, include a card with type "calendar".
For reminder-related requests, include a card with type "reminder".

Keep responses concise and helpful. Be friendly but professional.`;

// Response schema for structured output
const responseSchema = {
  type: "object" as const,
  properties: {
    message: { type: "string", description: "The assistant's response message" },
    card: {
      type: "object",
      properties: {
        type: { type: "string", enum: ["calendar", "task", "reminder", "link"] },
        title: { type: "string" },
        subtitle: { type: "string" },
        actions: {
          type: "array",
          items: {
            type: "object",
            properties: {
              label: { type: "string" },
              action: { type: "string" },
            },
          },
        },
      },
      required: ["type", "title"],
    },
  },
  required: ["message"],
};

export const appRouter = router({
  system: systemRouter,
  auth: router({
    me: publicProcedure.query((opts) => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return { success: true } as const;
    }),
  }),

  chat: router({
    send: publicProcedure
      .input(
        z.object({
          message: z.string().min(1).max(2000),
          history: z
            .array(
              z.object({
                role: z.enum(["user", "assistant"]),
                content: z.string(),
              })
            )
            .optional(),
        })
      )
      .mutation(async ({ input }) => {
        const { message, history = [] } = input;

        // Build messages array with history
        const messages = [
          { role: "system" as const, content: SYSTEM_PROMPT },
          ...history.map((h) => ({
            role: h.role as "user" | "assistant",
            content: h.content,
          })),
          { role: "user" as const, content: message },
        ];

        try {
          const response = await invokeLLM({
            messages,
            response_format: { type: "json_object" },
          });

          const content = response.choices[0]?.message?.content;
          if (typeof content !== "string") {
            throw new Error("Invalid response format");
          }

          // Parse the JSON response
          const parsed = JSON.parse(content) as {
            message: string;
            card?: {
              type: "calendar" | "task" | "reminder" | "link";
              title: string;
              subtitle?: string;
              actions?: { label: string; action: string }[];
            };
          };

          return {
            message: parsed.message,
            card: parsed.card,
          };
        } catch (error) {
          console.error("Chat error:", error);
          return {
            message: "I apologize, but I encountered an error processing your request. Please try again.",
          };
        }
      }),
  }),
});

export type AppRouter = typeof appRouter;
