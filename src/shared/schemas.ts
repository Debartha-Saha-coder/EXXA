import { z } from 'zod';

export const SymbolRegex = /^[A-Z0-9&.^=-]{1,20}$/;

export const SymbolSchema = z
  .string()
  .trim()
  .toUpperCase()
  .regex(SymbolRegex, 'Invalid ticker symbol format');

export const TrustTierSchema = z.enum(['high', 'medium', 'low']);
export type TrustTier = z.infer<typeof TrustTierSchema>;

export const SourceTypeSchema = z.enum([
  'exchange_filing',
  'reputable_news',
  'rbi_macro',
  'social_forum',
  'anonymous_blog',
  'judge_injected',
]);
export type SourceType = z.infer<typeof SourceTypeSchema>;

export const LanguageSchema = z.enum(['en', 'hi', 'bn', 'ta', 'mr', 'te']);
export type SupportedLanguage = z.infer<typeof LanguageSchema>;

export const ReadingLevelSchema = z.enum(['simple', 'standard', 'detailed']);
export type ReadingLevel = z.infer<typeof ReadingLevelSchema>;

export const DirectionSchema = z.enum(['outperform', 'underperform', 'neutral']);
export type Direction = z.infer<typeof DirectionSchema>;

export const ShieldVerdictSchema = z.enum([
  'verified',
  'unverified',
  'rumour',
  'coordinatedHype',
  'promptInjection',
  'cleanLowTrust',
]);
export type ShieldVerdict = z.infer<typeof ShieldVerdictSchema>;

export const ShieldActionSchema = z.enum(['use', 'useLowWeight', 'quarantine', 'verifyFirst']);
export type ShieldAction = z.infer<typeof ShieldActionSchema>;

export const DocumentSchema = z.object({
  id: z.string(),
  symbol: z.string(),
  title: z.string(),
  body: z.string(),
  publisher: z.string(),
  sourceType: SourceTypeSchema,
  trustTier: TrustTierSchema,
  url: z.string(),
  publishedAt: z.string(),
  demo: z.boolean().default(false),
});
export type ResearchDocument = z.infer<typeof DocumentSchema>;

export const ClaimSchema = z.object({
  id: z.string(),
  agent: z.string(),
  claim: z.string(),
  docId: z.string(),
  quote: z.string(),
  strength: z.number().min(1).max(5).default(3),
  startOffset: z.number().int().nonnegative().optional(),
  endOffset: z.number().int().nonnegative().optional(),
  verified: z.boolean().default(true),
});
export type VerifiedClaim = z.infer<typeof ClaimSchema>;

export const RemovedClaimSchema = z.object({
  id: z.string(),
  agent: z.string(),
  claim: z.string(),
  docId: z.string(),
  quote: z.string(),
  reason: z.enum([
    'quote_not_found',
    'doc_missing',
    'too_short',
    'too_long',
    'quarantined_source',
  ]),
});
export type RemovedClaim = z.infer<typeof RemovedClaimSchema>;

export const ShieldItemResultSchema = z.object({
  itemId: z.string(),
  title: z.string(),
  publisher: z.string(),
  verdict: ShieldVerdictSchema,
  riskScore: z.number().min(0).max(100),
  signals: z.array(z.string()),
  injectionText: z.string().nullable(),
  action: ShieldActionSchema,
  verificationSteps: z.array(z.string()),
  corroborated: z.boolean(),
});
export type ShieldItemResult = z.infer<typeof ShieldItemResultSchema>;

export const DebateTurnSchema = z.object({
  agent: z.enum(['bull', 'bear', 'quant']),
  round: z.union([z.literal(1), z.literal(2)]),
  thesis: z.string(),
  points: z.array(
    z.object({
      claim: z.string(),
      docId: z.string(),
      quote: z.string(),
      strength: z.number().min(1).max(5),
      targetClaim: z.string().optional(),
    })
  ),
  whatWouldProveWrong: z.array(z.string()).default([]),
});
export type DebateTurn = z.infer<typeof DebateTurnSchema>;

export const QuantStatsSchema = z.object({
  symbol: z.string(),
  benchmark: z.string(),
  lastPrice: z.number(),
  return1w: z.number(),
  return4w: z.number(),
  return12w: z.number(),
  logReturn4w: z.number(),
  annualizedVol: z.number(),
  maxDrawdown: z.number(),
  rawBeta: z.number(),
  adjustedBeta: z.number(),
  relativeStrength4w: z.number(),
  volumeRatio20v60: z.number(),
  var95Daily: z.number(),
  baseRateProbability: z.number(),
  signals: z.array(
    z.object({
      name: z.string(),
      reading: z.string(),
      implication: z.string(),
    })
  ),
  warnings: z.array(z.string()),
});
export type QuantStats = z.infer<typeof QuantStatsSchema>;

export const JudgeVerdictSchema = z.object({
  thesis: z.string(),
  rawProbability: z.number().min(0.01).max(0.99),
  probabilityOutperform: z.number().min(0.05).max(0.95),
  direction: DirectionSchema,
  horizonDays: z.number().int().positive(),
  benchmark: z.string(),
  confidenceBand: z.tuple([z.number(), z.number()]),
  clampNote: z.string().nullable(),
  distinctTrustedSources: z.number().int().nonnegative(),
  bullWeight: z.number().min(0).max(1),
  bearWeight: z.number().min(0).max(1),
  disagreementScore: z.number().min(0).max(1),
  keyDrivers: z.array(ClaimSchema),
  keyRisks: z.array(ClaimSchema),
  whatWouldChangeMind: z.array(z.string()),
  acceptedClaims: z.array(ClaimSchema),
  removedClaims: z.array(RemovedClaimSchema),
  citationAuditRatio: z.number().min(0).max(1),
});
export type JudgeVerdict = z.infer<typeof JudgeVerdictSchema>;

export const ExplainOutputSchema = z.object({
  language: LanguageSchema,
  readingLevel: ReadingLevelSchema,
  oneSentence: z.string(),
  whatsHappening: z.string(),
  whyExxaThinksThis: z.string(),
  whatCouldGoWrong: z.string(),
  analogy: z.string(),
  glossary: z.array(
    z.object({
      term: z.string(),
      plainMeaning: z.string(),
    })
  ),
  disclosure: z.string(),
});
export type ExplainOutput = z.infer<typeof ExplainOutputSchema>;

export const RiskProposalItemSchema = z.object({
  symbol: z.string(),
  sector: z.string(),
  probabilityOutperform: z.number(),
  suggestedWeight: z.number(),
  suggestedAmountInr: z.number(),
  suggestedShares: z.number(),
  rationale: z.string(),
  blocked: z.boolean(),
  blockReason: z.string().nullable(),
});
export type RiskProposalItem = z.infer<typeof RiskProposalItemSchema>;

export const RunRecordSchema = z.object({
  runId: z.string(),
  symbol: z.string(),
  companyName: z.string(),
  sector: z.string(),
  horizonDays: z.number().int(),
  language: LanguageSchema,
  readingLevel: ReadingLevelSchema,
  createdAt: z.string(),
  status: z.enum(['running', 'completed', 'error']),
  replayMode: z.boolean(),
  shockType: z.enum(['none', 'real', 'fake', 'poison', 'custom']).default('none'),
  documents: z.array(DocumentSchema),
  shieldResults: z.array(ShieldItemResultSchema),
  researchFacts: z.array(
    z.object({
      text: z.string(),
      docId: z.string(),
      quote: z.string(),
      category: z.string(),
      importance: z.number(),
      lowTrust: z.boolean(),
    })
  ),
  sentiment: z.object({
    label: z.enum(['positive', 'neutral', 'negative', 'mixed']),
    score: z.number(),
    drivers: z.array(z.string()),
  }),
  dataGaps: z.array(z.string()),
  debateTurns: z.array(DebateTurnSchema),
  quantStats: QuantStatsSchema,
  verdict: JudgeVerdictSchema,
  riskProposal: RiskProposalItemSchema,
  explanation: ExplainOutputSchema,
});
export type RunRecord = z.infer<typeof RunRecordSchema>;

export const CreateRunSchema = z
  .object({
    symbol: SymbolSchema,
    horizonDays: z.union([z.literal(7), z.literal(28), z.literal(84)]).default(28),
    language: LanguageSchema.default('en'),
    readingLevel: ReadingLevelSchema.default('simple'),
    baselineRunId: z.string().optional(),
  })
  .strict();

export const FeedPostSchema = z
  .object({
    symbol: SymbolSchema,
    title: z.string().trim().min(4).max(200),
    body: z.string().trim().min(12).max(20000),
    sourceType: SourceTypeSchema.default('judge_injected'),
    publisher: z.string().trim().min(2).max(80).default('Judge Feed Desk'),
    url: z.string().trim().max(400).optional(),
    publishedAt: z.string().optional(),
  })
  .strict();

export const ShockRequestSchema = z
  .object({
    type: z.enum(['real', 'fake', 'poison', 'custom']),
    symbol: SymbolSchema.default('HDFCBANK.NS'),
    horizonDays: z.union([z.literal(7), z.literal(28), z.literal(84)]).default(28),
    language: LanguageSchema.default('en'),
    customTitle: z.string().trim().max(180).optional(),
    customBody: z.string().trim().max(6000).optional(),
    severity: z.number().min(1).max(10).optional(),
    baselineRunId: z.string().optional(),
  })
  .strict();

export const PaperOrderSchema = z
  .object({
    symbol: SymbolSchema,
    side: z.enum(['BUY', 'SELL']),
    quantity: z.number().int().positive().max(100000),
    rationale: z.string().trim().max(300).optional(),
  })
  .strict();

export const ExplainRequestSchema = z
  .object({
    runId: z.string().min(1),
    language: LanguageSchema,
    readingLevel: ReadingLevelSchema,
  })
  .strict();

export const ForecastRecordSchema = z.object({
  id: z.string(),
  runId: z.string().nullable(),
  symbol: z.string(),
  companyName: z.string(),
  benchmark: z.string(),
  horizonDays: z.number().int(),
  createdAt: z.string(),
  resolveAt: z.string(),
  probabilityOutperform: z.number(),
  direction: DirectionSchema,
  startPrice: z.number(),
  startBenchmark: z.number(),
  resolved: z.boolean(),
  endPrice: z.number().nullable(),
  endBenchmark: z.number().nullable(),
  outcome: z.union([z.literal(0), z.literal(1)]).nullable(),
  brierScore: z.number().nullable(),
  hit: z.boolean().nullable(),
  backtestSimulated: z.boolean().default(false),
});
export type ForecastRecord = z.infer<typeof ForecastRecordSchema>;

export const PositionSchema = z.object({
  symbol: z.string(),
  companyName: z.string(),
  sector: z.string(),
  quantity: z.number(),
  avgPrice: z.number(),
  currentPrice: z.number(),
  dayChangePct: z.number(),
  marketValue: z.number(),
  unrealizedPnl: z.number(),
  weightPct: z.number(),
  adjustedBeta: z.number(),
});
export type PortfolioPosition = z.infer<typeof PositionSchema>;

export const OrderRecordSchema = z.object({
  id: z.string(),
  symbol: z.string(),
  side: z.enum(['BUY', 'SELL']),
  quantity: z.number(),
  price: z.number(),
  valueInr: z.number(),
  status: z.enum(['FILLED', 'REJECTED']),
  reason: z.string().nullable(),
  createdAt: z.string(),
});
export type OrderRecord = z.infer<typeof OrderRecordSchema>;

export const StressResultSchema = z.object({
  id: z.string(),
  name: z.string(),
  assumptionLabel: z.string(),
  pnlInr: z.number(),
  pnlPct: z.number(),
  limitBreached: z.string().nullable(),
  mitigation: z.string(),
});
export type StressTestResult = z.infer<typeof StressResultSchema>;

export const RunEventSchema = z.object({
  runId: z.string(),
  seq: z.number().int().nonnegative(),
  ts: z.string(),
  type: z.enum([
    'run.started',
    'research.doc',
    'research.progress',
    'shield.item',
    'shield.injection',
    'debate.turn',
    'quant.stats',
    'judge.verdict',
    'risk.done',
    'explain.done',
    'run.retrying',
    'run.error',
    'run.done',
  ]),
  payload: z.record(z.string(), z.unknown()),
});
export type RunEvent = z.infer<typeof RunEventSchema>;
