import type { IBaseResponse } from "@/types/BaseResponse";
import { usePost } from "@/hooks/reactQuery";
import { useTranslation } from "react-i18next";
import showMessage, { MessageLevel, MessageType } from "@/utils/showMessage";

interface AiSettingsMutationOptions<TResponse, TRequest> {
  mutationFn: (req: TRequest) => Promise<TResponse>;
  success?: string;
  failure: string;
  /** Messages for specific HTTP statuses: these endpoints send no message the app can show. */
  failureByStatus?: Record<number, string>;
}

/** Shared by the AI settings mutations. Messages are i18n keys. */
export const useAiSettingsMutation = <TResponse extends IBaseResponse, TRequest>({
  mutationFn,
  success,
  failure,
  failureByStatus,
}: AiSettingsMutationOptions<TResponse, TRequest>) => {
  const { t } = useTranslation();
  return usePost<TResponse, TRequest>({
    mutationFn,
    queryKey: ["ai-settings"],
    // The variables can hold an API key: drop them from the mutation cache as soon as nothing uses them.
    gcTime: 0,
    messageSuccess: { content: success, type: MessageType.Toast },
    silentError: true,
    onError: (error) =>
      showMessage({
        type: MessageType.Toast,
        level: MessageLevel.Error,
        title: t(failureByStatus?.[error.status ?? 0] ?? failure),
      }),
  });
};
