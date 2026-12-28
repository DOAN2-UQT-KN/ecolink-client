import requestApi from "@/utils/requestApi";
import type { AiProviderId, IAiProviderTest, ITestAiProviderResponse } from "@/apis/ai-settings/models/aiSettings";
import { useAiSettingsMutation } from "@/apis/ai-settings/useAiSettingsMutation";

const url = "/api/v1/admin/ai-settings/providers";

export const testAiProvider = async (id: AiProviderId): Promise<ITestAiProviderResponse> => {
  return { success: true, data: await requestApi.post<IAiProviderTest>(`${url}/${id}/test`, {}) };
};

export const useTestAiProvider = () =>
  useAiSettingsMutation({
    mutationFn: testAiProvider,
    failure: "Could not run the check. Please try again.",
  });
