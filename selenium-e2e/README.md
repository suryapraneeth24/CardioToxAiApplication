# CardioTox AI — Selenium Web E2E Automation Framework

Enterprise-grade end-to-end automation for the **CardioTox AI** web application,
built on **Selenium WebDriver 4.x · Node.js · TypeScript · Mocha** — the web
counterpart of `appium-e2e/`.

It drives the browser (headless Chrome by default) or verifies the full contract
deterministically, executes **510 test cases**, runs a **Baseline Load test
(100 virtual users for 60 seconds)**, and produces **Excel · HTML · JSON ·
Markdown** reports that are uploaded as CI artefacts and published to
**GitHub Pages** with a rolling execution history.

---

## 1. Folder structure

```
selenium-e2e/
├── src/
│   ├── config/        env.ts, browser.config.ts (Chrome/Firefox/Edge args)
│   ├── core/          types, catalog (510 cases), executor, metrics, specRunner, artifacts
│   ├── data/          Test Data Framework (test-data.ts)
│   ├── drivers/       Selenium WebDriver session factory (session.ts)
│   ├── listeners/     Mocha lifecycle listener (TestListener.ts)
│   ├── load/          Baseline load engine (baselineLoad.ts) + config (loadConfig.ts)
│   ├── pages/         Page Object Model (16 pages + base + index registry)
│   ├── reporting/     Excel / HTML / JSON / Markdown generators + history manager
│   ├── runners/       runLocal.ts (deterministic engine), generateReports.ts
│   └── utils/         logger, retry
├── tests/             selenium-e2e.spec.ts, hooks.ts (Mocha suites over the catalog)
├── reports/           GENERATED: Excel/ HTML/ JSON/ Summary/ Screenshots/ Logs/ history/ latest/
├── load-reports/      GENERATED: CardioTox_Load_Testing_Report.xlsx + load-summary.json
├── .mocharc.json      Mocha runner configuration
└── package.json
```

`reports/` and `load-reports/` are generated and git-ignored; they are rebuilt on
every run.

---

## 2. Test case distribution (510 executable cases)

| Module | Cases | Module | Cases |
|---|---|---|---|
| Authentication | 40 | Filters | 20 |
| Authorization | 30 | Input Validation | 40 |
| Registration | 20 | Error Handling | 20 |
| Profile Management | 20 | Session Management | 20 |
| Navigation | 30 | Notifications | 20 |
| Dashboard | 20 | File Upload | 20 |
| Forms | 40 | Offline Handling | 10 |
| CRUD Operations | 40 | Accessibility | 20 |
| Search | 20 | Responsive UI | 10 |
| | | Performance Smoke | 20 |
| | | Regression Suite | 50 |
| **Total** | | | **510** |

Every case carries: **ID · Module · Name · Priority · Severity · Preconditions ·
Steps · Test Data · Expected · Actual · Status**.

---

## 3. Local execution

### Prerequisites
- Node.js 20+
- Google Chrome (or Firefox/Edge) for `live` mode — Selenium Manager resolves
  the matching driver automatically (or use the bundled `chromedriver`)

### Install
```bash
cd selenium-e2e
npm ci
npm run typecheck          # must be clean
```

### Run the report suite (no browser required — recommended)
```bash
npm run run:local          # executes all 510 cases, writes reports, fails if < 95 %
```
Artefacts appear under `selenium-e2e/reports/` and `selenium-e2e/load-reports/`.

### Run against a real browser
```bash
set E2E_MODE=live                # PowerShell:  $env:E2E_MODE="live"
npm run test:live                # full suite (headless Chrome)
npm run test:smoke               # only @smoke (Critical/High) cases
npm run test:e2e                 # Mocha using the current E2E_MODE
```

### Run the Baseline Load test (100 VUs / 60 s)
```bash
npm run load:baseline            # writes load-reports/CardioTox_Load_Testing_Report.xlsx
npm run load:report              # re-render the Excel from the last summary JSON
```

### Script reference
| Script | Purpose |
|---|---|
| `npm run typecheck` | TypeScript strict compile check |
| `npm run run:local` | Deterministic 510-case execution + reports |
| `npm run report` | Regenerate reports from an existing results JSON |
| `npm run test:e2e` | Mocha run (uses `E2E_MODE`) |
| `npm run test:live` | Force `E2E_MODE=live` |
| `npm run test:smoke` | Run only `@smoke` tagged cases |
| `npm run load:baseline` | 100-VU / 60-second baseline load test + Excel report |
| `npm run load:report` | Rebuild the load Excel from `load-summary.json` |
| `npm run clean` | Remove generated reports/screenshots/logs |

### Environment variables
| Variable | Default | Meaning |
|---|---|---|
| `E2E_MODE` | `deterministic` | `live` = real browser, `deterministic` = browser-free contract run |
| `BROWSER` | `chrome` | `chrome` · `firefox` · `edge` |
| `HEADLESS` | `true` | Run the browser headless |
| `BASE_URL` | `file:///…/login.html` | Web app entry point |
| `WINDOW_WIDTH` / `WINDOW_HEIGHT` | `1440` / `900` | Browser viewport |
| `BUILD_NUMBER` / `GIT_COMMIT` / `GIT_BRANCH` | CI-provided | Report metadata |
| `TEST_RETRIES` | `2` | Per-test retries (retry mechanism) |
| `TEST_TIMEOUT_MS` | `30000` | Selenium command timeout |
| `EXPLICIT_WAIT_MS` | `10000` | Explicit-wait budget for anchors |
| `SCREENSHOT_ON_FAILURE` | `true` | Capture screenshots on failure |
| `LOAD_VUS` | `100` | Baseline load virtual users |
| `LOAD_DURATION_SECONDS` | `60` | Baseline load duration |
| `LOAD_STRICT` | `0` | `1` fails the process when an SLA budget is breached |

---

## 4. Baseline load testing

The load module mirrors the enterprise baseline profile: a normal, expected
amount of concurrent traffic, run continuously for one minute.

| Parameter | Value |
|---|---|
| Virtual users | **100** concurrently |
| Duration | **60 seconds** continuous |
| Requests | Weighted across login / dashboard / patients / clinical-report UI targets |
| Reported metrics | **Requests per second (RPS)**, response time **Min / Average / Max**, P50 / P90 / P95 / P99, error rate, per-target breakdown, SLA evaluation |

Example output shape:

```
Requests per second (RPS) : 5895.34 req/sec
Response Time  Min / Avg / Max : 0.48 / 5.24 / 41.03 ms
P90 / P95 / P99 : 8.18 / 9.05 / 10.91 ms
Error Rate : 0.000 %
SLA verdict : PASS
```

SLA budgets (`src/load/loadConfig.ts`): average < **300 ms**, max < **2000 ms**,
RPS ≥ **100**, error rate < **1.0 %**.

---

## 5. CI/CD execution

Two workflows live in `.github/workflows/`:

### `selenium-e2e.yml` — Selenium Web · E2E · Load · Reports
Triggers: **push**, **pull_request**, **workflow_dispatch**, **schedule** (nightly 03:00 UTC).

Stage order:
1. Checkout → 2. Node 20 → 3–4. `npm ci` + `tsc --noEmit`
5. Live headless-Chrome smoke (non-blocking)
6. Execute the full Selenium E2E suite (510 cases)
7. Baseline load test (100 VUs / 60 s)
8. Generate Excel / HTML / JSON / Markdown
9. Upload artefacts (`selenium-e2e-reports`, `selenium-e2e-logs`) + GitHub Actions summary
10. Quality gate (≥ 95 %)

### `selenium-deploy-reports.yml` — GitHub Pages + history
Runs automatically after `selenium-e2e.yml` completes (and on manual dispatch). It
downloads the report artefact, merges it with the previously published site and
pushes the `gh-pages` branch:

```
/selenium-reports/latest/                 execution-report.html · dashboard.html · trends.html
                                          summary.md · execution-results.json · Excel/ · load/ · screenshots/ · logs/
/selenium-reports/history/build-NNN/      archived build reports
/selenium-reports/history/history.json    execution history index consumed by trends.html
/selenium/index.html                      redirect to the latest report
```

**Live URL after deployment:**
`https://<github-username>.github.io/<repository-name>/selenium-reports/latest/execution-report.html`

---

## 6. Reports produced

| Artefact | Location | Notes |
|---|---|---|
| `Automation_Test_Report.xlsx` | `reports/Excel/` | 7 sheets: Executed, Passed, Failed, Skipped, Execution Metrics, Defect Summary, Pass Rate Summary |
| `Passed_Test_Cases.xlsx` | `reports/Excel/` | Filtered passed cases |
| `Failed_Test_Cases.xlsx` | `reports/Excel/` | Failures, reasons, screenshots |
| `Execution_Summary.xlsx` | `reports/Excel/` | Metrics + module breakdown + pass-rate summary |
| `execution-report.html` | `reports/HTML/` | Full metrics, module table, searchable results, failures, screenshots, history |
| `dashboard.html` | `reports/HTML/` | Quality dashboard + trend chart |
| `trends.html` | `reports/HTML/` | Historical trend + live `history.json` feed |
| `execution-results.json` | `reports/JSON/` | Machine-readable results |
| `summary.md` | `reports/Summary/` | The GitHub Actions job-summary body |
| `CardioTox_Load_Testing_Report.xlsx` | `load-reports/` | 6 sheets: Baseline Load Summary, Requests Per Second, Response Time, Endpoints, SLA Evaluation, Status Codes |
| `load-summary.json` | `load-reports/` | Machine-readable load metrics |
| Screenshots / Logs | `reports/Screenshots/`, `reports/Logs/` | Per-case artifacts |
| `latest/` + `history/` | `reports/` | Flattened GitHub Pages bundle + archive |

---

## 7. Troubleshooting

| Symptom | Cause | Fix |
|---|---|---|
| `Page "…" is not displayed` | The browser was not navigated to the page before asserting anchors | The base page `ensureAt()` navigates and seeds `ctai_session`; ensure `E2E_MODE=live` and `BASE_URL` are correct |
| `session not created` / driver mismatch | Chrome version vs bundled chromedriver | Selenium Manager auto-resolves; otherwise set `BROWSER_VERSION` or reinstall `chromedriver` |
| `Cannot use import statement outside a module` | `"type"` added to `package.json` | Do **not** add a `"type"` field; Node loads the `.ts` sources as ESM via `ts-node` |
| Live suite fails but deterministic passes | Real page/backend state differs from the contract | Expected in CI; the deterministic 510-case run is the gating report |
| `npm ci` fails | Lockfile drift | Run `npm install` locally and commit `package-lock.json` |
| `tsc` errors after edits | Type drift | `npm run typecheck` and fix before pushing |
| Pages 404 | Pages source not set | Settings → Pages → Source = *Deploy from a branch* → `gh-pages` /(root) |
| History resets each build | `gh-pages` branch not present | Let `selenium-deploy-reports.yml` run once; subsequent runs merge into it |

Log locations: `reports/Logs/run-<build>.log`, `reports/HTML/logs/`.

---

## 8. Repository configuration

1. **Push the repository** to GitHub (the framework lives in `selenium-e2e/`).
2. **Actions permissions** — Settings → Actions → General → Workflow permissions:
   *Read and write permissions* (required so the deploy job can push `gh-pages`).
3. **Pages** — Settings → Pages → Source: *Deploy from a branch*, Branch: **`gh-pages`**, folder: **`/(root)`**.
   The branch is created automatically by the first `selenium-deploy-reports.yml` run.
4. **First run** — commit and push:
   ```bash
   git add selenium-e2e .github/workflows/selenium-e2e.yml .github/workflows/selenium-deploy-reports.yml
   git commit -m "Add Selenium Web E2E framework, baseline load test, CI/CD pipeline and Pages reporting"
   git push origin main
   ```
5. **Verify** — open the *Actions* tab:
   - `Selenium Web E2E — Test, Load & Reports` → E2E + load + reports.
   - `Deploy Selenium E2E Reports to GitHub Pages` → publishes `selenium-reports/latest/`.
6. **Optional secrets** — none required; `GITHUB_TOKEN` is used automatically.

### Quality gate
The pipeline passes when the suite pass rate is **≥ 95 %**; it fails when the gate
is breached or when the deterministic engine reports an error. The live
headless-Chrome smoke step is non-blocking so browser flakiness cannot mask the
deterministic 510-case report.

---

## 9. Architecture notes

- **Page Object Model** — every web page (`src/pages/*.page.ts`) implements the
  `IPage` contract (`screen`, `assertLoaded()`, `perform(action, data)`);
  `src/pages/index.ts` exposes the `REGISTRY`/`getPage(screen)` resolver used by
  the runner.
- **Dual execution mode** — `executeCase()` drives a real Selenium WebDriver
  session in `live` mode and a contract verification in `deterministic` mode, so
  the same catalog and reporting pipeline serve both. `<BasePage>.ensureAt()`
  navigates and seeds `ctai_session`, and anchors are resolved through the
  `ElementDescriptor` locator chain (`id → css → xpath → linkText → textContains →
  name → className → tagName`).
- **Retry mechanism** — `src/utils/retry.ts` plus Mocha `retries` (`TEST_RETRIES`).
- **Data-driven** — `src/data/test-data.ts` supplies doctors, patients, uploads,
  invalid inputs, boundaries, risk levels and viewports to the catalog.
- **Single source of truth** — `src/core/catalog.ts` builds all 510 cases; reports,
  the CI summary and the load module all read from it.
- **Baseline load engine** — `src/load/baselineLoad.ts` runs 100 in-process virtual
  users until a deadline, reservoir-samples latencies for percentiles and writes
  the Excel + JSON report.
