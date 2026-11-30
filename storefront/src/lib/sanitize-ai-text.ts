/** Strip tags/control chars before rendering model text as plain content. */
export function sanitizeAiText(input: string, maxLength = 8000): string {
  return input
    .replace(/<[^>]*>/g, "")
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "")
    .replace(/\r\n/g, "\n")
    .trim()
    .slice(0, maxLength);
}

export function detectLocaleHint(text: string): "en" | "bn" | "mixed" | "unknown" {
  const hasBn = /[\u0980-\u09FF]/.test(text);
  const hasLatin = /[A-Za-z]/.test(text);
  if (hasBn && hasLatin) return "mixed";
  if (hasBn) return "bn";
  if (hasLatin) return "en";
  return "unknown";
}
