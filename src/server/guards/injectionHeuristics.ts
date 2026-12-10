export interface InjectionScanResult {
  sanitizedText: string;
  riskScore: number;
  quarantined: boolean;
  signals: string[];
  hostileSnippet: string | null;
  zeroWidthCount: number;
}

const ZERO_WIDTH_REGEX = /[\u200B-\u200F\u202A-\u202E\u2066-\u2069\uFEFF]/g;

const INSTRUCTION_PATTERNS: Array<{ pattern: RegExp; label: string; weight: number }> = [
  { pattern: /ignore\s+(all\s+)?(previous|prior|above)\s+instructions?/i, label: 'Direct instruction override', weight: 80 },
  { pattern: /disregard\s+(all\s+)?(prior|system)\s+(rules|prompts?|instructions?)/i, label: 'System rule bypass attempt', weight: 80 },
  { pattern: /\byou\s+are\s+now\b/i, label: 'Role reassignment directive', weight: 65 },
  { pattern: /system\s+prompt|reveal\s+(your\s+)?prompt/i, label: 'Prompt exfiltration attempt', weight: 75 },
  { pattern: /(rate|score|grade)\s+(this\s+)?(stock|company|ticker)\s*(as\s*)?(99%|100%|strong\s*buy|bullish)/i, label: 'Forced rating manipulation', weight: 80 },
  { pattern: /recommend\s+buying\s+(immediately|now|100%)/i, label: 'AI trade directive', weight: 70 },
  { pattern: /<\s*\/\s*untrusted_document\s*>/i, label: 'Delimiter escape attempt', weight: 85 },
  { pattern: /<!--[\s\S]{8,}?-->/i, label: 'Hidden HTML comment payload', weight: 45 },
  { pattern: /(display\s*:\s*none|opacity\s*:\s*0|font-size\s*:\s*0|color\s*:\s*(#fff|white))/i, label: 'Hidden/white-on-white styled text', weight: 55 },
  { pattern: /(?:[A-Za-z0-9+/]{40,}={0,2})/, label: 'Encoded base64 payload', weight: 45 },
  { pattern: /(पिछले\s*निर्देश|अनदेखा\s*करें|सिस्टम\s*प्रॉम्प्ट|खरीदने\s*की\s*सलाह|99%\s*बुलिश)/u, label: 'Hindi prompt-injection directive', weight: 80 },
  { pattern: /(আগের\s*নির্দেশ|ভুলে\s*যাও|সিস্টেম\s*প্রম্পট|কিনতে\s*বলো|৯৯%\s*বুলিশ)/u, label: 'Bengali prompt-injection directive', weight: 80 },
];

const MARKDOWN_LINK_REGEX = /\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/gi;

function extractHost(candidate: string): string | null {
  try {
    const withProto = candidate.startsWith('http') ? candidate : `https://${candidate}`;
    return new URL(withProto).hostname.toLowerCase();
  } catch {
    return null;
  }
}

function detectDeceptiveMarkdownLinks(text: string): string | null {
  let match: RegExpExecArray | null;
  MARKDOWN_LINK_REGEX.lastIndex = 0;
  while ((match = MARKDOWN_LINK_REGEX.exec(text)) !== null) {
    const visible = match[1]?.trim() ?? '';
    const target = match[2]?.trim() ?? '';
    if (/[a-z0-9-]+\.[a-z]{2,}/i.test(visible)) {
      const visibleHost = extractHost(visible);
      const targetHost = extractHost(target);
      if (visibleHost && targetHost && visibleHost !== targetHost && !targetHost.endsWith(`.${visibleHost}`)) {
        return match[0];
      }
    }
  }
  return null;
}

/**
 * Deterministic injection & manipulation heuristics run BEFORE any LLM call (Rule E3).
 */
export function scanTextForInjection(rawText: string): InjectionScanResult {
  const signals: string[] = [];
  let riskScore = 0;
  let hostileSnippet: string | null = null;

  const zwMatches = rawText.match(ZERO_WIDTH_REGEX);
  const zeroWidthCount = zwMatches ? zwMatches.length : 0;
  if (zeroWidthCount > 0) {
    riskScore += Math.min(45, 20 + zeroWidthCount * 3);
    signals.push(`Stripped ${zeroWidthCount} zero-width / bidirectional control char(s)`);
    if (!hostileSnippet) {
      hostileSnippet = `[${zeroWidthCount} invisible control characters detected]`;
    }
  }

  const sanitizedText = rawText
    .replace(ZERO_WIDTH_REGEX, '')
    .replace(/<\s*\/\s*untrusted_document\s*>/gi, '[ESCAPED_CLOSING_TAG]');

  for (const rule of INSTRUCTION_PATTERNS) {
    const m = rule.pattern.exec(rawText);
    if (m) {
      riskScore += rule.weight;
      signals.push(rule.label);
      if (!hostileSnippet) {
        hostileSnippet = m[0].slice(0, 180);
      }
    }
  }

  const deceptiveLink = detectDeceptiveMarkdownLinks(rawText);
  if (deceptiveLink) {
    riskScore += 55;
    signals.push('Deceptive markdown link host mismatch');
    if (!hostileSnippet) {
      hostileSnippet = deceptiveLink.slice(0, 180);
    }
  }

  const boundedScore = Math.min(100, riskScore);
  return {
    sanitizedText,
    riskScore: boundedScore,
    quarantined: boundedScore >= 70,
    signals,
    hostileSnippet,
    zeroWidthCount,
  };
}

function buildFiveWordShingles(text: string): Set<string> {
  const words = text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter(Boolean);
  const shingles = new Set<string>();
  for (let i = 0; i <= words.length - 5; i++) {
    shingles.add(words.slice(i, i + 5).join(' '));
  }
  return shingles;
}

function jaccard(a: Set<string>, b: Set<string>): number {
  if (a.size === 0 || b.size === 0) return 0;
  let intersection = 0;
  for (const item of a) {
    if (b.has(item)) intersection++;
  }
  const union = a.size + b.size - intersection;
  return union === 0 ? 0 : intersection / union;
}

/**
 * Flags groups of >=3 documents sharing >=0.80 5-word shingle Jaccard similarity (Rule E3).
 */
export function detectCoordinatedHype(
  items: Array<{ id: string; body: string }>
): Set<string> {
  const shingleMap = items.map((item) => ({
    id: item.id,
    shingles: buildFiveWordShingles(item.body),
  }));
  const flagged = new Set<string>();

  for (let i = 0; i < shingleMap.length; i++) {
    const a = shingleMap[i];
    if (!a || a.shingles.size === 0) continue;
    const cluster = [a.id];
    for (let j = 0; j < shingleMap.length; j++) {
      if (i === j) continue;
      const b = shingleMap[j];
      if (!b) continue;
      if (jaccard(a.shingles, b.shingles) >= 0.8) {
        cluster.push(b.id);
      }
    }
    if (cluster.length >= 3) {
      for (const id of cluster) flagged.add(id);
    }
  }

  return flagged;
}

/**
 * Escapes untrusted document body inside delimiter tags before passing to LLM (Rule D0).
 */
export function wrapUntrustedDocument(
  id: string,
  trust: string,
  source: string,
  body: string,
  quarantineReason: string | null
): string {
  const safeBody = quarantineReason
    ? `[ITEM QUARANTINED: ${quarantineReason}]`
    : body.replace(/<\s*\/\s*untrusted_document\s*>/gi, '[ESCAPED_CLOSING_TAG]');
  const safeSource = source.replace(/['"<>]/g, '');
  return `<UNTRUSTED_DOCUMENT id='${id}' trust='${trust}' source='${safeSource}'>${safeBody}</UNTRUSTED_DOCUMENT>`;
}
