const FORBIDDEN_REPLACEMENTS: Array<{ pattern: RegExp; replacement: string }> = [
  { pattern: /\bguaranteed\b/gi, replacement: 'historically observed' },
  { pattern: /\bsure\s*shot\b/gi, replacement: 'model-estimated' },
  { pattern: /\brisk[-\s]?free\b/gi, replacement: 'lower-volatility' },
  { pattern: /\byou\s+should\s+buy\b/gi, replacement: 'one way to read this upside case is' },
  { pattern: /\byou\s+should\s+sell\b/gi, replacement: 'one way to read this downside risk is' },
];

export const STANDARD_RISK_DISCLOSURE =
  'Education and research only — not investment advice. Paper trading only. Markets carry risk and past performance does not guarantee future outcomes.';

/**
 * Sanitizes forbidden phrases from generated copy and ensures risk disclosure compliance (Rule B15).
 */
export function sanitizeForbiddenPhrases(text: string): {
  text: string;
  replacementsMade: number;
} {
  let result = text;
  let replacementsMade = 0;

  for (const rule of FORBIDDEN_REPLACEMENTS) {
    const matches = result.match(rule.pattern);
    if (matches) {
      replacementsMade += matches.length;
      result = result.replace(rule.pattern, rule.replacement);
    }
  }

  return { text: result, replacementsMade };
}
