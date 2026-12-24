import requestApi from "@/utils/requestApi";
import type { ITrainingRunResponse } from "@/apis/training-run/models/trainingRun";
import { usePost, UsePostOptions } from "@/hooks/reactQuery";
import { useTranslation } from "react-i18next";
import { MessageType } from "@/utils/showMessage";

const url = "/api/v1/admin/training-runs";

export const activateTrainingRun = async (id: string): Promise<ITrainingRunResponse> => {
  return await requestApi.post<ITrainingRunResponse>(`${url}/${id}/activate`, {});
};

export const useActivateTrainingRun = (
  options?: UsePostOptions<ITrainingRunResponse, string>,
) => {
  const { t } = useTranslation();
  return usePost({
    mutationFn: activateTrainingRun,
    queryKey: ["training-runs"],
    messageSuccess: { content: t("The risk map now uses this version"), type: MessageType.Toast },
    messageError: { type: MessageType.Toast },
    ...options,
  });
};
