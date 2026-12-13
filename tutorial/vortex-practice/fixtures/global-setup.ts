import { request, type FullConfig } from '@playwright/test';
import { mkdir, writeFile } from 'node:fs/promises';
import { env } from '../config/environment';

/**
 * Part 6/Part 5: runs once before all tests. Signs in standard_user through the API and saves
 * a storage state file so UI tests can start signed in without typing the password every time.
 */
export default async function globalSetup(config: FullConfig): Promise<void> {
  const baseURL = config.projects[0].use.baseURL ?? env.baseURL;
  const ctx = await request.newContext({ baseURL });
  const res = await ctx.post('/api/login', { data: { username: 'standard_user', password: env.password } });
  if (!res.ok()) throw new Error(`Global setup could not sign in at ${baseURL}: ${res.status()} ${await res.text()}`);
  const { token, user } = await res.json();
  const origin = new URL(baseURL).origin;
  await mkdir('.auth', { recursive: true });
  await writeFile('.auth/standard-user.json', JSON.stringify({
    cookies: [],
    origins: [{ origin, localStorage: [
      { name: 'shoplab.token', value: token },
      { name: 'shoplab.user', value: JSON.stringify(user) },
      { name: 'shoplab.cookies', value: 'accepted' }
    ] }]
  }, null, 2));
  await ctx.dispose();
}
