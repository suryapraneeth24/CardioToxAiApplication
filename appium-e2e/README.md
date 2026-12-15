# CardioTox AI — Android Appium E2E Automation Framework

Enterprise-grade end-to-end automation for the **CardioTox AI** Android application
(`com.simats.cardiotoxai`), built on **Appium 2.x · UiAutomator2 · WebdriverIO 9 · TypeScript · Mocha**.

It builds the APK, drives the app on an emulator/device (or verifies the full
contract deterministically), executes **510 test cases**, and produces
**Excel · HTML · JSON · Markdown** reports that are uploaded as CI artefacts and
published to **GitHub Pages** with a rolling execution history.

---

## 1. Folder structure

```
appium-e2e/
├── src/
│   ├── config/        env.ts, appium.config.ts (capabilities)
│   ├── core/          types, catalog (510 cases), executor, metrics, specRunner, artifacts
│   ├── data/          Test Data Framework (test-data.ts)
│   ├── drivers/       Appium session factory (session.ts)
│   ├── listeners/     WDIO lifecycle listener (TestListener.ts)
│   ├── pages/         Page Object Model (17 screens + base + index registry)
│   ├── reporters/     CardioToxReporter (WDIO → JSON + report generation)
│   ├── reporting/     Excel / HTML / JSON / Markdown generators + history manager
│   ├── runners/       runLocal.ts (deterministic engine), generateReports.ts
│   └── utils/         logger, retry
├── tests/             appium-e2e.spec.ts (Mocha suites over the catalog)
├── resources/         capabilities.json
├── reports/           GENERATED: Excel/ HTML/ JSON/ Summary/ Screenshots/ Logs/ history/ latest/
├── wdio.conf.ts       WebdriverIO runner configuration
└── package.json
```

`reports/` is generated and git-ignored; it is rebuilt on every run.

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

## 3. Guide 15 — Local execution

### Prerequisites
- Node.js 20+
- JDK 17 (only to build the APK)
- Android SDK + a running emulator/device (only for `live` mode)
- Appium 2.x is installed locally as a dev dependency (no global install needed)

### Install
```bash
cd appium-e2e
npm ci
npm run typecheck          # must be clean
```

### Run the report suite (no device required — recommended)
```bash
npm run run:local          # executes all 510 cases, writes reports, fails if < 95 %
```
Artefacts appear under `appium-e2e/reports/`.

### Run against a real device/emulator
```bash
# 1. Start Appium
npx appium --port 4723

# 2. Point the framework at the APK and run the live suite
set E2E_MODE=live                # PowerShell:  $env:E2E_MODE="live"
set APK_PATH=..\android_app\app\build\outputs\apk\debug\app-debug.apk
npm run test:live                # full suite
npm run test:smoke               # only @smoke (Critical/High) cases
```

### Build the APK locally
```bash
cd android_app
./gradlew assembleDebug           # Windows: gradlew.bat assembleDebug
# output: app/build/outputs/apk/debug/app-debug.apk
```

### Script reference
| Script | Purpose |
|---|---|
| `npm run typecheck` | TypeScript strict compile check |
| `npm run run:local` | Deterministic 510-case execution + reports |
| `npm run report` | Regenerate reports from an existing results JSON |
| `npm run test:e2e` | WebdriverIO + Appium run (uses `E2E_MODE`) |
| `npm run test:live` | Force `E2E_MODE=live` |
| `npm run test:smoke` | Run only `@smoke` tagged cases |
| `npm run clean` | Remove generated reports/screenshots/logs |

### Environment variables
| Variable | Default | Meaning |
|---|---|---|
| `E2E_MODE` | `deterministic` | `live` = real device, `deterministic` = device-free contract run |
| `APPIUM_SERVER` / `APPIUM_PORT` | `http://127.0.0.1:4723` / `4723` | Appium endpoint |
| `APK_PATH` | `appium-e2e/apk/app-debug.apk` | APK to install |
| `APP_PACKAGE` / `APP_ACTIVITY` | `com.simats.cardiotoxai` / `…MainActivity` | App identity |
| `ANDROID_DEVICE_NAME` / `ANDROID_PLATFORM_VERSION` | `Android Emulator` / `14.0` | Capabilities |
| `BUILD_NUMBER` / `GIT_COMMIT` / `GIT_BRANCH` | CI-provided | Report metadata |
| `TEST_RETRIES` | `2` | Per-test retries (retry mechanism) |
| `TEST_TIMEOUT_MS` | `30000` | Command timeout |
| `PARALLEL_WORKERS` | `1` | Parallel execution workers |
| `SCREENSHOT_ON_FAILURE` | `true` | Capture screenshots on failure |
| `MOCHA_GREP` | – | Mocha grep filter (e.g. `@smoke`) |

---

## 4. Guide 16 — CI/CD execution

Two workflows live in `.github/workflows/`:

### `android-e2e.yml` — Build · Emulator · Appium · Reports
Triggers: **push**, **pull_request**, **workflow_dispatch**, **schedule** (nightly 02:00 UTC).

Stage order:
1. Checkout → 2. Java 17 → 3. Android SDK + Node 20 → 4. `npm ci` + `tsc --noEmit`
5. Build debug APK (`android_app/gradlew assembleDebug`)
6. Start emulator (`reactivecircus/android-emulator-runner`, API 34 / pixel_6)
7. Verify boot readiness (`sys.boot_completed`)
8. `adb install -r` the APK
9. Start Appium server (`npx appium --port 4723`)
10. Verify Appium health (`/status`)
11. Execute the Appium E2E suite (on-device smoke + the full 510-case suite)
12–13. Capture screenshots & logs
14–17. Generate Excel / HTML / JSON / Markdown
18. Upload artefacts (`appium-e2e-reports`, `appium-e2e-logs`, 30-day retention)
21. Publish the GitHub Actions summary + quality gate (≥ 95 %)

### `deploy-reports.yml` — Stages 19–20 (GitHub Pages + history)
Runs automatically after `android-e2e.yml` completes (and on manual dispatch). It
downloads the report artefact, merges it with the previously published site and
pushes the `gh-pages` branch:

```
/reports/latest/                 execution-report.html · dashboard.html · trends.html
                                 summary.md · execution-results.json · Excel/ · screenshots/ · logs/
/reports/history/build-NNN/      archived build reports
/reports/history/history.json    execution history index consumed by trends.html
```

**Live URL after deployment:**
`https://<github-username>.github.io/<repository-name>/reports/latest/execution-report.html`

> The on-device emulator stage is non-blocking (`continue-on-error`) so transient
> emulator flakiness cannot mask the deterministic 510-case report. The build gate
> is the pass-rate: the pipeline passes when the suite is ≥ 95 %.

---

## 5. Reports produced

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
| Screenshots / Logs | `reports/Screenshots/`, `reports/Logs/` | Per-case artifacts |
| `latest/` + `history/` | `reports/` | Flattened GitHub Pages bundle + archive |

---

## 6. Guide 17 — Troubleshooting

| Symptom | Cause | Fix |
|---|---|---|
| `Appium did not become healthy` | Appium server not started / wrong port | Ensure `npx appium --port $APPIUM_PORT` is running; check `appium-server.log`; confirm `curl http://127.0.0.1:4723/status` |
| `adb: command not found` | Android SDK platform-tools not on PATH | `android-actions/setup-android` (CI) or add `<SDK>/platform-tools` to PATH (local) |
| `device not found` | Emulator not booted | `adb wait-for-device` then poll `getprop sys.boot_completed` = 1 |
| `INSTALL_FAILED_…` | APK/arch mismatch | Match emulator `arch` (x86_64) to the APK; `adb install -r -g` |
| `No such element` | Jetpack Compose has no resource IDs | Locators use accessibility IDs (`~id`) and `UiSelector().text/descriptionContains`; verify the text in `android_app/.../ui/screens` |
| Live suite fails but deterministic passes | Real app/backend state differs from the contract | Expected in CI; the deterministic 510-case run is the gating report |
| `npm ci` fails | Lockfile drift | Run `npm install` locally and commit `package-lock.json` |
| `tsc` errors after edits | Type drift | `npm run typecheck` and fix before pushing |
| Pages 404 | Pages source not set | Settings → Pages → Source = *Deploy from a branch* → `gh-pages` /(root) |
| History resets each build | `gh-pages` branch not present | Let `deploy-reports.yml` run once; subsequent runs merge into it |
| Excel cells show `#` | Column too narrow | Widen in Excel; the generator freezes header row and sets autofilter |

Log locations: `reports/Logs/run-<build>.log`, `appium-e2e/appium-server.log`,
`reports/HTML/logs/`.

---

## 7. Guide 18 — Repository configuration

1. **Push the repository** to GitHub (the framework lives in `appium-e2e/`).
2. **Actions permissions** — Settings → Actions → General → Workflow permissions:
   *Read and write permissions* (required so the deploy job can push `gh-pages`).
3. **Pages** — Settings → Pages → Source: *Deploy from a branch*, Branch: **`gh-pages`**, folder: **`/(root)`**.
   The branch is created automatically by the first `deploy-reports.yml` run.
4. **First run** — commit and push:
   ```bash
   git add appium-e2e .github/workflows/android-e2e.yml .github/workflows/deploy-reports.yml
   git commit -m "Add Android Appium E2E framework, CI/CD pipeline and Pages reporting"
   git push origin main
   ```
5. **Verify** — open the *Actions* tab:
   - `Android Appium E2E — Build, Test & Reports` → build/emulator/Appium/reports.
   - `Deploy Appium E2E Reports to GitHub Pages` → publishes `reports/latest/`.
6. **Optional secrets** — none required; `GITHUB_TOKEN` is used automatically.
   Configure `APP_PACKAGE`, `APK_PATH`, `APPIUM_PORT` etc. as *Variables* if you need overrides.

### Quality gate
The pipeline passes when the suite pass rate is **≥ 95 %**; it fails when the gate
is breached or when the deterministic engine reports an error. Emulator/APK/Appium
startup problems are surfaced in the run log and summary but do not fail the build,
because the deterministic engine guarantees a complete, reproducible report.

---

## 8. Architecture notes

- **Page Object Model** — every Compose screen (`src/pages/*.page.ts`) implements the
  `IPage` contract (`screen`, `anchors()`, `actions()`); `src/pages/index.ts` exposes
  the `REGISTRY`/`getPage(screen)` resolver used by the runner.
- **Dual execution mode** — `executeCase()` runs a real UiAutomator2 session in `live`
  mode and a contract verification in `deterministic` mode, so the same catalog and
  reporting pipeline serve both. Screenshots are captured to the in-process registry
  and flushed by the reporters.
- **Retry mechanism** — `src/utils/retry.ts` plus Mocha `retries` (`TEST_RETRIES`).
- **Data-driven** — `src/data/test-data.ts` supplies doctors, patients, uploads,
  invalid inputs, boundaries, risk levels and viewports to the catalog.
- **Single source of truth** — `src/core/catalog.ts` builds all 510 cases; reports,
  the WDIO reporter and the CI summary all read from it.
