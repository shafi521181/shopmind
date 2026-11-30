import { describe, expect, it } from "vitest";
import { sendAssistantMessage } from "./ai-assistant";

describe("sendAssistantMessage", () => {
  it("streams a grounded fixture reply with sanitized content", async () => {
    const message = await sendAssistantMessage({
      messages: [
        {
          role: "user",
          content: "Wireless headphones under 15000 <script>x</script>",
        },
      ],
    });
    expect(message.role).toBe("assistant");
    expect(message.status).toBe("complete");
    expect(message.content).not.toMatch(/<script>/i);
    expect(message.recommendations?.length).toBeGreaterThan(0);
  });

  it("supports Bangla locale hint without inventing stock claims", async () => {
    const message = await sendAssistantMessage({
      messages: [{ role: "user", content: "ওয়্যারলেস হেডফোন চাই" }],
      localeHint: "bn",
    });
    expect(message.status).toBe("complete");
    expect(message.content.toLowerCase()).not.toMatch(/guaranteed in stock/);
  });
});
