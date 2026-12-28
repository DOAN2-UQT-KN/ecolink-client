import requestApi from "@/utils/requestApi";
import type { IAiSettings, IAiSettingsResponse } from "@/apis/ai-settings/models/aiSettings";
import { useGet } from "@/hooks/reactQuery";

const url = "/api/v1/admin/ai-settings";

/** These endpoints answer with raw JSON, so it is wrapped in the envelope `useGet`/`usePost` expect. */
export const getAiSettings = async (): Promise<IAiSettingsResponse> => {
  return { success: true, data: await requestApi.get<IAiSettings>(url) };
};

export const useGetAiSettings = () => {
  return useGet({ queryKey: ["ai-settings"], queryFn: getAiSettings });
};
