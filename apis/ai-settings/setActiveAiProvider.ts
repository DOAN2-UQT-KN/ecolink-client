import requestApi from "@/utils/requestApi";
import type { AiProviderId, IAiSettings, IAiSettingsResponse } from "@/apis/ai-settings/models/aiSettings";
import { useAiSettingsMutation } from "@/apis/ai-settings/useAiSettingsMutation";

const url = "/api/v1/admin/ai-settings/active";

export const setActiveAiProvider = async (provider: AiProviderId): Promise<IAiSettingsResponse> => {
  return { success: true, data: await requestApi.put<IAiSettings>(url, { provider }) };
};

export const useSetActiveAiProvider = () =>
  useAiSettingsMutation({
    mutationFn: setActiveAiProvider,
    success: "AI provider changed",
    failure: "Could not change the AI provider. Please try again.",
    failureByStatus: { 409: "This provider has no key yet." },
  });
