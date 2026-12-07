import { useQuery } from '@tanstack/react-query';
import { apiClient } from '@/lib/axios';
import type { ApiSuccessResponse, SystemHealthStatus } from '@/types/api.types';

async function fetchSystemHealth(): Promise<SystemHealthStatus> {
  const response = await apiClient.get<ApiSuccessResponse<SystemHealthStatus>>('/health');
  return response.data.data;
}

export function useHealthCheck() {
  return useQuery({
    queryKey: ['system', 'health'],
    queryFn: fetchSystemHealth,
    refetchInterval: 30_000,
  });
}
