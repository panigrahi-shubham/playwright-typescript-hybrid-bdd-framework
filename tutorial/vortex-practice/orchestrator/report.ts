// Part 17, step 7: summary reporting for people (Markdown) and for tools (JSON).
import type { Analysis, ExecutionResult, RtmRow, Story, TestCase, XrayKeys } from './types';
import { coverage } from './rtm';

export function summaryMarkdown(input: {
  story: Story; analysis: Analysis; testCases: TestCase[]; keys: XrayKeys; rows: RtmRow[];
  results: ExecutionResult; specPath: string; executionKey: string; mode: string;
}): string {
  const { story, analysis, testCases, keys, rows, results, specPath, executionKey, mode } = input;
  const c = coverage(rows);
  const failures = Object.entries(results.byTestCase).filter(([, r]) => r.status === 'failed');
  const verdict = failures.length ? '🔴 Not ready: automated checks failed' : c.uncovered.length ? '🟡 Gaps: some criteria have no test' : '🟢 Ready: every criterion is covered and automated checks pass';
  return [
    `# QA summary — ${story.key}: ${story.summary}`, '',
    `**Verdict:** ${verdict}  `, `**Mode:** ${mode}  `, `**Test execution:** ${executionKey}`, '',
    '| Acceptance criteria | Covered | Passing (automated) | Test cases | Automated | Passed | Failed | Duration |',
    '|---|---|---|---|---|---|---|---|',
    `| ${c.total} | ${c.covered} | ${c.passing} | ${testCases.length} | ${testCases.filter(t => t.automate).length} | ${results.passed} | ${results.failed} | ${(results.durationMs / 1000).toFixed(1)} s |`, '',
    '## Traceability', '',
    '| AC | Test case | Xray | Result |', '|---|---|---|---|',
    ...rows.map(r => `| ${r.acId} | ${r.testCaseId} ${r.testTitle} | ${r.xrayKey} | ${r.result} |`), '',
    ...(failures.length ? ['## Failures', '', ...failures.flatMap(([id, r]) => [`### ${id} (${keys[id] ?? '—'})`, '', '```', r.error ?? '', '```', ''])] : []),
    ...(analysis.risks.length ? ['## Risks noted during analysis', '', ...analysis.risks.map(x => `- ${x}`), ''] : []),
    ...(analysis.questions.length ? ['## Open questions for the product owner', '', ...analysis.questions.map(x => `- ${x}`), ''] : []),
    '## Files', '', `- Generated spec: \`${specPath}\``, '- Traceability matrix: `rtm.html`, `rtm.csv`', '- Xray payloads: `xray-import-tests.json`, `xray-import-execution.xml`', '- Raw results: `results.json`, `junit.xml`', ''
  ].join('\n');
}
