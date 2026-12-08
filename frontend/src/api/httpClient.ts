import { env } from '@/config/env';
import { ApiError } from './apiError';

export interface HttpRequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: unknown;
  query?: Record<string, string | number | boolean | undefined>;
  headers?: Record<string, string>;
  signal?: AbortSignal;
  timeoutMs?: number;
}

function buildUrl(
  baseUrl: string,
  path: string,
  query?: HttpRequestOptions['query'],
): string {
  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  const url = new URL(`${baseUrl}${cleanPath}`, window.location.origin);

  if (query) {
    for (const [key, value] of Object.entries(query)) {
      if (value !== undefined && value !== '') {
        url.searchParams.set(key, String(value));
      }
    }
  }

  return url.toString();
}

export class HttpClient {
  private readonly baseUrl: string;
  private readonly defaultTimeoutMs: number;

  constructor(baseUrl: string = env.apiBaseUrl, defaultTimeoutMs = 15_000) {
    this.baseUrl = baseUrl.replace(/\/+$/, '');
    this.defaultTimeoutMs = defaultTimeoutMs;
  }

  async request<T>(path: string, options: HttpRequestOptions = {}): Promise<T> {
    const {
      method = 'GET',
      body,
      query,
      headers = {},
      signal,
      timeoutMs = this.defaultTimeoutMs,
    } = options;

    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), timeoutMs);

    const onExternalAbort = () => controller.abort();
    if (signal) {
      if (signal.aborted) {
        controller.abort();
      } else {
        signal.addEventListener('abort', onExternalAbort, { once: true });
      }
    }

    const requestHeaders: Record<string, string> = {
      Accept: 'application/json',
      ...headers,
    };

    let serializedBody: BodyInit | undefined;
    if (body !== undefined) {
      if (body instanceof FormData) {
        serializedBody = body;
      } else {
        requestHeaders['Content-Type'] = 'application/json';
        serializedBody = JSON.stringify(body);
      }
    }

    try {
      const response = await fetch(buildUrl(this.baseUrl, path, query), {
        method,
        credentials: 'include',
        headers: requestHeaders,
        body: serializedBody,
        signal: controller.signal,
      });

      const traceId = response.headers.get('x-trace-id') ?? undefined;

      if (!response.ok) {
        let details: unknown;
        let serverMessage: string | undefined;

        const contentType = response.headers.get('content-type') ?? '';
        if (contentType.includes('application/json')) {
          try {
            details = await response.json();
            if (
              details &&
              typeof details === 'object' &&
              'message' in details &&
              typeof (details as { message: unknown }).message === 'string'
            ) {
              serverMessage = (details as { message: string }).message;
            }
          } catch {
            // Ignore malformed error body
          }
        }

        throw ApiError.fromStatus(response.status, {
          message: serverMessage,
          details,
          traceId,
        });
      }

      if (response.status === 204) {
        return undefined as T;
      }

      const text = await response.text();
      if (!text) {
        return undefined as T;
      }

      return JSON.parse(text) as T;
    } catch (error) {
      if (error instanceof ApiError) {
        throw error;
      }
      if (error instanceof DOMException && error.name === 'AbortError') {
        throw ApiError.timeout();
      }
      throw ApiError.network(error);
    } finally {
      window.clearTimeout(timer);
      if (signal) {
        signal.removeEventListener('abort', onExternalAbort);
      }
    }
  }

  get<T>(path: string, options?: Omit<HttpRequestOptions, 'method' | 'body'>): Promise<T> {
    return this.request<T>(path, { ...options, method: 'GET' });
  }

  post<T>(
    path: string,
    body?: unknown,
    options?: Omit<HttpRequestOptions, 'method' | 'body'>,
  ): Promise<T> {
    return this.request<T>(path, { ...options, method: 'POST', body });
  }

  patch<T>(
    path: string,
    body?: unknown,
    options?: Omit<HttpRequestOptions, 'method' | 'body'>,
  ): Promise<T> {
    return this.request<T>(path, { ...options, method: 'PATCH', body });
  }
}

export const httpClient = new HttpClient();
