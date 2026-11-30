import { apiClient } from "@/services/api-client";

export type HealthResponse = {
  data: {
    service: string;
    status: string;
    version: string;
    timestamp: string;
    checks: Record<string, string>;
  };
};

export function getApiHealth(): Promise<HealthResponse> {
  return apiClient<HealthResponse>({ path: "/health" });
}
