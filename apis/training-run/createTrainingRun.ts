import requestApi from "@/utils/requestApi";
import type { ITrainingRunResponse } from "@/apis/training-run/models/trainingRun";
import { usePost, UsePostOptions } from "@/hooks/reactQuery";
import { useTranslation } from "react-i18next";
import { MessageType } from "@/utils/showMessage";

const url = "/api/v1/admin/training-runs";

export const createTrainingRun = async (): Promise<ITrainingRunResponse> => {
  return await requestApi.post<ITrainingRunResponse>(url, {});
};

export const useCreateTrainingRun = (
  options?: UsePostOptions<ITrainingRunResponse, void>,
) => {
  const { t } = useTranslation();
  return usePost({
    mutationFn: createTrainingRun,
    queryKey: ["training-runs"],
    messageSuccess: { content: t("Training started"), type: MessageType.Toast },
    messageError: { type: MessageType.Toast },
    ...options,
  });
};
