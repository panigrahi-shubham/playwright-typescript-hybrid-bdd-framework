import 'dotenv/config';

/** Part 6: one place that knows which site we test and with which credentials. */
export type EnvName = 'local' | 'live';

const ENVIRONMENTS: Record<EnvName, { baseURL: string; testControls: boolean }> = {
  local: { baseURL: 'http://localhost:3000', testControls: true },
  live: { baseURL: 'https://vortex-qa.onrender.com', testControls: false }
};

const name = (process.env.TEST_ENV ?? 'local') as EnvName;
if (!(name in ENVIRONMENTS)) throw new Error(`Unknown TEST_ENV "${name}". Use one of: ${Object.keys(ENVIRONMENTS).join(', ')}`);

export const env = {
  name,
  baseURL: process.env.BASE_URL ?? ENVIRONMENTS[name].baseURL,
  /** /api/test/* and /api/reset only exist on a local (non-production) server. */
  testControls: ENVIRONMENTS[name].testControls,
  password: process.env.VORTEX_PASSWORD ?? 'secret123'
} as const;
