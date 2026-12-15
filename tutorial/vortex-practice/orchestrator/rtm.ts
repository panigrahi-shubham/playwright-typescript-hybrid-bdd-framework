// Part 17, step 4: the requirements traceability matrix: acceptance criterion ↔ test case ↔ Xray key ↔ result.
import type { Analysis, ExecutionResult, RtmRow, TestCase, XrayKeys } from './types';

export function buildRtm(analysis: Analysis, testCases: TestCase[], keys: XrayKeys, results?: ExecutionResult): RtmRow[] {
  const rows: RtmRow[] = [];
  for (const ac of analysis.acceptanceCriteria) {
    const covering = testCases.filter(tc => tc.covers.includes(ac.id));
    if (!covering.length) {
      rows.push({ storyKey: analysis.storyKey, acId: ac.id, acText: ac.text, testCaseId: '—', testTitle: 'NOT COVERED', xrayKey: '—', automated: false, result: 'not run' });
      continue;
    }
    for (const tc of covering) rows.push({
      storyKey: analysis.storyKey, acId: ac.id, acText: ac.text, testCaseId: tc.id, testTitle: tc.title,
      xrayKey: keys[tc.id] ?? '—', automated: tc.automate,
      result: !tc.automate ? 'manual' : results?.byTestCase[tc.id]?.status ?? 'not run'
    });
  }
  return rows;
}

export function coverage(rows: RtmRow[]) {
  const acs = [...new Set(rows.map(r => r.acId))];
  const covered = acs.filter(ac => rows.some(r => r.acId === ac && r.testCaseId !== '—'));
  const passing = acs.filter(ac => rows.some(r => r.acId === ac && r.result === 'passed'));
  return { total: acs.length, covered: covered.length, passing: passing.length, uncovered: acs.filter(a => !covered.includes(a)) };
}

const csvCell = (v: unknown) => `"${String(v).replace(/"/g, '""')}"`;
export function rtmCsv(rows: RtmRow[]): string {
  const head = ['Story', 'AC', 'Acceptance criterion', 'Test case', 'Title', 'Xray key', 'Automated', 'Result'];
  return [head, ...rows.map(r => [r.storyKey, r.acId, r.acText, r.testCaseId, r.testTitle, r.xrayKey, r.automated ? 'yes' : 'no', r.result])]
    .map(line => line.map(csvCell).join(',')).join('\n') + '\n';
}

const esc = (s: string) => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
export function rtmHtml(rows: RtmRow[], title: string): string {
  const c = coverage(rows);
  const colour: Record<RtmRow['result'], string> = { passed: '#1a7f37', failed: '#cf222e', skipped: '#9a6700', 'not run': '#6e7781', manual: '#0969da' };
  const body = rows.map(r => `<tr><td>${esc(r.acId)}</td><td>${esc(r.acText)}</td><td>${esc(r.testCaseId)}</td><td>${esc(r.testTitle)}</td>` +
    `<td>${esc(r.xrayKey)}</td><td>${r.automated ? 'yes' : 'no'}</td><td style="color:${colour[r.result]};font-weight:600">${r.result}</td></tr>`).join('\n');
  return `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>${esc(title)}</title>
<style>body{font:14px/1.5 system-ui,sans-serif;margin:24px;color:#1f2328}table{border-collapse:collapse;width:100%}
th,td{border:1px solid #d0d7de;padding:6px 8px;text-align:left;vertical-align:top}th{background:#f6f8fa}</style></head>
<body><h1>${esc(title)}</h1><p>Acceptance criteria: ${c.total} · covered by a test: ${c.covered} · with a passing automated test: ${c.passing}` +
`${c.uncovered.length ? ` · <strong>not covered: ${c.uncovered.join(', ')}</strong>` : ''}</p>
<table><thead><tr><th>AC</th><th>Acceptance criterion</th><th>Test case</th><th>Title</th><th>Xray</th><th>Automated</th><th>Result</th></tr></thead>
<tbody>${body}</tbody></table></body></html>\n`;
}
