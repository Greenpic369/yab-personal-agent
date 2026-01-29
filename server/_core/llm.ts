import { ENV } from "./env";

// Type definitions
export type Role = "system" | "user" | "assistant" | "tool" | "function";

export interface TextContent {
  type: "text";
  text: string;
}

export interface ImageContent {
  type: "image_url";
  image_url: {
    url: string;
    detail?: "auto" | "low" | "high";
  };
}

export interface FileContent {
  type: "file";
  file: {
    url: string;
    mime_type?: string;
  };
}

export type MessageContent = string | TextContent | ImageContent | FileContent;

export interface Message {
  role: Role;
  content: string | MessageContent[];
  name?: string;
  tool_call_id?: string;
}

export interface Tool {
  type: "function";
  function: {
    name: string;
    description?: string;
    parameters?: Record<string, unknown>;
  };
}

export type ToolChoice =
  | "none"
  | "auto"
  | "required"
  | { type: "function"; function: { name: string } };

export interface ResponseFormat {
  type: "text" | "json_object" | "json_schema";
  json_schema?: {
    name: string;
    strict?: boolean;
    schema: Record<string, unknown>;
  };
}

export interface InvokeParams {
  messages: Message[];
  model?: string;
  maxTokens?: number;
  temperature?: number;
  tools?: Tool[];
  toolChoice?: ToolChoice;
  responseFormat?: ResponseFormat;
}

export interface Choice {
  index: number;
  message: {
    role: string;
    content: string | null;
    tool_calls?: Array<{
      id: string;
      type: "function";
      function: {
        name: string;
        arguments: string;
      };
    }>;
  };
  finish_reason: string;
}

export interface InvokeResult {
  id: string;
  object: string;
  created: number;
  model: string;
  choices: Choice[];
  usage: {
    prompt_tokens: number;
    completion_tokens: number;
    total_tokens: number;
  };
}

// Normalization helpers
function normalizeContent(content: string | MessageContent[]): string | MessageContent[] {
  if (typeof content === "string") {
    return content;
  }

  // Convert array to normalized format
  const normalized = content.map((item) => {
    if (typeof item === "string") {
      return { type: "text" as const, text: item };
    }
    return item;
  });

  // If there's only text content, collapse to a single string for compatibility
  if (normalized.length === 1 && normalized[0].type === "text") {
    return (normalized[0] as TextContent).text;
  }

  return normalized;
}

function normalizeMessage(message: Message): Message {
  const normalized: Message = {
    role: message.role,
    content: normalizeContent(
      typeof message.content === "string" ? message.content : message.content
    ),
  };

  if (message.name) {
    normalized.name = message.name;
  }

  if (message.tool_call_id) {
    normalized.tool_call_id = message.tool_call_id;
  }

  // For tool/function messages, join content as string
  if ((message.role === "tool" || message.role === "function") && Array.isArray(normalized.content)) {
    normalized.content = normalized.content
      .filter((c): c is TextContent => c.type === "text")
      .map((c) => c.text)
      .join("\n");
  }

  return normalized;
}

function normalizeToolChoice(toolChoice: ToolChoice | undefined, tools?: Tool[]): ToolChoice | undefined {
  if (!toolChoice) return undefined;

  if (toolChoice === "required") {
    // "required" mode needs at least one tool
    if (!tools || tools.length === 0) {
      throw new Error("Tool choice 'required' specified but no tools provided");
    }
    // If only one tool, be explicit
    if (tools.length === 1) {
      return {
        type: "function",
        function: { name: tools[0].function.name },
      };
    }
  }

  return toolChoice;
}

function normalizeResponseFormat(format: ResponseFormat | undefined): ResponseFormat | undefined {
  if (!format) return undefined;

  if (format.type === "json_schema" && format.json_schema) {
    return {
      type: "json_schema",
      json_schema: {
        name: format.json_schema.name,
        strict: format.json_schema.strict ?? false,
        schema: format.json_schema.schema,
      },
    };
  }

  return format;
}

// Retry configuration
const DEFAULT_MAX_RETRIES = 3;
const INITIAL_RETRY_DELAY_MS = 1000;
const MAX_RETRY_DELAY_MS = 30000;

// Exponential backoff with jitter
function getRetryDelay(attempt: number): number {
  const exponentialDelay = INITIAL_RETRY_DELAY_MS * Math.pow(2, attempt);
  const cappedDelay = Math.min(exponentialDelay, MAX_RETRY_DELAY_MS);
  // Add jitter (0-25% of delay)
  const jitter = cappedDelay * 0.25 * Math.random();
  return cappedDelay + jitter;
}

// Check if error is retryable
function isRetryableError(error: unknown): boolean {
  if (error instanceof Error) {
    const message = error.message.toLowerCase();
    // Retry on network errors, rate limits, and temporary server errors
    return (
      message.includes("network") ||
      message.includes("timeout") ||
      message.includes("econnreset") ||
      message.includes("rate limit") ||
      message.includes("429") ||
      message.includes("500") ||
      message.includes("502") ||
      message.includes("503") ||
      message.includes("504")
    );
  }
  return false;
}

// Sleep utility
function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// Main LLM invocation function
export async function invokeLLM(params: InvokeParams): Promise<InvokeResult> {
  const apiUrl = ENV.forgeApiUrl || "https://forge.manus.im/v1/chat/completions";
  const apiKey = ENV.forgeApiKey;

  if (!apiKey) {
    throw new Error("BUILT_IN_FORGE_API_KEY is not configured");
  }

  const normalizedMessages = params.messages.map(normalizeMessage);
  const normalizedToolChoice = normalizeToolChoice(params.toolChoice, params.tools);
  const normalizedResponseFormat = normalizeResponseFormat(params.responseFormat);

  const payload: Record<string, unknown> = {
    model: params.model || "gemini-2.5-flash",
    messages: normalizedMessages,
    max_tokens: params.maxTokens || 32768,
  };

  if (params.temperature !== undefined) {
    payload.temperature = params.temperature;
  }

  if (params.tools && params.tools.length > 0) {
    payload.tools = params.tools;
  }

  if (normalizedToolChoice) {
    payload.tool_choice = normalizedToolChoice;
  }

  if (normalizedResponseFormat) {
    payload.response_format = normalizedResponseFormat;
  }

  // Add thinking budget for extended reasoning
  payload.thinking = {
    type: "enabled",
    budget_tokens: 128,
  };

  return invokeLLMWithRetry(apiUrl, apiKey, payload, DEFAULT_MAX_RETRIES);
}

async function invokeLLMWithRetry(
  apiUrl: string,
  apiKey: string,
  payload: Record<string, unknown>,
  maxRetries: number
): Promise<InvokeResult> {
  let lastError: Error | null = null;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      const response = await fetch(apiUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const errorText = await response.text();
        const error = new Error(`LLM API error (${response.status}): ${errorText}`);

        // Check if we should retry
        if (attempt < maxRetries && (response.status >= 500 || response.status === 429)) {
          console.warn(`[LLM] Attempt ${attempt + 1} failed, retrying...`, error.message);
          lastError = error;
          await sleep(getRetryDelay(attempt));
          continue;
        }

        throw error;
      }

      const result: InvokeResult = await response.json();
      return result;
    } catch (error) {
      lastError = error instanceof Error ? error : new Error(String(error));

      // Check if we should retry
      if (attempt < maxRetries && isRetryableError(error)) {
        console.warn(`[LLM] Attempt ${attempt + 1} failed, retrying...`, lastError.message);
        await sleep(getRetryDelay(attempt));
        continue;
      }

      throw lastError;
    }
  }

  throw lastError || new Error("Max retries exceeded");
}

// Convenience function for simple text completion
export async function generateText(
  systemPrompt: string,
  userMessage: string,
  options?: Partial<InvokeParams>
): Promise<string> {
  const result = await invokeLLM({
    messages: [
      { role: "system", content: systemPrompt },
      { role: "user", content: userMessage },
    ],
    ...options,
  });

  const content = result.choices[0]?.message?.content;
  if (!content) {
    throw new Error("No content in LLM response");
  }

  return content;
}

// Convenience function for JSON completion
export async function generateJSON<T>(
  systemPrompt: string,
  userMessage: string,
  schema: Record<string, unknown>,
  options?: Partial<InvokeParams>
): Promise<T> {
  const result = await invokeLLM({
    messages: [
      { role: "system", content: systemPrompt },
      { role: "user", content: userMessage },
    ],
    responseFormat: {
      type: "json_schema",
      json_schema: {
        name: "response",
        strict: true,
        schema,
      },
    },
    ...options,
  });

  const content = result.choices[0]?.message?.content;
  if (!content) {
    throw new Error("No content in LLM response");
  }

  return JSON.parse(content) as T;
}
