export class SDKError extends Error {
  code: string;
  statusCode?: number;
  requestId?: string;
  retryable: boolean;
  details?: unknown;
  cause?: unknown;
  headers?: Record<string, string>;
  raw?: unknown;
  constructor(message: string, options: { code: string; statusCode?: number; requestId?: string; retryable?: boolean; cause?: unknown; details?: unknown; headers?: Record<string,string>; raw?: unknown }) {
    super(message);
    this.code = options.code;
    this.statusCode = options.statusCode;
    this.requestId = options.requestId;
    this.retryable = Boolean(options.retryable);
    this.cause = options.cause;
    this.details = options.details;
    this.headers = options.headers;
    this.raw = options.raw;
  }
  toJSON() { return { message: this.message, code: this.code, statusCode: this.statusCode, requestId: this.requestId, retryable: this.retryable, details: this.details }; }
}
export class AuthenticationError extends SDKError {}
export class AuthorizationError extends SDKError {}
export class RateLimitError extends SDKError {}
export class TimeoutError extends SDKError {}
export class ValidationError extends SDKError {}
export class NotFoundError extends SDKError {}
export class ConflictError extends SDKError {}

export function mapStatus(status: number, requestId: string) {
  if (status === 429) return new RateLimitError('Rate limit exceeded', { code: 'ERR_RATE_LIMIT', statusCode: 429, requestId, retryable: true });
  if (status === 401) return new AuthenticationError('Authentication failed', { code: 'ERR_AUTHENTICATION', statusCode: 401, requestId });
  return new SDKError('HTTP error', { code: 'ERR_HTTP', statusCode: status, requestId });
}
