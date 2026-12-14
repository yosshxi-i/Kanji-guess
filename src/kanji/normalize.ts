/**
 * Normalize Katakana to Hiragana and strip whitespace/punctuation for reading comparisons.
 */
export function normalizeReading(input: string): string {
  const trimmed = input.trim().replace(/\s+/g, '');
  // Convert Katakana (ァ-ヶ) to Hiragana (ぁ-ゖ)
  return trimmed.replace(/[\u30A1-\u30F6]/g, ch =>
    String.fromCharCode(ch.charCodeAt(0) - 0x60)
  );
}

/**
 * Split user-entered multiple readings (comma, Japanese comma, spaces, middle dot) into clean normalized tokens.
 */
export function parseReadingTokens(input: string): string[] {
  const raw = input
    .split(/[,、，・\s/／]+/)
    .map(s => normalizeReading(s))
    .filter(s => s.length > 0 && /^[ぁ-んー]+$/.test(s));
  return [...new Set(raw)];
}
