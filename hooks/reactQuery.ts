import {
  MutationOptions,
  QueryKey,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";
import showMessage, { MessageLevel, MessageType } from "@/utils/showMessage";
import { IBaseResponse } from "@/types/BaseResponse";
import { useTranslation } from "react-i18next";
import useAuthStore from "@/stores/useAuthStore";
import { apiErrorMessage } from "@/constants/apiErrorMessages";

export const CACHE_TIME_DEFAULT = 5 * 60 * 1000;

interface Message {
  content?: string | React.ReactNode;
  type?: MessageType;
}

export interface QueryError {
  message: string;
  success: boolean;
  /** Machine-readable code from the server envelope (e.g. `OWNER_QUOTA_EXCEEDED`). */
  code?: string;
  status?: number;
  errors?: {
    message: string;
    extensions?: {
      code?: string;
      status_code?: number;
    };
  }[];
}

export interface UsePostOptions<TResponse, TRequest>
  extends MutationOptions<TResponse, QueryError, TRequest> {
  queryKey?: QueryKey;
  silentError?: boolean;
  messageError?: Message;
  messageSuccess?: Message;
}

export const usePost = <TResponse extends IBaseResponse, TRequest>(
  options: UsePostOptions<TResponse, TRequest>,
) => {
  const {
    queryKey,
    silentError,
    messageError,
    messageSuccess,
    onSuccess,
    onError,
    onSettled,
    ...rest
  } = options;

  const { t } = useTranslation();
  const queryClient = useQueryClient();

  return useMutation<TResponse, QueryError, TRequest>({
    ...rest,

    async onMutate() {
      if (queryKey?.length) {
        await queryClient.cancelQueries({ queryKey });
      }
    },

    onSuccess(data, variables, onMutateResult, context) {
      if (messageSuccess?.content) {
        showMessage({
          type: MessageType.Toast,
          level: MessageLevel.Success,
          title:
            typeof messageSuccess.content === "string"
              ? t(messageSuccess.content)
              : messageSuccess.content,
        });
      }

      onSuccess?.(data, variables, onMutateResult, context);
    },

    onError(error, variables, onMutateResult, context) {
      if (error.errors?.[0]?.extensions?.status_code === 401 || error.message?.includes("401")) {
        useAuthStore.getState().setLogoutSuccess();
        document.cookie = "refresh_token=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT";
      }

      if (!silentError) {
        const rawTitle =
          apiErrorMessage(error, t) ??
          error.errors?.[0]?.message ??
          messageError?.content ??
          error.message;
        showMessage({
          type: MessageType.Toast,
          level: MessageLevel.Error,
          title: typeof rawTitle === "string" ? t(rawTitle) : rawTitle,
        });
      }

      onError?.(error, variables, onMutateResult, context);
    },

    onSettled(data, error, variables, onMutateResult, context) {
      if (queryKey?.length) {
        queryClient.invalidateQueries({ queryKey });
      }

      onSettled?.(data, error, variables, onMutateResult, context);
    },
  });
};

import { UseQueryOptions, useQuery, UseQueryResult } from "@tanstack/react-query";

export interface UseGetOptions<TResponse, TError = QueryError>
  extends Omit<UseQueryOptions<TResponse, TError>, "queryKey" | "queryFn"> {
  queryKey: QueryKey;
  queryFn: () => Promise<TResponse>;
  silentError?: boolean;
  messageError?: Message;
}

export const useGet = <TResponse extends IBaseResponse>(
  options: UseGetOptions<TResponse>,
): UseQueryResult<TResponse, QueryError> => {
  const { queryKey, queryFn, silentError, messageError, ...rest } = options;
  const { t } = useTranslation();

  return useQuery<TResponse, QueryError>({
    queryKey,
    queryFn,
    ...rest,
    // Note: useQuery doesn't have a direct onError callback in v5 as it used to.
    // However, for consistency with usePost, we can handle errors in a side effect if needed,
    // but usually in v5, global error handling is preferred or using the error state in the component.
    // The current queryClient has a global onError handler.
  });
};

import { InfiniteData, useInfiniteQuery } from "@tanstack/react-query";

export interface UseGetInfiniteOptions<TResponse> {
  queryKey: QueryKey;
  /** Fetches one page; `cursor` is undefined for the first. */
  queryFn: (cursor: string | undefined) => Promise<TResponse>;
  /** Cursor of the page after `page`, or undefined when it is the last. */
  nextCursor: (page: TResponse) => string | undefined;
  enabled?: boolean;
  staleTime?: number;
}

/** Cursor-paged list (the feed): same role as `useGet` for one page. */
export const useGetInfinite = <TResponse extends IBaseResponse>(options: UseGetInfiniteOptions<TResponse>) => {
  const { queryKey, queryFn, nextCursor, ...rest } = options;
  return useInfiniteQuery<TResponse, QueryError, InfiniteData<TResponse, string | undefined>, QueryKey, string | undefined>({
    queryKey,
    queryFn: ({ pageParam }) => queryFn(pageParam),
    initialPageParam: undefined,
    getNextPageParam: (last) => nextCursor(last),
    ...rest,
  });
};
