---
name: xray-test-format
description: The JSON shape for creating Xray Cloud manual tests in bulk, and how Playwright results are linked back to Xray tests and stories. Use when preparing, reviewing or debugging an Xray import.
---
# Xray formats

**Manual tests (bulk import, `POST /api/v2/import/test/bulk`)** — an array, one object per test:

```json
{
  "testtype": "Manual",
  "fields": {
    "project": { "key": "VQA" },
    "summary": "A search with no matches shows the empty-results message",
    "description": "Covers AC2 of VQA-101. Priority P2, negative.",
    "labels": ["ai-generated", "VQA-101", "automate"]
  },
  "steps": [
    { "action": "Search for a keyword that matches nothing", "data": "zzzzqqq", "result": "An empty-results message is shown" }
  ]
}
```

The import is asynchronous: the response has a `jobId`; poll `GET /api/v2/import/test/bulk/{jobId}/status` until `status` is `successful`, then read the created keys. `orchestrator/xray.ts` does this.

**Results (`POST /api/v2/import/execution/junit?projectKey=VQA`)** — the JUnit XML from `orchestrator/playwright.pipeline.config.ts`. Each test case carries properties from its annotations:

```xml
<testcase name="[TC-2] a search with no matches shows the empty-results message" …>
  <properties>
    <property name="test_key" value="VQA-123"/>
    <property name="requirements" value="VQA-101"/>
  </properties>
</testcase>
```

`test_key` reports the result on the existing Test; `requirements` links it to the story. The response contains the new Test Execution key.

**Authentication**: `POST /api/v2/authenticate` with `{ "client_id", "client_secret" }` returns a token (as a JSON string) for `Authorization: Bearer <token>`. Keys come from Xray → Settings → API Keys. Keep them in `.env` or CI secrets.
