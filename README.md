# sdk-error-doctor

[![CI](https://github.com/funnyhcat-dotcom/sdk-error-doctor/actions/workflows/ci.yml/badge.svg)](https://github.com/funnyhcat-dotcom/sdk-error-doctor/actions/workflows/ci.yml)
[![runtime](https://img.shields.io/badge/runtime-node%2018%2B-brightgreen)](https://nodejs.org/)
[![license](https://img.shields.io/badge/license-MIT-blue)](LICENSE)

`sdk-error-doctor` is a zero-dependency CLI that audits SDKs for developer-friendly error handling.

It checks for:

- typed SDK error classes or interfaces
- stable error codes / error type fields
- HTTP status mapping
- request ID / trace ID exposure
- retryability and backoff guidance
- error handling examples
- troubleshooting / common errors docs
- rich details such as message, cause, metadata, headers, or raw response
- specialized errors in strict mode
- serialization/debuggability in strict mode
- tests or fixtures for error behavior

## Quick start

```bash
npx sdk-error-doctor . --profile strict --fail-on-warning
```

Or from source:

```bash
npm install
npm run check
node bin/sdk-error-doctor.js examples/good --profile strict
```

## CLI

```text
sdk-error-doctor <sdk-dir> [options]

Options:
  --profile <basic|strict>       Audit profile (default: basic)
  --format <text|json|markdown>  Output format (default: text)
  --fail-on-error                Exit non-zero when errors are found
  --fail-on-warning              Exit non-zero on warnings or errors
```

## Why people use it

SDK users need errors they can catch, inspect, log, retry, and send to support. This tool catches weak SDK error design before release.

## Exit codes

- `0`: audit completed and passed selected failure mode
- `1`: audit completed but failed `--fail-on-error` or `--fail-on-warning`
- `2`: invalid CLI usage or unreadable directory
