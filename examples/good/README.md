# Good SDK Error Example

## Error handling and troubleshooting

The SDK throws typed errors such as `AuthenticationError`, `RateLimitError`, `TimeoutError`, `ValidationError`, `NotFoundError`, and `ConflictError`.

```ts
try {
  await client.customers.get('cus_123');
} catch (error) {
  if (error instanceof RateLimitError && error.retryable) {
    await backoff.retry(error);
  }
  console.log(error.code, error.statusCode, error.requestId, error.message, error.details, error.headers, error.raw);
}
```

Common errors include `ERR_RATE_LIMIT`, `ERR_AUTHENTICATION`, and `ERR_VALIDATION`. HTTP 400, 401, 404, 409, 429, and 500 status codes map to SDK error types. Include `request_id` / `x-request-id` when contacting support. Tests and fixtures assert error behavior, throws, and mock API responses. Error shape is backward compatible; breaking changes follow SemVer major version policy.
