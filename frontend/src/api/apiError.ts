import { uk } from '@/i18n';

export type ApiErrorCode =
  | 'BAD_REQUEST'
  | 'UNAUTHORIZED'
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'CONFLICT'
  | 'VALIDATION_ERROR'
  | 'RATE_LIMITED'
  | 'SERVER_ERROR'
  | 'SERVICE_UNAVAILABLE'
  | 'NETWORK_ERROR'
  | 'TIMEOUT'
  | 'UNKNOWN';

const STATUS_TO_CODE: Record<number, ApiErrorCode> = {
  400: 'BAD_REQUEST',
  401: 'UNAUTHORIZED',
  403: 'FORBIDDEN',
  404: 'NOT_FOUND',
  409: 'CONFLICT',
  422: 'VALIDATION_ERROR',
  429: 'RATE_LIMITED',
  500: 'SERVER_ERROR',
  502: 'SERVER_ERROR',
  503: 'SERVICE_UNAVAILABLE',
  504: 'TIMEOUT',
};

export function resolveHttpErrorMessage(status: number): string {
  const table = uk.errors.http as Record<number | string, string>;
  return table[status] ?? (status >= 500 ? uk.errors.http[500] : uk.errors.http.unknown);
}

export class ApiError extends Error {
  readonly status: number;
  readonly code: ApiErrorCode;
  readonly userMessage: string;
  readonly details?: unknown;
  readonly traceId?: string;

  constructor(params: {
    status: number;
    code?: ApiErrorCode;
    userMessage?: string;
    message?: string;
    details?: unknown;
    traceId?: string;
  }) {
    const userMessage = params.userMessage ?? resolveHttpErrorMessage(params.status);
    super(params.message ?? userMessage);
    this.name = 'ApiError';
    this.status = params.status;
    this.code = params.code ?? STATUS_TO_CODE[params.status] ?? 'UNKNOWN';
    this.userMessage = userMessage;
    this.details = params.details;
    this.traceId = params.traceId;
  }

  static fromStatus(
    status: number,
    options?: {
      userMessage?: string;
      message?: string;
      details?: unknown;
      traceId?: string;
    },
  ): ApiError {
    return new ApiError({
      status,
      code: STATUS_TO_CODE[status] ?? 'UNKNOWN',
      userMessage: options?.userMessage ?? resolveHttpErrorMessage(status),
      message: options?.message,
      details: options?.details,
      traceId: options?.traceId,
    });
  }

  static network(error?: unknown): ApiError {
    return new ApiError({
      status: 0,
      code: 'NETWORK_ERROR',
      userMessage: uk.errors.http.network,
      message: error instanceof Error ? error.message : uk.errors.http.network,
      details: error,
    });
  }

  static timeout(): ApiError {
    return new ApiError({
      status: 504,
      code: 'TIMEOUT',
      userMessage: uk.errors.http.timeout,
    });
  }
}

export function isApiError(error: unknown): error is ApiError {
  return error instanceof ApiError;
}

export function getUserErrorMessage(error: unknown): string {
  if (isApiError(error)) {
    return error.userMessage;
  }
  if (error instanceof Error && error.message) {
    return error.message;
  }
  return uk.errors.http.unknown;
}
