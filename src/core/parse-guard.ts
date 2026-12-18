/**
 * Parse guard (card T1-PARSE-GUARD): the control decisions read from process output. A `-z` name listing splits on NUL only;
 * a quota hold comes from a provider's numeric error status when it reports one, else from one word rule over the text.
 */
export const nulList = (stdout: string): string[] => stdout.split('\u0000').filter((name) => name.length > 0);
/** The records of a `-z` listing with an empty field between them: git prints no NUL in a subject or name, so no name can forge the double NUL. */
export const nulRecords = (stdout: string): string[][] => stdout.split('\u0000\u0000').map(nulList).filter((record) => record.length > 0);

/** A process that exited 0 wrote its answer to stdout, where its reasoning can name a quota word, so only its stderr reports a hold. */
export const quotaOutput = (r: { exitCode: number | null; stdout: string; stderr: string }): string => (r.exitCode === 0 ? r.stderr : `${r.stdout}\n${r.stderr}`);

export interface QuotaSignal { hold: boolean; via: 'structured' | 'text'; evidence?: string; retryAfterMs?: number }

/** A quota or billing word in any letter case, with no letter or digit of any script directly before or after it. */
const QUOTA = /(?<![\p{L}\p{N}])(?:rate[- ]?limit(?:s|ed|er|ing)?|quotas?|usage limits?|429s?|retry[- ]after|too many requests|capacity|overloaded|insufficient[- ]?balances?|payment[- ]?required)(?![\p{L}\p{N}])/iu;
/** `_`, a lowercase-to-uppercase change and the last capital of a run before a capitalised word separate words like a space. */
const asWords = (text: string) => text.replace(/_/g, ' ').replace(/(\p{Ll})(?=\p{Lu})|(\p{Lu})(?=\p{Lu}\p{Ll})/gu, '$1$2 ');
/** A unit is a whole word: a milliseconds or minutes word; a seconds word, none or any other word is seconds. */
const RETRY = /retry[- ]after[:=\s]+(\d+)(?:\s*(?:(?<ms>milliseconds?|millis|msecs?|ms)|(?<min>minutes?|mins?|m))(?![\p{L}\p{N}]))?/iu;
/** The CLI limit phrase (`You've hit your Fable limit`, issue 385), read first and on the text as written so its words, case and ends stay as printed. */
const LIMIT = /(?<![\p{L}\p{N}])hit your(?: [\p{L}\p{N}.-]+){1,3} limits?(?![\p{L}\p{N}])/iu;
/** A numeric status decides alone (429 and 529 hold); without one the word rule decides. The result names the path that decided. A hold takes the caller's delay, else one read from text from 0 to 86,400,000 ms (one day); a longer one is left out and the hold stays. */
export function detectQuotaHold(text: string | undefined, status?: number, retryAfterMs?: number): QuotaSignal {
  const held = status === 429 || status === 529;
  if (status !== undefined) return { hold: held, via: 'structured', evidence: `status ${status}`, ...(held && retryAfterMs !== undefined ? { retryAfterMs } : {}) };
  const word = LIMIT.exec(text ?? '')?.[0] ?? QUOTA.exec(asWords(text ?? ''))?.[0];
  if (!word) return { hold: false, via: 'text' };
  const retry = RETRY.exec(text ?? ''), ms = retry ? Number(retry[1]) * (retry.groups?.['ms'] ? 1 : retry.groups?.['min'] ? 60_000 : 1000) : -1;
  return { hold: true, via: 'text', evidence: word, ...(retryAfterMs !== undefined ? { retryAfterMs } : ms >= 0 && ms <= 86_400_000 ? { retryAfterMs: ms } : {}) };
}
