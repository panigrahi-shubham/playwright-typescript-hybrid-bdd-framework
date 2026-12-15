// Part 17: the data that flows between the pipeline's agents. Every hand-off is validated with Zod.
import { z } from 'zod';

/** A Jira story, reduced to what the pipeline needs (step 1 input). */
export const StorySchema = z.object({
  key: z.string().regex(/^[A-Z][A-Z0-9]+-\d+$/),
  summary: z.string().min(3),
  description: z.string(),
  labels: z.array(z.string()).default([])
});
export type Story = z.infer<typeof StorySchema>;

/** Step 1 output: the story understood as testable acceptance criteria. */
export const AnalysisSchema = z.object({
  storyKey: z.string(),
  feature: z.string(),
  acceptanceCriteria: z.array(z.object({
    id: z.string().regex(/^AC\d+$/),
    text: z.string().min(5),
    testable: z.boolean()
  })).min(1),
  risks: z.array(z.string()),
  questions: z.array(z.string()),
  testData: z.array(z.string())
});
export type Analysis = z.infer<typeof AnalysisSchema>;

/** Step 2 output: manual test cases in a shape Xray can import. */
export const TestCaseSchema = z.object({
  id: z.string().regex(/^TC-\d+$/),
  title: z.string().min(5).max(255),
  covers: z.array(z.string().regex(/^AC\d+$/)).min(1),
  type: z.enum(['positive', 'negative', 'boundary', 'api']),
  priority: z.enum(['P1', 'P2', 'P3']),
  preconditions: z.string(),
  steps: z.array(z.object({ action: z.string(), data: z.string().default(''), expected: z.string() })).min(1),
  automate: z.boolean()
});
export const TestCasesSchema = z.object({ testCases: z.array(TestCaseSchema).min(1) });
export type TestCase = z.infer<typeof TestCaseSchema>;

/** Step 3 output: which Xray/Jira key each test case got. */
export type XrayKeys = Record<string, string>;   // TC-1 → VQA-123

/** Step 5 output: a generated Playwright spec. */
export const AutomationSchema = z.object({
  fileName: z.string().regex(/^[\w-]+\.spec\.ts$/),
  code: z.string().min(50),
  notes: z.array(z.string()).default([])
});
export type Automation = z.infer<typeof AutomationSchema>;

/** Step 6 output: result per automated test case. */
export interface ExecutionResult {
  passed: number; failed: number; skipped: number; durationMs: number;
  byTestCase: Record<string, { title: string; status: 'passed' | 'failed' | 'skipped'; error?: string }>;
  junitPath: string;
}

/** One row of the requirements traceability matrix (step 4, updated after step 6). */
export interface RtmRow {
  storyKey: string; acId: string; acText: string;
  testCaseId: string; testTitle: string; xrayKey: string;
  automated: boolean; result: 'passed' | 'failed' | 'skipped' | 'not run' | 'manual';
}
