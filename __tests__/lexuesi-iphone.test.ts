// The reader on iPhone (contract rule 73, lesson 95): WebKit gives the page no touch and no selection from a book's frame without
// `allow-scripts`. With it, only the hashes in the page's Content-Security-Policy keep a book's own scripts from running.
import { createHash } from 'crypto';
import { readFileSync } from 'fs';
import { join } from 'path';

const FAQJA = readFileSync(join(__dirname, '..', 'assets/lexuesi/lexuesi.html'), 'utf8');
const CSP = FAQJA.match(/http-equiv="Content-Security-Policy" content="([^"]*)"/)![1];
const SKRIPTET = CSP.split(';').map((d) => d.trim()).find((d) => d.startsWith('script-src'))!.split(/\s+/).slice(1);

test('korniza e librit i lë dëgjuesit e faqes të punojnë te WebKit', () => {
  expect(FAQJA).toMatch(/renderTo\('epub', \{[^}]*allowScriptedContent: true/);
});

test('vetëm skriptet e faqes sonë lejohen, secili me gjurmën e vet', () => {
  const tona = [...FAQJA.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => `'sha256-${createHash('sha256').update(m[1], 'utf8').digest('base64')}'`);
  expect(tona).toHaveLength(6);
  expect(SKRIPTET.filter((s) => s.startsWith("'sha256-"))).toEqual(tona); // a stale hash would leave the reader blank
  expect(SKRIPTET.filter((s) => !s.startsWith("'sha256-"))).toEqual(["'wasm-unsafe-eval'"]); // no 'unsafe-inline', no blob:, no host
  expect(CSP).toMatch(/^default-src 'none'/);
  expect(FAQJA).not.toMatch(/<[a-z]+\s[^>]*\son(load|click|error)=/i); // an inline handler has no hash: it would not run
});

test('skriptet e librit hiqen nga çdo kapitull para se të hapet', () => {
  expect(FAQJA).toMatch(/spine\.hooks\.content\.register\(function \(kapitulli\) \{[^\n]*querySelectorAll\('script'\)[^\n]*removeChild/);
});
