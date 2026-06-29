# Demo

```bash
node bin/sdk-error-doctor.js examples/good --profile strict
node bin/sdk-error-doctor.js examples/bad --fail-on-error
node bin/sdk-error-doctor.js examples/good --format markdown
```

Use it before releasing SDKs to catch weak error types, missing error codes, unclear retry behavior, and missing troubleshooting docs.
