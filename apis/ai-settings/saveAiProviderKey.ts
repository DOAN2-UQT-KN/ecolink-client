import requestApi from "@/utils/requestApi";
import type { IAiSettings, IAiSettingsResponse, ISaveAiProviderKeyRequest } from "@/apis/ai-settings/models/aiSettings";
import { useAiSettingsMutation } from "@/apis/ai-settings/useAiSettingsMutation";

const url = "/api/v1/admin/ai-settings/providers";

export const saveAiProviderKey = async ({ id, api_key }: ISaveAiProviderKeyRequest): Promise<IAiSettingsResponse> => {
  return { success: true, data: await requestApi.put<IAiSettings>(`${url}/${id}/key`, { api_key }) };
};

export const useSaveAiProviderKey = () =>
  useAiSettingsMutation({
    mutationFn: saveAiProviderKey,
    success: "API key saved",
    failure: "Could not save the API key. Please try again.",
    failureByStatus: { 503: "The server is not set up to store keys yet." },
  });
