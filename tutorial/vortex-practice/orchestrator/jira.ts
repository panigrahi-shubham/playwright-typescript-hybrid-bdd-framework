// Part 17, step 1 input: read a story from Jira Cloud, or from a local file when practising offline.
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { StorySchema, type Story } from './types';

export interface StorySource { getStory(key: string): Promise<Story> }

/** Offline: orchestrator/stories/<KEY>.json, same shape the Jira client returns. */
export class LocalStories implements StorySource {
  async getStory(key: string): Promise<Story> {
    const file = path.join(__dirname, 'stories', `${key}.json`);
    return StorySchema.parse(JSON.parse(await readFile(file, 'utf8')));
  }
}

/**
 * Jira Cloud REST API v2 (plain-text description). Needs JIRA_BASE_URL (https://your-site.atlassian.net),
 * JIRA_EMAIL and JIRA_API_TOKEN (create one at id.atlassian.com → Security → API tokens).
 */
export class JiraCloud implements StorySource {
  constructor(
    private readonly baseUrl = required('JIRA_BASE_URL'),
    private readonly email = required('JIRA_EMAIL'),
    private readonly token = required('JIRA_API_TOKEN')
  ) {}

  private headers() {
    return {
      authorization: `Basic ${Buffer.from(`${this.email}:${this.token}`).toString('base64')}`,
      accept: 'application/json', 'content-type': 'application/json'
    };
  }

  async getStory(key: string): Promise<Story> {
    const res = await fetch(`${this.baseUrl}/rest/api/2/issue/${encodeURIComponent(key)}?fields=summary,description,labels`, { headers: this.headers() });
    if (!res.ok) throw new Error(`Jira ${key}: HTTP ${res.status} ${await res.text()}`);
    const issue = await res.json() as { key: string; fields: { summary: string; description: string | null; labels: string[] } };
    return StorySchema.parse({ key: issue.key, summary: issue.fields.summary, description: issue.fields.description ?? '', labels: issue.fields.labels });
  }

  /** Links a test issue to the story ("tests" / "is tested by"). The link type name can differ per Jira site. */
  async linkTestToStory(testKey: string, storyKey: string, linkType = process.env.JIRA_TEST_LINK_TYPE ?? 'Test'): Promise<void> {
    const res = await fetch(`${this.baseUrl}/rest/api/2/issueLink`, {
      method: 'POST', headers: this.headers(),
      body: JSON.stringify({ type: { name: linkType }, inwardIssue: { key: testKey }, outwardIssue: { key: storyKey } })
    });
    if (!res.ok) throw new Error(`Link ${testKey} → ${storyKey}: HTTP ${res.status} ${await res.text()}`);
  }
}

export function required(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Set ${name} (see .env.example), or run the pipeline without --live`);
  return value;
}
