import test from 'node:test';
import assert from 'node:assert/strict';
import { auditSdkErrors, extractErrorTypes, formatReport, walkFiles } from '../src/index.js';

test('extracts error types', () => {
  assert.deepEqual(extractErrorTypes('export class SDKError extends Error {} interface ApiError {}'), ['ApiError', 'SDKError']);
});

test('walks files', () => {
  const files = walkFiles('examples/good');
  assert.ok(files.some(f => f.endsWith('errors.ts')));
});

test('passes strict good sdk', () => {
  const report = auditSdkErrors('examples/good', { profile: 'strict', failOnWarning: true });
  assert.equal(report.ok, true);
  assert.equal(report.grade, 'A');
  assert.ok(report.errorTypes.includes('SDKError'));
});

test('fails bad sdk', () => {
  const report = auditSdkErrors('examples/bad', { profile: 'basic' });
  assert.equal(report.ok, false);
  assert.match(report.errors.join('\n'), /typed SDK error/);
  assert.match(report.errors.join('\n'), /stable error codes/);
});

test('formats reports', () => {
  const report = auditSdkErrors('examples/good');
  assert.doesNotThrow(() => JSON.parse(formatReport(report, 'json')));
  assert.match(formatReport(report, 'markdown'), /SDK Error Doctor Report/);
});
