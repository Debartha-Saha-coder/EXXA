import crypto from 'node:crypto';
import { GoogleGenAI } from '@google/genai';
import { z } from 'zod';
import { getLlmCache, setLlmCache } from '../core/db';

export interface LlmCallOptions<T> {
  systemInstruction: string;
  prompt: string;
  schema: z.ZodType<T>;
  fallback: () => T;
}

export interface LlmClient {
  generateJson<T>(options: LlmCallOptions<T>): Promise<{ data: T; cached: boolean; usedFallback: boolean }>;
}

const DEFAULT_MODEL = 'gemini-3.8-flash';
const FALLBACK_MODEL = 'gemini-3.5-flash-lite';

function isValidApiKey(key: string | undefined): key is string {
  if (!key) return false;
  const trimmed = key.trim();
  if (!trimmed || trimmed === 'MY_GEMINI_API_KEY' || trimmed.length < 16) return false;
  return true;
}

/**
 * Gemini LLM client with SHA-256 SQLite cache, 429/503 retry + jitter, and circuit breaker (Rule A1).
 */
export class GeminiLlmClient implements LlmClient {
  private consecutiveFailures = 0;
  private circuitOpenUntil = 0;

  private getClient(): GoogleGenAI | null {
    const key = process.env.GEMINI_API_KEY;
    if (!isValidApiKey(key)) return null;
    return new GoogleGenAI({
      apiKey: key,
      httpOptions: {
        headers: {
          'User-Agent': 'EXXA-Research-Desk/1.0',
        },
      },
    });
  }

  async generateJson<T>(
    options: LlmCallOptions<T>
  ): Promise<{ data: T; cached: boolean; usedFallback: boolean }> {
    const primaryModel = process.env.GEMINI_MODEL?.trim() || DEFAULT_MODEL;
    const secondaryModel = process.env.GEMINI_FALLBACK_MODEL?.trim() || FALLBACK_MODEL;

    const hash = crypto
      .createHash('sha256')
      .update(`${primaryModel}::${options.systemInstruction}::${options.prompt}`)
      .digest('hex');

    const cachedRaw = getLlmCache(hash);
    if (cachedRaw) {
      try {
        const parsed = options.schema.parse(JSON.parse(cachedRaw));
        return { data: parsed, cached: true, usedFallback: false };
      } catch {
        // Cache mismatch, proceed
      }
    }

    const ai = this.getClient();
    if (!ai || Date.now() < this.circuitOpenUntil) {
      return { data: options.fallback(), cached: false, usedFallback: true };
    }

    const modelsToTry = [primaryModel, secondaryModel];
    for (const model of modelsToTry) {
      for (let attempt = 0; attempt < 2; attempt++) {
        try {
          const timeoutPromise = new Promise<never>((_, reject) => {
            setTimeout(() => reject(new Error('LLM_TIMEOUT')), 3600);
          });

          const response = await Promise.race([
            ai.models.generateContent({
              model,
              contents: options.prompt,
              config: {
                systemInstruction: options.systemInstruction,
                responseMimeType: 'application/json',
                abortSignal: AbortSignal.timeout(3400),
              },
            }),
            timeoutPromise,
          ]);

          const rawText = (response.text ?? '').trim();
          const cleaned = rawText
            .replace(/^```json\s*/i, '')
            .replace(/^```\s*/i, '')
            .replace(/```$/i, '')
            .trim();
          const validated = options.schema.parse(JSON.parse(cleaned));
          this.consecutiveFailures = 0;
          setLlmCache(hash, model, JSON.stringify(validated));
          return { data: validated, cached: false, usedFallback: false };
        } catch (err) {
          const msg = err instanceof Error ? err.message : String(err);
          const isTransient = /429|503|RESOURCE_EXHAUSTED|UNAVAILABLE/i.test(msg);
          if (isTransient && attempt === 0) {
            const jitter = 150 + Math.floor(Math.random() * 150);
            await new Promise((r) => setTimeout(r, 300 + jitter));
            continue;
          }
          break;
        }
      }
      if (this.consecutiveFailures >= 1) break;
    }

    this.consecutiveFailures++;
    if (this.consecutiveFailures >= 2) {
      this.circuitOpenUntil = Date.now() + 60_000;
    }

    return { data: options.fallback(), cached: false, usedFallback: true };
  }
}

export const llmClient = new GeminiLlmClient();
