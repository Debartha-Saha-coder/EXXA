import type { ResearchDocument, RemovedClaim, VerifiedClaim } from '../../shared/schemas';

export interface RawClaimInput {
  id: string;
  agent: string;
  claim: string;
  docId: string;
  quote: string;
  strength?: number;
}

export interface CitationVerificationResult {
  accepted: VerifiedClaim[];
  removed: RemovedClaim[];
  auditRatio: number;
}

/**
 * Normalizes text for deterministic substring verification while keeping a map
 * from normalized index back to original character offsets.
 */
export function normalizeWithOffsets(input: string): {
  normalized: string;
  indexMap: number[];
} {
  const nfkc = input.normalize('NFKC');
  let normalized = '';
  const indexMap: number[] = [];
  let lastWasSpace = true;

  for (let i = 0; i < nfkc.length; i++) {
    let ch = nfkc[i] ?? '';
    if (ch === '\u2018' || ch === '\u2019' || ch === '\u201B') ch = "'";
    else if (ch === '\u201C' || ch === '\u201D' || ch === '\u201F') ch = '"';
    else if (ch === '\u2013' || ch === '\u2014' || ch === '\u2212') ch = '-';

    if (/\s/.test(ch)) {
      if (!lastWasSpace) {
        normalized += ' ';
        indexMap.push(i);
        lastWasSpace = true;
      }
    } else {
      normalized += ch.toLowerCase();
      indexMap.push(i);
      lastWasSpace = false;
    }
  }

  if (normalized.endsWith(' ')) {
    normalized = normalized.slice(0, -1);
    indexMap.pop();
  }

  return { normalized, indexMap };
}

/**
 * Simple string normalization for quotes.
 */
export function normalizeCitationText(input: string): string {
  return normalizeWithOffsets(input).normalized;
}

/**
 * Verifies every claim against stored documents and quarantined sources (Rule E1).
 */
export function verifyCitations(
  claims: RawClaimInput[],
  documents: ResearchDocument[],
  quarantinedDocIds: Set<string>
): CitationVerificationResult {
  const docMap = new Map(documents.map((d) => [d.id, d]));
  const accepted: VerifiedClaim[] = [];
  const removed: RemovedClaim[] = [];

  for (const item of claims) {
    const trimmedQuote = item.quote.trim();
    if (trimmedQuote.length < 12) {
      removed.push({ ...item, reason: 'too_short' });
      continue;
    }
    if (trimmedQuote.length > 200) {
      removed.push({ ...item, reason: 'too_long' });
      continue;
    }

    const doc = docMap.get(item.docId);
    if (!doc) {
      removed.push({ ...item, reason: 'doc_missing' });
      continue;
    }

    if (quarantinedDocIds.has(doc.id)) {
      removed.push({ ...item, reason: 'quarantined_source' });
      continue;
    }

    const { normalized: normBody, indexMap } = normalizeWithOffsets(doc.body);
    const normQuote = normalizeCitationText(trimmedQuote);
    const matchIndex = normBody.indexOf(normQuote);

    if (matchIndex === -1 || normQuote.length === 0) {
      removed.push({ ...item, reason: 'quote_not_found' });
      continue;
    }

    const startOffset = indexMap[matchIndex] ?? 0;
    const endIdx = matchIndex + normQuote.length - 1;
    const endOffset = (indexMap[endIdx] ?? startOffset) + 1;

    accepted.push({
      id: item.id,
      agent: item.agent,
      claim: item.claim,
      docId: item.docId,
      quote: trimmedQuote,
      strength: item.strength ?? 3,
      startOffset,
      endOffset,
      verified: true,
    });
  }

  const total = accepted.length + removed.length;
  const auditRatio = total === 0 ? 1 : Number((accepted.length / total).toFixed(4));

  return { accepted, removed, auditRatio };
}
