import type { AiServiceCapabilities } from "@/types/ai";

/** Browser never holds OpenAI keys — only public capability flags. */
export const AI_FIXTURE_FLAG = "NEXT_PUBLIC_USE_AI_FIXTURES";

export function aiFixturesAllowed(explicit?: boolean): boolean {
  if (typeof explicit === "boolean") return explicit;
  if (process.env.NEXT_PUBLIC_USE_AI_FIXTURES === "false") return false;
  if (process.env.NEXT_PUBLIC_USE_AI_FIXTURES === "true") return true;
  if (process.env.NEXT_PUBLIC_USE_CATALOG_FIXTURES === "true") return true;
  return process.env.NODE_ENV !== "production";
}

/**
 * Image attach UI is off until a backend capability endpoint says otherwise.
 * Never enable solely because a Stitch mock showed a paperclip.
 */
export function aiImageAttachmentsEnabled(): boolean {
  return process.env.NEXT_PUBLIC_AI_IMAGE_ATTACHMENTS === "true";
}

export function getAiCapabilities(): AiServiceCapabilities {
  return {
    streaming: true,
    imageAttachments: aiImageAttachmentsEnabled(),
    conversationPersistence:
      process.env.NEXT_PUBLIC_AI_CONVERSATION_PERSISTENCE === "true",
    bangla: true,
    english: true,
  };
}

export const AI_SESSION_STORAGE_KEY = "shopmind.ai.session.v1";
