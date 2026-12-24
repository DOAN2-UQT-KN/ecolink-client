import requestApi from "@/utils/requestApi";
import type { IGetTrainingDataResponse } from "@/apis/training-data/models/trainingData";
import { useGet } from "@/hooks/reactQuery";

const url = "/api/v1/admin/training-data";

export const getTrainingData = async (): Promise<IGetTrainingDataResponse> => {
  return await requestApi.get<IGetTrainingDataResponse>(url);
};

export const useGetTrainingData = () => {
  return useGet({ queryKey: ["training-data"], queryFn: getTrainingData });
};
