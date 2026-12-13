// Runs the backend and frontend test suites with coverage and writes TEST_REPORT.md.
// Usage (from the repo root, after `npm install` in backend/ and frontend/):
//   node scripts/test-report.mjs
import { execSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const work = mkdtempSync(path.join(tmpdir(), 'test-report-'));

/** Runs one package's Vitest suite and collects its results and coverage summary. */
function runSuite(name) {
  const cwd = path.join(root, name);
  const results = path.join(work, `${name}-results.json`);
  const coverageDir = path.join(work, `${name}-coverage`);
  execSync(
    [
      'npx vitest run --coverage',
      '--reporter=json',
      `--outputFile=${results}`,
      '--coverage.reporter=json-summary',
      `--coverage.reportsDirectory=${coverageDir}`,
    ].join(' '),
    { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], env: { ...process.env, FORCE_COLOR: '0' } },
  );
  const { total, ...byFile } = JSON.parse(readFileSync(path.join(coverageDir, 'coverage-summary.json'), 'utf8'));
  return { name, cwd, results: JSON.parse(readFileSync(results, 'utf8')), coverage: total, byFile };
}

const pct = (metric) => `${metric.pct.toFixed(2)}%`;
const seconds = (r) => {
  const end = Math.max(...r.testResults.map((f) => f.endTime));
  return `${((end - r.startTime) / 1000).toFixed(1)} s`;
};

function suiteSection(suite) {
  const { results: r, coverage: c } = suite;
  const files = [...r.testResults].sort((a, b) => a.name.localeCompare(b.name));
  const lines = [
    `## ${suite.name === 'backend' ? 'Backend (API)' : 'Frontend (React SPA)'}`,
    '',
    `**${r.numPassedTests} / ${r.numTotalTests} tests passed** in ${files.length} files` +
      (r.numFailedTests ? ` — **${r.numFailedTests} failed**` : '') +
      ` · ${seconds(r)}`,
    '',
    '| Statements | Branches | Functions | Lines |',
    '| ---: | ---: | ---: | ---: |',
    `| ${pct(c.statements)} | ${pct(c.branches)} | ${pct(c.functions)} | ${pct(c.lines)} |`,
    '',
    '<details><summary>Coverage by file</summary>',
    '',
    '| File | Statements | Branches | Functions | Lines |',
    '| --- | ---: | ---: | ---: | ---: |',
    ...Object.entries(suite.byFile)
      .map(([file, m]) => [path.relative(suite.cwd, file).split(path.sep).join('/'), m])
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([file, m]) => `| ${file} | ${pct(m.statements)} | ${pct(m.branches)} | ${pct(m.functions)} | ${pct(m.lines)} |`),
    '',
    '</details>',
    '',
    '<details><summary>Every test</summary>',
    '',
  ];
  for (const file of files) {
    const relative = path.relative(suite.cwd, file.name).split(path.sep).join('/');
    lines.push(`**${relative}**`, '');
    for (const test of file.assertionResults) {
      const mark = test.status === 'passed' ? '✅' : test.status === 'failed' ? '❌' : '⏭️';
      lines.push(`- ${mark} ${[...test.ancestorTitles, test.title].join(' › ')}`);
    }
    lines.push('');
  }
  lines.push('</details>', '');
  return lines.join('\n');
}

try {
  const suites = ['backend', 'frontend'].map(runSuite);
  const total = suites.reduce((sum, s) => sum + s.results.numTotalTests, 0);
  const passed = suites.reduce((sum, s) => sum + s.results.numPassedTests, 0);
  const report = [
    '# Test report',
    '',
    `Generated ${new Date().toISOString().slice(0, 10)} with \`node scripts/test-report.mjs\` on Node ${process.version}.`,
    '',
    `**${passed} / ${total} automated tests pass** across both packages.`,
    '',
    '| Suite | Tests | Statements | Branches | Functions | Lines |',
    '| --- | ---: | ---: | ---: | ---: | ---: |',
    ...suites.map(
      (s) =>
        `| ${s.name} | ${s.results.numPassedTests}/${s.results.numTotalTests} | ${pct(s.coverage.statements)} | ` +
        `${pct(s.coverage.branches)} | ${pct(s.coverage.functions)} | ${pct(s.coverage.lines)} |`,
    ),
    '',
    'The backend tests run the real Express app over HTTP (Supertest) against a fresh in-memory SQLite',
    'database per test, with a fixed clock. The frontend tests render the app with Testing Library',
    'against a fake API. `server.ts` and the seed script are excluded from backend coverage, and',
    '`main.tsx` from frontend coverage, because they only wire things together.',
    '',
    'There is also a browser smoke test against the real running stack: `e2e/smoke.mjs`, run with',
    '`npm run smoke` in `e2e/`. It is described in the README and not counted here.',
    '',
    ...suites.map(suiteSection),
  ].join('\n');
  writeFileSync(path.join(root, 'TEST_REPORT.md'), report);
  console.log(`TEST_REPORT.md written: ${passed}/${total} tests passed`);
} finally {
  rmSync(work, { recursive: true, force: true });
}
