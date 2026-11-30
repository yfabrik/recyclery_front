import type { AxiosResponse } from "axios";
import type { SystemDatabaseResponse } from "@recyclerie/api/responses/system";
import axiosInstance from "./axios";

export const getSystemDatabase = (): Promise<
  AxiosResponse<SystemDatabaseResponse>
> => axiosInstance.get<SystemDatabaseResponse>("/api/system/database");
