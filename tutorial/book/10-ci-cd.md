<!-- Generated from tutorial/src/10-ci-cd.md by build-book.ts. Edit the source, not this file. -->

# Part 10 — CI/CD and DevOps for testers

## 10.1 Git for testers

**Concept.** Tests are code: they live in Git, change through pull requests, and are reviewed.

```bash
git checkout -b test/checkout-declined-card      # one branch per change
git add tests/ui/checkout.spec.ts pages/CheckoutPage.ts
git commit -m "Add declined card checkout test"
git push -u origin test/checkout-declined-card   # then open a pull request
git pull --rebase origin main                    # bring your branch up to date
git stash / git stash pop                        # park unfinished work
git log --oneline -10; git diff; git status
```

Never commit `.env`, `.auth/`, `test-results/` or `playwright-report/` (they are in `.gitignore`). Never commit a password or token, even a test one; if you do, rotate it, because it stays in history.

## 10.2 GitHub Actions

**Concept.** A **workflow** is a YAML file in `.github/workflows/`. It runs **jobs** on **triggers** (push, pull request, schedule, manual). Each job runs **steps** on a fresh virtual machine.

**`vortex-practice/ci/playwright.yml`**

```yaml
# Part 10: GitHub Actions sample. To use it, copy this file to .github/workflows/playwright.yml
# at the root of your repository and change working-directory if the project lives elsewhere.
name: Vortex practice tests

on:
  push:
    branches: [main]
  pull_request:
  schedule:
    - cron: '17 2 * * *'        # nightly run against the live site
  workflow_dispatch:
    inputs:
      grep:
        description: 'Only run tests whose title matches (e.g. @smoke)'
        required: false

defaults:
  run:
    working-directory: tutorial/vortex-practice

jobs:
  test:
    runs-on: ubuntu-latest
    timeout-minutes: 30
    strategy:
      fail-fast: false
      matrix:
        shard: [1/2, 2/2]       # split the suite over two machines
    env:
      TEST_ENV: live            # the public site; local needs the site server started first
      CI: 'true'
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 20
          cache: npm
          cache-dependency-path: tutorial/vortex-practice/package-lock.json
      - run: npm ci
      - run: npx playwright install --with-deps chromium firefox webkit
      - name: Run Playwright
        run: npx playwright test --project=chromium --project=api --shard=${{ matrix.shard }} ${{ github.event.inputs.grep && format('--grep "{0}"', github.event.inputs.grep) || '' }}
      - name: Upload report and traces
        if: ${{ !cancelled() }}
        uses: actions/upload-artifact@v4
        with:
          name: playwright-report-${{ strategy.job-index }}
          path: |
            tutorial/vortex-practice/playwright-report/
            tutorial/vortex-practice/test-results/
          retention-days: 14
```
**Line by line.**

- `on:` the triggers: every push to `main`, every pull request, nightly at 02:17 UTC (`cron`), and a manual "Run workflow" button with an optional `grep` input.
- `defaults.run.working-directory`: the practice project lives in a sub-folder of the repository.
- `strategy.matrix.shard: [1/2, 2/2]`: two copies of the job run at the same time, each with half the tests. `fail-fast: false` lets both finish even if one fails, so you see every failure.
- `env: TEST_ENV: live`: CI has no local site, so it tests the public one. To test the local site on CI, check out the site repository too, start it in the background (`npm start &`) and wait for the port (`npx wait-on http://localhost:3000`) before running tests.
- `actions/setup-node` with `cache: npm`: dependencies are cached between runs.
- `npm ci`: installs exactly what `package-lock.json` says (never `npm install` on CI).
- `npx playwright install --with-deps`: browsers plus the Linux libraries they need. Caching browsers is possible, but the Playwright team recommends just installing them.
- `if: ${{ !cancelled() }}` on the upload step: upload the report **even when tests failed**; that is exactly when you need it.
- `upload-artifact`: the HTML report and the `test-results` folder with traces, downloadable from the run page for 14 days.

To use it, copy the file to `.github/workflows/playwright.yml` at the root of your repository. Put real secrets (an API key, a test account password that differs from the demo one) in **Settings → Secrets and variables → Actions** and read them as `${{ secrets.NAME }}` in `env:`.

## 10.3 Docker

Playwright publishes an image with browsers and all system libraries: `mcr.microsoft.com/playwright:v1.56.0-noble` (match the version to your `@playwright/test`).

```bash
docker run --rm -it --ipc=host -v "$PWD":/work -w /work \
  mcr.microsoft.com/playwright:v1.56.0-noble \
  bash -c "npm ci && TEST_ENV=live npx playwright test --project=chromium"
```

`--ipc=host` stops Chromium from running out of shared memory. The same image on your laptop and on CI makes screenshots and timings comparable, which matters for visual tests (Part 9).

A minimal `Dockerfile` for a test image:

```dockerfile
FROM mcr.microsoft.com/playwright:v1.56.0-noble
WORKDIR /work
COPY package*.json ./
RUN npm ci
COPY . .
CMD ["npx", "playwright", "test"]
```

## 10.4 Jenkins (and others)

The same steps in a declarative `Jenkinsfile`:

```groovy
pipeline {
  agent { docker { image 'mcr.microsoft.com/playwright:v1.56.0-noble'; args '--ipc=host' } }
  environment { TEST_ENV = 'live'; CI = 'true'; PLAYWRIGHT_JUNIT_OUTPUT_NAME = 'results/junit.xml' }
  stages {
    stage('Install') { steps { dir('tutorial/vortex-practice') { sh 'npm ci' } } }
    stage('Test')    { steps { dir('tutorial/vortex-practice') { sh 'npx playwright test --reporter=junit,html' } } }
  }
  post {
    always {
      junit 'tutorial/vortex-practice/results/junit.xml'
      archiveArtifacts artifacts: 'tutorial/vortex-practice/playwright-report/**', allowEmptyArchive: true
    }
  }
}
```

`PLAYWRIGHT_JUNIT_OUTPUT_NAME` tells the JUnit reporter where to write (you can also set `outputFile` in the config). GitLab CI, Azure Pipelines and CircleCI follow the same pattern: image, install, run, publish JUnit, keep the report.

## 10.5 Where tests run in a pipeline

```text
pull request ──► lint + typecheck ──► API tests ──► UI smoke (Chromium) ──► merge allowed
merge to main ─► deploy to staging ─► full regression (shards, 3 browsers for @cross-browser) ─► deploy to production
production ────► smoke against production (read-only) + nightly scheduled run
```

Fast checks first, so a broken change fails in minutes. The slow suite runs after merge or nightly. Production gets only read-only tests.

## 10.6 Real QA example: notifications

Teams usually post a summary to chat when a scheduled run fails. In GitHub Actions, add a final step with `if: failure()` that calls a Slack or Teams webhook (stored as a secret) with the run URL. Keep the message short: suite, failed count, link.

## 10.7 Practical task

1. Push the practice project to your own GitHub repository and add the workflow. Make it pass on a pull request.
2. Break one test on a branch; open a pull request; download the report artifact and open the trace.
3. Add `--grep @smoke` for pull requests and the full suite for the nightly run (hint: `github.event_name`).
4. Run the suite in the Playwright Docker image on your machine.
5. Add the `github` reporter on CI so failures appear as annotations on the pull request's changed files.

## 10.8 More explanation: YAML, GitHub Actions concepts and Azure DevOps

**YAML in one minute.** Indentation (spaces, never tabs) creates nesting. `key: value` is a map entry; `- item` is a list item. Strings usually need no quotes, but quote anything with `:` `#` `*` or a leading `{`. `|` starts a multi-line block. A wrong indent is the most common CI error, so use an editor with YAML support.

```yaml
job:
  steps:            # a list of maps
    - name: Install
      run: npm ci
    - name: Several commands
      run: |
        npx playwright install --with-deps chromium
        npx playwright test
```

**GitHub Actions vocabulary**

| Term | Meaning |
|---|---|
| workflow | one YAML file in `.github/workflows/` |
| trigger (`on:`) | what starts it: `push`, `pull_request`, `schedule`, `workflow_dispatch` (manual) |
| runner (`runs-on`) | the machine: `ubuntu-latest`, `windows-latest`, or your own |
| job | a set of steps on one runner; jobs run in parallel unless `needs:` orders them |
| step | `uses:` an existing action (`actions/checkout@v4`) or `run:` a shell command |
| expressions `${{ }}` | read contexts: `github.event_name`, `secrets.NAME`, `matrix.shard`, `env.X` |
| secrets | encrypted values, masked in logs: `${{ secrets.JIRA_TOKEN }}` |
| artifacts | files kept after the run (reports, traces) |
| cache | reused files between runs (`node_modules` downloads via `setup-node`'s `cache`) |
| matrix | one job definition, many variations (shards, browsers, OS) |
| `if:` | conditions: `if: failure()`, `if: ${{ !cancelled() }}`, `if: github.event_name == 'schedule'` |

**The same pipeline in Azure DevOps** (`azure-pipelines.yml`):

```yaml
trigger: [main]
pr: [main]
schedules:
  - cron: '17 2 * * *'
    displayName: Nightly
    branches: { include: [main] }
pool: { vmImage: ubuntu-latest }
variables: { TEST_ENV: live, CI: 'true' }
steps:
  - task: NodeTool@0
    inputs: { versionSpec: '20.x' }
  - script: npm ci && npx playwright install --with-deps chromium
    workingDirectory: tutorial/vortex-practice
  - script: npx playwright test --reporter=junit,html
    workingDirectory: tutorial/vortex-practice
    env: { PLAYWRIGHT_JUNIT_OUTPUT_NAME: results/junit.xml }
  - task: PublishTestResults@2
    condition: succeededOrFailed()
    inputs: { testResultsFormat: JUnit, testResultsFiles: tutorial/vortex-practice/results/junit.xml }
  - publish: tutorial/vortex-practice/playwright-report
    artifact: playwright-report
    condition: succeededOrFailed()
```

`PublishTestResults` shows every test in the pipeline's **Tests** tab with history and flaky detection. Secrets live in a variable group or pipeline variables marked secret.

**Environments and approvals.** Both GitHub (Environments) and Azure DevOps (Environments, approvals and checks) can require a passing test job, or a person's approval, before a deployment job runs. That is how "no release without a green regression" becomes a rule instead of a habit.

## Interview questions

<details><summary>How do you run Playwright tests in CI?</summary>

Check out the code, set up Node with dependency caching, `npm ci`, `npx playwright install --with-deps` (or use the Playwright Docker image), run `npx playwright test` with `CI=true` (retries, `forbidOnly`), and always upload the HTML report and traces as artifacts. For speed, shard across parallel jobs and merge the blob reports.
</details>

<details><summary>Why use <code>npm ci</code> instead of <code>npm install</code> on CI?</summary>

`npm ci` installs exactly the versions in `package-lock.json`, fails if the lock file and `package.json` disagree, and starts from a clean `node_modules`. Runs are reproducible. `npm install` may update the lock file and pull newer versions.
</details>

<details><summary>Why use the official Playwright Docker image?</summary>

It contains the matching browsers and every system library they need, so there is no "works on my machine" difference. Screenshots and fonts are identical everywhere, which visual tests need. Pin the image tag to the same version as `@playwright/test`.
</details>

<details><summary>How do you keep secrets out of test code?</summary>

Read them from environment variables, keep a local `.env` that Git ignores, and store CI values in the CI system's secret store (GitHub Actions secrets, Jenkins credentials). Masking in logs is automatic for registered secrets. Use dedicated test accounts with minimal rights, and rotate anything that leaks.
</details>

<details><summary>What is sharding, and how do you get one report from several shards?</summary>

Splitting the test list across machines with `--shard=i/n`. Each shard writes a `blob` report; a final job downloads them all and runs `npx playwright merge-reports --reporter html ./all-blob-reports`.
</details>

<details><summary>Which tests run on a pull request and which nightly?</summary>

On a pull request: lint, type-check, API tests and a UI smoke suite: minutes, not an hour. After merge or nightly: the full regression across browsers, visual and accessibility suites, long end-to-end flows. Against production: only read-only smoke checks.
</details>

<details><summary>A nightly run fails. What do you do first?</summary>

Look at the report: is it one test or many? Many failing at once usually means the environment (site down, expired account, data reset). One test: open its trace, check whether the application changed (a real bug or an intended change) or the test is flaky. Then file a bug, fix the test, or quarantine it with a ticket, and tell the team in the channel.
</details>

## Assessment

- [ ] I can create a branch, commit, push and open a pull request.
- [ ] I can explain every line of the workflow file.
- [ ] My workflow uploads the report even when tests fail.
- [ ] I ran the tests in the Playwright Docker image.
- [ ] I can describe a pipeline with fast checks on pull requests and the full suite nightly.
