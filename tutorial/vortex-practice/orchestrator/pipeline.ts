// Part 17: the orchestrator. Requirement → test cases → Xray → RTM → Playwright → run → report.
//
//   npm run qa:pipeline -- VQA-101 --replay          offline: local story, saved AI answers, Xray dry run
//   npm run qa:pipeline -- VQA-101                   Claude writes analysis, test cases and the spec (local story, Xray dry run)
//   npm run qa:pipeline -- VQA-101 --live            real Jira and Xray as well (credentials in .env)
//   add --record to save Claude's answers as the new replay recordings
//
// Every step writes its output to qa-runs/<story>/<timestamp>/, so a run can be inspected and a failed step re-run.
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import 'dotenv/config';
import { LocalStories, JiraCloud, type StorySource } from './jira';
import { XrayCloud, XrayDryRun, type TestPublisher } from './xray';
import { AiAgents } from './ai-steps';
import { buildRtm, rtmCsv, rtmHtml, coverage } from './rtm';
import { runSpec } from './execute';
import { summaryMarkdown } from './report';

const ROOT = path.resolve(__dirname, '..');
const args = process.argv.slice(2);
const flags = new Set(args.filter(a => a.startsWith('--')));
const storyKey = args.find(a => !a.startsWith('--')) ?? 'VQA-101';
const live = flags.has('--live');
const projectKey = process.env.XRAY_PROJECT_KEY ?? storyKey.split('-')[0];

const save = (dir: string, file: string, data: unknown) =>
  writeFile(path.join(dir, file), typeof data === 'string' ? data : JSON.stringify(data, null, 2));

async function step<T>(n: number, name: string, fn: () => Promise<T>): Promise<T> {
  const t = Date.now();
  process.stdout.write(`${n}. ${name} … `);
  try { const out = await fn(); console.log(`done (${((Date.now() - t) / 1000).toFixed(1)} s)`); return out; }
  catch (e) { console.log('FAILED'); throw e; }
}

async function main(): Promise<void> {
  const mode = flags.has('--replay') ? 'replay' : 'claude';
  const out = path.join(ROOT, 'qa-runs', storyKey, new Date().toISOString().replace(/[:.]/g, '-'));
  await mkdir(out, { recursive: true });
  const jira: StorySource = live ? new JiraCloud() : new LocalStories();
  const xray: TestPublisher = live ? new XrayCloud(projectKey) : new XrayDryRun(projectKey);
  const ai = new AiAgents(mode, storyKey, flags.has('--record'));
  console.log(`Orchestrator: ${storyKey} · AI ${mode} · ${live ? 'live Jira/Xray' : 'local story, Xray dry run'}\n`);

  const story = await step(0, 'Read story', () => jira.getStory(storyKey));
  await save(out, '0-story.json', story);

  const analysis = await step(1, 'JIRA story analysis', () => ai.analyseStory(story));
  await save(out, '1-analysis.json', analysis);

  const testCases = await step(2, 'Manual test case generation', () => ai.designTestCases(analysis));
  await save(out, '2-test-cases.json', testCases);

  const keys = await step(3, `Xray upload (${live ? 'live' : 'dry run'})`, async () => {
    const k = await xray.publishTests(testCases, story.key, out);
    if (live) for (const key of Object.values(k)) await (jira as JiraCloud).linkTestToStory(key, story.key);
    return k;
  });
  await save(out, '3-xray-keys.json', keys);

  await step(4, 'RTM generation', async () => {
    const rows = buildRtm(analysis, testCases, keys);
    await save(out, '4-rtm-before-run.csv', rtmCsv(rows));
  });

  const automation = await step(5, 'Automation generation', () => ai.writeAutomation(story.key, testCases, keys));
  const specPath = path.join('tests', 'generated', automation.fileName);
  await mkdir(path.join(ROOT, 'tests', 'generated'), { recursive: true });
  await writeFile(path.join(ROOT, specPath), automation.code);
  await save(out, '5-automation.json', automation);

  const results = await step(6, 'Test execution', () => runSpec(specPath, out));

  const summary = await step(7, 'Summary reporting', async () => {
    const rows = buildRtm(analysis, testCases, keys, results);
    await save(out, 'rtm.csv', rtmCsv(rows));
    await save(out, 'rtm.html', rtmHtml(rows, `Traceability — ${story.key}: ${story.summary}`));
    const { readFile } = await import('node:fs/promises');
    const executionKey = await xray.importJunit(await readFile(results.junitPath, 'utf8'), out);
    const md = summaryMarkdown({ story, analysis, testCases, keys, rows, results, specPath, executionKey, mode });
    await save(out, 'summary.md', md);
    return { md, c: coverage(rows) };
  });

  console.log(`\n${summary.md}\nRun folder: ${path.relative(ROOT, out)}`);
  process.exitCode = results.failed || summary.c.uncovered.length ? 1 : 0;
}

main().catch(e => { console.error(e instanceof Error ? e.message : e); process.exit(1); });
