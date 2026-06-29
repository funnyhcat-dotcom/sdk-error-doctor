import fs from 'node:fs';
import path from 'node:path';

const IGNORE_DIRS = new Set(['.git', 'node_modules', 'dist', 'build', 'coverage']);

function read(file) { try { return fs.readFileSync(file, 'utf8'); } catch { return ''; } }
function rel(root, file) { return path.relative(root, file).replaceAll(path.sep, '/'); }
function has(text, regex) { return regex.test(text); }

export function walkFiles(root, limit = 2500) {
  const out = [];
  const stack = [root];
  while (stack.length && out.length < limit) {
    const current = stack.pop();
    let entries = [];
    try { entries = fs.readdirSync(current, { withFileTypes: true }); } catch { continue; }
    for (const entry of entries) {
      const full = path.join(current, entry.name);
      if (entry.isDirectory()) {
        if (!IGNORE_DIRS.has(entry.name)) stack.push(full);
      } else if (entry.isFile()) out.push(full);
    }
  }
  return out;
}

export function extractErrorTypes(text) {
  const types = [];
  const patterns = [
    /class\s+([A-Z][A-Za-z0-9_]*(?:Error|Exception))\b/g,
    /interface\s+([A-Z][A-Za-z0-9_]*Error)\b/g,
    /type\s+([A-Z][A-Za-z0-9_]*Error)\b/g,
    /export\s+class\s+([A-Z][A-Za-z0-9_]*(?:Error|Exception))\b/g
  ];
  for (const pattern of patterns) for (const m of String(text).matchAll(pattern)) types.push(m[1]);
  return [...new Set(types)].sort();
}

export function auditSdkErrors(rootDir, options = {}) {
  const profile = options.profile || 'basic';
  const root = path.resolve(rootDir || '.');
  const errors = [];
  const warnings = [];
  const notes = [];
  if (!fs.existsSync(root)) return { ok: false, profile, grade: 'F', score: 0, errorTypes: [], filesChecked: 0, errors: ['Target directory does not exist.'], warnings, notes };

  const files = walkFiles(root).filter(f => /\.(js|mjs|cjs|ts|tsx|py|rb|go|java|kt|md|mdx)$/i.test(f));
  const corpus = files.map(read).join('\n');
  const docText = files.filter(f => /\.(md|mdx)$/i.test(f)).map(read).join('\n');
  const sourceText = files.filter(f => !/\.(md|mdx)$/i.test(f)).map(read).join('\n');
  const errorTypes = extractErrorTypes(corpus);

  if (files.length === 0) errors.push('No SDK source or documentation files found.');
  if (errorTypes.length === 0 && !has(corpus, /\b(ApiError|APIError|SDKError|RequestError|ResponseError|Exception)\b/i)) errors.push('No typed SDK error class/interface detected.');
  if (!has(corpus, /\b(error code|code:|error\.code|errorCode|type:|error type|ERR_[A-Z0-9_]+)\b/i)) errors.push('Missing stable error codes or error type field.');
  if (!has(corpus, /\b(status|statusCode|status_code|HTTP \d{3}|response\.status|4\d\d|5\d\d)\b/i)) warnings.push('Missing HTTP status mapping.');
  if (!has(corpus, /\b(request[_-]?id|trace[_-]?id|correlation[_-]?id|x-request-id|req_\w+)\b/i)) warnings.push('Missing request ID / trace ID exposure for support.');
  if (!has(corpus, /\b(retry|retries|retryable|backoff|rate limit|429|timeout|idempotent)\b/i)) warnings.push('Missing retryability or backoff guidance.');
  if (!has(corpus, /\b(catch|try|except|rescue|handle|instanceof|is .*error|switch.*code)\b/i)) errors.push('Missing error handling example.');
  if (!has(docText, /\b(troubleshooting|common errors|error handling|debugging|support)\b/i)) warnings.push('Missing troubleshooting / error handling docs section.');
  if (!has(corpus, /\b(message|details|cause|raw|response body|headers|metadata)\b/i)) warnings.push('Missing rich error details such as message, cause, metadata, headers, or raw response.');
  if (/todo|tbd|fixme|placeholder|coming soon|\?\?\?/i.test(corpus)) warnings.push('SDK error docs/source contain placeholder text.');
  if (/\b(secret|token|api[_-]?key|password)\s*[:=]\s*['"]?[A-Za-z0-9_\-]{8,}/i.test(corpus)) errors.push('Secret-like value appears in SDK files.');

  if (profile === 'strict') {
    if (!has(corpus, /\b(AuthenticationError|AuthorizationError|RateLimitError|TimeoutError|ValidationError|NotFoundError|ConflictError)\b/i)) warnings.push('Strict profile expects common specialized error types.');
    if (!has(corpus, /\b(serializ|toJSON|as_json|json\(\)|inspect|debug)\b/i)) warnings.push('Strict profile expects errors to serialize or debug cleanly.');
    if (!has(corpus, /\b(test|spec|fixture|mock|assert.*error|throws|raises)\b/i)) warnings.push('Strict profile expects tests/fixtures for SDK error behavior.');
    if (!has(corpus, /\b(semver|breaking|major version|backward compatible)\b/i)) notes.push('No error compatibility policy found; consider documenting error shape stability.');
  }

  const score = Math.max(0, Math.min(100, 100 - errors.length * 20 - warnings.length * 6));
  const grade = score >= 90 ? 'A' : score >= 75 ? 'B' : score >= 60 ? 'C' : score >= 40 ? 'D' : 'F';
  return { ok: errors.length === 0 && (!options.failOnWarning || warnings.length === 0), profile, grade, score, errorTypes, filesChecked: files.length, errors, warnings, notes };
}

export function formatReport(report, format = 'text') {
  if (format === 'json') return JSON.stringify(report, null, 2);
  if (format === 'markdown') return [
    '# SDK Error Doctor Report', '',
    `**Grade:** ${report.grade} (${report.score}/100)`,
    `**Files checked:** ${report.filesChecked}`,
    `**Error types:** ${report.errorTypes.join(', ') || 'None'}`, '',
    '## Errors', ...(report.errors.length ? report.errors : ['None']).map(x => `- ${x}`), '',
    '## Warnings', ...(report.warnings.length ? report.warnings : ['None']).map(x => `- ${x}`), '',
    '## Notes', ...(report.notes.length ? report.notes : ['None']).map(x => `- ${x}`)
  ].join('\n');
  return [
    `SDK Error Doctor: ${report.errors.length ? 'needs work' : 'ok'}`,
    `Profile: ${report.profile}`,
    `Grade: ${report.grade}`,
    `Score: ${report.score}/100`,
    `Files checked: ${report.filesChecked}`,
    `Error types: ${report.errorTypes.join(', ') || 'None'}`,
    `Errors: ${report.errors.length}`,
    ...report.errors.map(x => `  ✖ ${x}`),
    `Warnings: ${report.warnings.length}`,
    ...report.warnings.map(x => `  ⚠ ${x}`),
    ...report.notes.map(x => `  ℹ ${x}`)
  ].join('\n');
}
