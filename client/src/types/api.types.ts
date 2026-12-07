export interface ValidationIssue {
  field?: string;
  message: string;
}

export interface ApiSuccessResponse<T> {
  success: true;
  message: string;
  data: T;
  meta?: Record<string, unknown>;
}

export interface ApiErrorResponse {
  success: false;
  message: string;
  errors?: ValidationIssue[];
}

export interface SystemHealthStatus {
  status: 'ok' | 'degraded';
  environment: string;
  timestamp: string;
  uptimeSeconds: number;
  database: {
    status: 'connected' | 'disconnected';
    name: string;
    version?: string;
    error?: string;
  };
}
