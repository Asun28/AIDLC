/**
 * Claude API provider via the official `@anthropic-ai/sdk`.
 *
 * - Default model `claude-opus-5-5`; adaptive thinking; `output_config.effort` maps the task's
 *   effort level (MA2) directly to the API effort on every request. Opus 5.5 rejects thinking
 *   disabled or with a budget, a forced `tool_choice`, non-default sampling and an assistant
 *   prefill, so the request sends none of them; text is read from `text` blocks only, since a
 *   response may begin with thinking blocks.
 * - Streaming with `finalMessage()` so long planning/review outputs never hit HTTP timeouts.
 * - Each call has one deadline, `request.timeoutMs` or else 30 minutes, over the SDK's attempts, the waits between them
 *   and the streamed body: at the deadline the request is aborted and the call resolves as an `error` result. A
 *   `timeoutMs` that is not an integer from 1 to 2147483647 is refused before any request.
 * - The SDK error status decides a quota hold (429 and 529, `detectQuotaHold`), reported as `quota` with the
 *   provider's retry-after-ms, else retry-after, so the caller WAITs (MS4) instead of treating it as a reasoning failure.
 * - `stop_reason: "refusal"` is surfaced as `refusal`, never as an empty success.
 * - `stop_reason` `max_tokens` or `model_context_window_exceeded` is an `error` that keeps the text and has no `json`: the completion is incomplete.
 * - The SDK is imported lazily so the CLI works without credentials (mock / dry-run modes).
 */
import { detectQuotaHold } from '../core/parse-guard.ts';
import type { CompletionRequest, CompletionResult, ModelProvider } from './types.ts';
import { extractJson, newInvocationId } from './types.ts';

export interface ClaudeApiOptions {
  apiKey?: string;
  defaultModel?: string;
  maxRetries?: number;
  timeoutMs?: number;
  /** Test-only: a messages client to use instead of one built from the SDK, so tests inject a fake with no network. It bypasses `maxRetries` and `timeoutMs`, which configure only the SDK client. */
  client?: ClaudeMessagesClient;
}

type AnthropicModule = typeof import('@anthropic-ai/sdk');
/** The deadline of a call whose request sets no `timeoutMs`. */
const DEFAULT_DEADLINE_MS = 30 * 60 * 1000;
/** The largest delay `setTimeout` accepts. */
const MAX_DEADLINE_MS = 2147483647;
const EXPIRED = Symbol('expired');
/** The part of the SDK client the provider calls. */
export type ClaudeMessagesClient = Pick<InstanceType<AnthropicModule['default']>, 'messages'>;

export class ClaudeApiProvider implements ModelProvider {
  readonly name = 'claude-api';
  private readonly opts: ClaudeApiOptions;
  private sdk: AnthropicModule | undefined;
  private client: ClaudeMessagesClient | undefined;

  constructor(opts: ClaudeApiOptions = {}) {
    this.opts = opts;
  }

  private async load(): Promise<{ sdk: AnthropicModule; client: ClaudeMessagesClient }> {
    if (!this.sdk || !this.client) {
      const sdk = await import('@anthropic-ai/sdk');
      const Anthropic = sdk.default;
      this.sdk = sdk;
      this.client = this.opts.client ?? new Anthropic({
        apiKey: this.opts.apiKey,
        maxRetries: this.opts.maxRetries ?? 2,
        timeout: this.opts.timeoutMs ?? 10 * 60 * 1000,
      });
    }
    return { sdk: this.sdk, client: this.client };
  }

  async available(): Promise<{ ok: boolean; detail: string }> {
    const hasEnv = Boolean(this.opts.apiKey || process.env['ANTHROPIC_API_KEY'] || process.env['ANTHROPIC_AUTH_TOKEN'] || process.env['ANTHROPIC_PROFILE']);
    if (!hasEnv) return { ok: false, detail: 'no ANTHROPIC_API_KEY / ANTHROPIC_AUTH_TOKEN / ant profile detected (run `ant auth login` or export a key)' };
    try {
      await this.load();
      return { ok: true, detail: 'anthropic sdk loaded' };
    } catch (err) {
      return { ok: false, detail: `sdk unavailable: ${(err as Error).message}` };
    }
  }

  async complete(request: CompletionRequest): Promise<CompletionResult> {
    const started = Date.now();
    const model = request.model ?? this.opts.defaultModel ?? 'claude-opus-5-5';
    const invocationId = newInvocationId('claude-api');
    const { sdk, client } = await this.load();
    const failed = (error: string): CompletionResult => ({ invocationId, provider: this.name, model, text: '', outcome: 'error', error, durationMs: Date.now() - started });
    const deadlineMs = request.timeoutMs === undefined ? DEFAULT_DEADLINE_MS : request.timeoutMs;
    if (!Number.isInteger(deadlineMs) || deadlineMs < 1 || deadlineMs > MAX_DEADLINE_MS) return failed('timeoutMs is not an integer from 1 to 2147483647');
    const system = request.jsonSchema
      ? `${request.system}\n\nRespond with a single JSON document that satisfies this JSON schema and nothing else:\n${JSON.stringify(request.jsonSchema)}`
      : request.system;
    const controller = new AbortController();
    let timer: ReturnType<typeof setTimeout> | undefined;
    const expired = new Promise<typeof EXPIRED>((resolve) => {
      timer = setTimeout(() => {
        resolve(EXPIRED);
        controller.abort();
      }, deadlineMs);
    });
    try {
      const stream = client.messages.stream({
        model,
        max_tokens: request.maxTokens ?? 64000,
        system,
        thinking: { type: 'adaptive', display: 'omitted' },
        output_config: { effort: request.effort },
        messages: [{ role: 'user', content: request.prompt }],
      }, { signal: controller.signal });
      const message = await Promise.race([stream.finalMessage(), expired]);
      if (message === EXPIRED) return failed(`timeout after ${deadlineMs} ms`);
      const text = message.content
        .filter((b): b is Extract<typeof b, { type: 'text' }> => b.type === 'text')
        .map((b) => b.text)
        .join('\n');
      const usage = {
        inputTokens: message.usage.input_tokens,
        outputTokens: message.usage.output_tokens,
        cacheReadTokens: message.usage.cache_read_input_tokens ?? undefined,
      };
      const durationMs = Date.now() - started;
      if (message.stop_reason === 'refusal') {
        return { invocationId, provider: this.name, model: message.model, text, usage, stopReason: message.stop_reason, outcome: 'refusal', error: message.stop_details?.explanation ?? 'refused', durationMs };
      }
      if (message.stop_reason === 'max_tokens' || message.stop_reason === 'model_context_window_exceeded') {
        return { invocationId, provider: this.name, model: message.model, text, usage, stopReason: message.stop_reason, outcome: 'error', error: `stop_reason ${message.stop_reason}: the completion is incomplete`, durationMs };
      }
      const json = request.jsonSchema ? extractJson(text) : undefined;
      return {
        invocationId,
        provider: this.name,
        model: message.model,
        text,
        json,
        usage,
        stopReason: message.stop_reason ?? undefined,
        outcome: request.jsonSchema && json === undefined ? 'malformed' : 'ok',
        durationMs,
      };
    } catch (err) {
      const durationMs = Date.now() - started;
      if (err instanceof sdk.default.APIError) {
        // The SDK's header order: `retry-after-ms`, else `retry-after` in seconds; a value that is not a finite number above 0 gives none.
        const delay = (name: string, unit: number) => { const ms = Number(err.headers?.get?.(name)) * unit; return Number.isFinite(ms) && ms > 0 ? ms : undefined; };
        const quota = detectQuotaHold(err.message, err.status, delay('retry-after-ms', 1) ?? delay('retry-after', 1000));
        return { invocationId, provider: this.name, model, text: '', outcome: quota.hold ? 'quota' : 'error', error: `${err.status ?? 'api'}: ${err.message}`, retryAfterMs: quota.retryAfterMs, durationMs };
      }
      return { invocationId, provider: this.name, model, text: '', outcome: 'error', error: (err as Error).message, durationMs };
    } finally {
      clearTimeout(timer);
    }
  }
}
