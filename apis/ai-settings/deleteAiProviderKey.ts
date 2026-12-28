import requestApi from "@/utils/requestApi";
import type { AiProviderId, IAiSettings, IAiSettingsResponse } from "@/apis/ai-settings/models/aiSettings";
import { useAiSettingsMutation } from "@/apis/ai-settings/useAiSettingsMutation";

const url = "/api/v1/admin/ai-settings/providers";

export const deleteAiProviderKey = async (id: AiProviderId): Promise<IAiSettingsResponse> => {
  return { success: true, data: await requestApi.delete<IAiSettings>(`${url}/${id}/key`) };
};

export const useDeleteAiProviderKey = () =>
  useAiSettingsMutation({
    mutationFn: deleteAiProviderKey,
    success: "API key removed",
    failure: "Could not remove the API key. Please try again.",
    failureByStatus: { 409: "This provider is in use and would have no key left. Switch to the other one first." },
  });
