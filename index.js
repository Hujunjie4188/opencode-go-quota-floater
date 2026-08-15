// Host half of the dsh-ocgo-usage plugin.
// Publishes the "ocgoUsage" Cordis service (a Typert Remote) whose
// usage() / setKey() / clearKey() methods are callable from the browser
// over the /api RPC carrier. Strict-mode dispatch is driven by
// typert.host.js, so no @Remote decorator is required here.
import z from "@deepseek-ai/schemastery";
import { TypertRemoteService } from "@deepseek-ai/dsh-typert-protocol";
import { credentialRef } from "@deepseek-ai/dsh-credentials";
import { homedir } from "node:os";
import { join } from "node:path";
import { readFile } from "node:fs/promises";

const DEFAULT_BASE_URL = "https://opencode.ai/zen/go/v1/usage";
const DEFAULT_TIMEOUT_MS = 15000;
const CRED_REF = "OPENCODE_GO_API_KEY";

export const Config = z.object({
  baseUrl: z.string().default(DEFAULT_BASE_URL),
  timeoutMs: z.number().default(DEFAULT_TIMEOUT_MS),
});

/**
 * Resolve the OpenCode Go API key, most-trusted first:
 *   1. DSH credentials / env reference OPENCODE_GO_API_KEY
 *      (covers ~/.dsh/.credentials.yaml and the process environment)
 *   2. OpenCode's own auth.json: opencode-go (fallback opencode) type=api key
 */
async function resolveApiKey(ctx) {
  // 1) auth.json first (most reliable; opencode CLI writes it)
  try {
    const authPath = join(homedir(), ".local", "share", "opencode", "auth.json");
    const raw = JSON.parse(await readFile(authPath, "utf8"));
    const entry = raw["opencode-go"] ?? raw["opencode"];
    if (entry && entry.type === "api" && typeof entry.key === "string" && entry.key.length > 0) {
      return { key: entry.key, source: authPath };
    }
    console.log("[ocgo-usage] auth.json exists but has no opencode-go api entry");
  } catch (e) {
    console.log("[ocgo-usage] auth.json read failed:", String((e && e.message) || e));
  }
  // 2) DSH credentials / env reference
  try {
    const cred = await ctx.credentials.resolve(credentialRef(CRED_REF));
    if (cred && cred.value) return { key: cred.value, source: `DSH 凭据 (${cred.source})` };
    console.log("[ocgo-usage] credentials.resolve returned nothing");
  } catch (e) {
    console.log("[ocgo-usage] credentials.resolve threw:", String((e && e.message) || e));
  }
  return undefined;
}

function pickWindow(w) {
  if (!w || typeof w !== "object") return null;
  const percent = typeof w.percent === "number" ? w.percent : Number(w.percent);
  return {
    status: typeof w.status === "string" ? w.status : null,
    percent: Number.isFinite(percent) ? percent : null,
    resetsAt: typeof w.resetsAt === "string" ? w.resetsAt : null,
  };
}

export class OcgoUsageGateway extends TypertRemoteService {
  static inject = ["credentials"];
  static Config = Config;

  constructor(ctx, config) {
    super(ctx, "ocgoUsage");
    this.config = config ?? {};
  }

  async usage() {
    const baseUrl = this.config.baseUrl || DEFAULT_BASE_URL;
    const timeoutMs = this.config.timeoutMs || DEFAULT_TIMEOUT_MS;

    const keyInfo = await resolveApiKey(this.ctx);
    if (!keyInfo) {
      console.log("[ocgo-usage] no api key resolved");
      return { ok: false, error: "no-api-key", diag: "no-key", keySource: null, fetchedAt: null, usage: null };
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    let res;
    try {
      res = await fetch(baseUrl, {
        headers: { Authorization: `Bearer ${keyInfo.key}`, Accept: "application/json" },
        signal: controller.signal,
      });
    } catch (e) {
      console.log("[ocgo-usage] fetch threw:", String((e && e.message) || e));
      return { ok: false, error: "network", diag: "fetch:" + String((e && e.message) || e), keySource: keyInfo.source, fetchedAt: null, usage: null };
    } finally {
      clearTimeout(timer);
    }

    if (res.status === 401) {
      return { ok: false, error: "unauthorized", diag: "http-401", keySource: keyInfo.source, fetchedAt: null, usage: null };
    }
    if (!res.ok) {
      return { ok: false, error: `http-${res.status}`, diag: `http-${res.status}`, keySource: keyInfo.source, fetchedAt: null, usage: null };
    }

    let body;
    try {
      body = await res.json();
    } catch {
      return { ok: false, error: "bad-json", diag: "bad-json", keySource: keyInfo.source, fetchedAt: null, usage: null };
    }

    const usage = body && typeof body === "object" && body.usage ? body.usage : body;
    const result = {
      ok: true,
      error: null,
      diag: "ok",
      keySource: keyInfo.source,
      fetchedAt: new Date().toISOString(),
      usage: {
        rolling: pickWindow(usage && usage.rolling),
        weekly: pickWindow(usage && usage.weekly),
        monthly: pickWindow(usage && usage.monthly),
      },
    };
    console.log("[ocgo-usage] usage ok, keySource:", result.keySource, ", windows:", JSON.stringify({ r: result.usage.rolling && result.usage.rolling.percent, w: result.usage.weekly && result.usage.weekly.percent, m: result.usage.monthly && result.usage.monthly.percent }));
    return result;
  }

  async setKey(key) {
    const trimmed = typeof key === "string" ? key.trim() : "";
    if (!trimmed) return { ok: false, error: "empty-key", keySource: null, fetchedAt: null, usage: null };
    try {
      await this.ctx.credentials.set(credentialRef(CRED_REF), trimmed);
    } catch (e) {
      return { ok: false, error: String((e && e.message) || e), keySource: null, fetchedAt: null, usage: null };
    }
    return { ok: true, ...(await this.usage()) };
  }

  async clearKey() {
    try {
      await this.ctx.credentials.unset(credentialRef(CRED_REF));
    } catch (e) {
      return { ok: false, error: String((e && e.message) || e), keySource: null, fetchedAt: null, usage: null };
    }
    return { ok: true, ...(await this.usage()) };
  }
}

export default OcgoUsageGateway;
