import axios, { AxiosError } from 'axios';
import type { ApiErrorResponse } from '@/types/api.types';

export const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || '/api',
  withCredentials: true,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
});

export function getApiErrorMessage(error: unknown, fallback = 'An unexpected error occurred'): string {
  if (error instanceof AxiosError) {
    const responseData = error.response?.data as Partial<ApiErrorResponse> | undefined;
    if (typeof responseData?.message === 'string' && responseData.message.length > 0) {
      return responseData.message;
    }
    if (error.message) {
      return error.message;
    }
  }
  if (error instanceof Error && error.message.length > 0) {
    return error.message;
  }
  return fallback;
}
