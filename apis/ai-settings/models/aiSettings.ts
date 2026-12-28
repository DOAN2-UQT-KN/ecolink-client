import type { IBaseResponse } from "@/types/BaseResponse";

export type AiProviderId = "minimax" | "claude";

export interface IAiProvider {
  id: AiProviderId;
  model: string;
  configured: boolean;
  key_last4: string | null;
  /** "server" is a key set on the server itself, which cannot be removed here. */
  key_source: "admin" | "server" | null;
  updated_at: string | null;
}

export interface IAiSettings {
  active_provider: AiProviderId;
  /** False when the server cannot store keys. */
  encryption_ready: boolean;
  providers: IAiProvider[];
}

export interface IAiProviderTest {
  ok: boolean;
  code: "ok" | "not_configured" | "invalid_key" | "no_credit" | "rate_limited" | "unavailable" | "error";
}

export interface ISaveAiProviderKeyRequest {
  id: AiProviderId;
  api_key: string;
}

export type IAiSettingsResponse = IBaseResponse<IAiSettings>;
export type ITestAiProviderResponse = IBaseResponse<IAiProviderTest>;
