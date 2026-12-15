import * as path from 'path';
import * as fs from 'fs';
import { ExecutionReport, HistoryEntry, ModuleSummary, TestResult } from '../core/types';
import { ReportPaths } from './paths';
import { logger } from '../utils/logger';

const BRAND = 'CardioTox AI';
const ACCENT = '#0048F8';
const PASS = '#1B7F4B';
const FAIL = '#B3261E';
const SKIP = '#8A6D1B';
const BLOCKED = '#5F6368';

function esc(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function statusColor(status: string): string {
  switch (status) {
    case 'PASS':
      return PASS;
    case 'FAIL':
      return FAIL;
    case 'SKIP':
      return SKIP;
    default:
      return BLOCKED;
  }
}

function fmtDuration(ms: number): string {
  if (ms < 1000) return `${ms} ms`;
  if (ms < 60000) return `${(ms / 1000).toFixed(2)} s`;
  const min = Math.floor(ms / 60000);
  const sec = ((ms % 60000) / 1000).toFixed(0);
  return `${min}m ${sec}s`;
}

function baseCss(): string {
  return `
:root{--navy:#0F2557;--accent:${ACCENT};--pass:${PASS};--fail:${FAIL};--skip:${SKIP};--blocked:${BLOCKED};--bg:#F5F3FF;--card:#FFFFFF;--line:#E4E8F0;--text:#1F2937;--muted:#6B7280;}
*{box-sizing:border-box;}
body{margin:0;font-family:'Segoe UI',Roboto,Helvetica,Arial,sans-serif;background:var(--bg);color:var(--text);}
header.top{background:linear-gradient(120deg,#0F2557 0%,#0048F8 100%);color:#fff;padding:26px 32px;}
header.top h1{margin:0;font-size:22px;letter-spacing:.3px;}
header.top p{margin:6px 0 0;opacity:.85;font-size:13px;}
.wrap{max-width:1400px;margin:0 auto;padding:24px 32px 60px;}
.cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:14px;margin:22px 0;}
.card{background:var(--card);border:1px solid var(--line);border-radius:12px;padding:16px 18px;box-shadow:0 1px 2px rgba(15,37,87,.05);}
.card .label{font-size:12px;text-transform:uppercase;letter-spacing:.6px;color:var(--muted);}
.card .value{font-size:26px;font-weight:700;margin-top:6px;}
.card.pass .value{color:var(--pass);} .card.fail .value{color:var(--fail);} .card.skip .value{color:var(--skip);} .card.blocked .value{color:var(--blocked);} .card.rate .value{color:var(--accent);}
section{background:var(--card);border:1px solid var(--line);border-radius:12px;padding:18px 20px;margin-bottom:20px;}
section h2{margin:0 0 14px;font-size:16px;color:var(--navy);}
table{width:100%;border-collapse:collapse;font-size:13px;}
th{background:var(--navy);color:#fff;text-align:left;padding:10px 10px;font-weight:600;position:sticky;top:0;}
td{padding:9px 10px;border-bottom:1px solid var(--line);vertical-align:top;}
tr:nth-child(even) td{background:#FAFBFE;}
.pill{display:inline-block;padding:2px 9px;border-radius:999px;color:#fff;font-size:11px;font-weight:700;letter-spacing:.4px;}
.meta-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:10px 26px;font-size:13px;}
.meta-grid div{display:flex;justify-content:space-between;border-bottom:1px dashed var(--line);padding:6px 0;}
.meta-grid span:first-child{color:var(--muted);}
.controls{display:flex;gap:10px;flex-wrap:wrap;margin-bottom:14px;align-items:center;}
.controls input,.controls select{padding:8px 10px;border:1px solid var(--line);border-radius:8px;font-size:13px;background:#fff;}
.controls button{padding:7px 13px;border:1px solid var(--line);background:#fff;border-radius:8px;cursor:pointer;font-size:12px;font-weight:600;}
.controls button.active{background:var(--accent);color:#fff;border-color:var(--accent);}
.bar{height:10px;border-radius:6px;background:#EDF0F6;overflow:hidden;}
.bar>i{display:block;height:100%;background:var(--pass);}
.bar>i.warn{background:#E0A800;} .bar>i.bad{background:var(--fail);}
a{color:var(--accent);text-decoration:none;} a:hover{text-decoration:underline;}
.small{font-size:12px;color:var(--muted);}
.grid2{display:grid;grid-template-columns:repeat(auto-fit,minmax(420px,1fr));gap:20px;}
.legend{display:flex;gap:18px;font-size:12px;color:var(--muted);margin-top:8px;flex-wrap:wrap;}
.legend i{display:inline-block;width:11px;height:11px;border-radius:3px;margin-right:6px;vertical-align:middle;}
.chart{display:flex;align-items:flex-end;gap:12px;height:220px;padding:10px 4px 0;border-bottom:2px solid var(--line);overflow-x:auto;}
.chart .col{display:flex;flex-direction:column;justify-content:flex-end;align-items:center;min-width:64px;}
.chart .stack{width:34px;display:flex;flex-direction:column;justify-content:flex-end;border-radius:6px 6px 0 0;overflow:hidden;}
.chart .seg{width:100%;}
.chart .cap{font-size:11px;color:var(--muted);margin-top:6px;text-align:center;white-space:nowrap;}
.empty{padding:26px;text-align:center;color:var(--muted);font-size:13px;}
footer{text-align:center;color:var(--muted);font-size:12px;padding:22px;}
`;
}

function headerBlock(title: string, subtitle: string): string {
  return `<header class="top"><h1>${esc(BRAND)} — ${esc(title)}</h1><p>${esc(subtitle)}</p></header>`;
}

function metricCards(report: ExecutionReport): string {
  const m = report.metrics;
  return `<div class="cards">
  <div class="card"><div class="label">Total Test Cases</div><div class="value">${m.totalTests}</div></div>
  <div class="card"><div class="label">Executed</div><div class="value">${m.executed}</div></div>
  <div class="card pass"><div class="label">Passed</div><div class="value">${m.passed}</div></div>
  <div class="card fail"><div class="label">Failed</div><div class="value">${m.failed}</div></div>
  <div class="card skip"><div class="label">Skipped</div><div class="value">${m.skipped}</div></div>
  <div class="card blocked"><div class="label">Blocked</div><div class="value">${m.blocked}</div></div>
  <div class="card rate"><div class="label">Pass Percentage</div><div class="value">${m.passRate.toFixed(2)}%</div></div>
  <div class="card"><div class="label">Execution Duration</div><div class="value">${fmtDuration(m.durationMs)}</div></div>
</div>`;
}

function metaBlock(report: ExecutionReport): string {
  const md = report.metadata;
  const rows: Array<[string, string]> = [
    ['Build Number', md.buildNumber],
    ['Execution Date', new Date(md.executionDate).toLocaleString()],
    ['Git Commit', md.gitCommit],
    ['Branch', md.branch],
    ['Browser', md.browser],
    ['Browser Version', md.browserVersion],
    ['Platform', md.platform],
    ['Selenium Version', md.seleniumVersion],
    ['Web URL', md.baseUrl],
    ['Execution Mode', md.mode],
    ['Environment', md.environment],
  ];
  return `<section><h2>Run Information</h2><div class="meta-grid">${rows
    .map(([k, v]) => `<div><span>${esc(k)}</span><span><b>${esc(v)}</b></span></div>`)
    .join('')}</div></section>`;
}

function moduleTable(modules: ModuleSummary[]): string {
  return `<section><h2>Module Summary</h2>
  <table><thead><tr><th>Module</th><th>Total</th><th>Passed</th><th>Failed</th><th>Skipped</th><th>Blocked</th><th>Pass Rate</th><th style="width:170px">Distribution</th></tr></thead>
  <tbody>${modules
    .map((m) => {
      const cls = m.passRate >= 95 ? '' : m.passRate >= 80 ? 'warn' : 'bad';
      return `<tr><td><b>${esc(m.module)}</b></td><td>${m.total}</td><td style="color:${PASS};font-weight:600">${m.passed}</td><td style="color:${FAIL}">${m.failed}</td><td>${m.skipped}</td><td>${m.blocked}</td><td><b>${m.passRate.toFixed(2)}%</b></td><td><div class="bar"><i class="${cls}" style="width:${Math.min(100, m.passRate).toFixed(1)}%"></i></div></td></tr>`;
    })
    .join('')}</tbody></table></section>`;
}

function resultsTable(report: ExecutionReport): string {
  const rows = report.results
    .map(
      (r) => `<tr data-status="${esc(r.status)}" data-module="${esc(r.module)}" data-search="${esc(
        `${r.id} ${r.title} ${r.module} ${r.expected}`.toLowerCase(),
      )}">
      <td>${esc(r.id)}</td>
      <td>${esc(r.module)}</td>
      <td>${esc(r.title)}</td>
      <td>${esc(r.priority)}</td>
      <td><span class="pill" style="background:${statusColor(r.status)}">${esc(r.status)}</span></td>
      <td>${r.durationMs} ms</td>
      <td>${esc(r.expected)}</td>
      <td>${esc(r.actual)}</td>
      <td>${r.error ? `<span style="color:${FAIL}">${esc(r.error)}</span>` : '—'}</td>
    </tr>`,
    )
    .join('');

  return `<section><h2>Executed Test Cases (${report.results.length})</h2>
  <div class="controls">
    <input id="q" type="search" placeholder="Search by Test ID, name or module…" style="min-width:300px"/>
    <select id="moduleFilter"><option value="">All Modules</option>${[...new Set(report.results.map((r) => r.module))]
      .map((mod) => `<option value="${esc(mod)}">${esc(mod)}</option>`)
      .join('')}</select>
    <button class="active" data-status="">All</button>
    <button data-status="PASS">Passed</button>
    <button data-status="FAIL">Failed</button>
    <button data-status="SKIP">Skipped</button>
    <button data-status="BLOCKED">Blocked</button>
    <span class="small" id="count"></span>
  </div>
  <div style="max-height:640px;overflow:auto;">
  <table><thead><tr><th>Test ID</th><th>Module</th><th>Test Name</th><th>Priority</th><th>Status</th><th>Time</th><th>Expected</th><th>Actual</th><th>Failure Reason</th></tr></thead>
  <tbody id="rows">${rows}</tbody></table></div>
  <script>
  (function(){
    var q=document.getElementById('q'),mod=document.getElementById('moduleFilter');
    var rows=[].slice.call(document.querySelectorAll('#rows tr'));
    var btns=[].slice.call(document.querySelectorAll('.controls button[data-status]'));
    var count=document.getElementById('count');
    var status='';
    function apply(){
      var text=(q.value||'').toLowerCase(), m=mod.value, shown=0;
      rows.forEach(function(r){
        var ok = (!status || r.dataset.status===status) && (!m || r.dataset.module===m) && (!text || r.dataset.search.indexOf(text)>-1);
        r.style.display = ok ? '' : 'none'; if(ok) shown++;
      });
      count.textContent = shown + ' / ' + rows.length + ' shown';
    }
    q.addEventListener('input',apply); mod.addEventListener('change',apply);
    btns.forEach(function(b){ b.addEventListener('click',function(){ status=b.dataset.status; btns.forEach(function(x){x.classList.remove('active')}); b.classList.add('active'); apply(); }); });
    apply();
  })();
  </script></section>`;
}

function failureSection(report: ExecutionReport): string {
  const failures = report.results.filter((r) => r.status === 'FAIL' || r.status === 'BLOCKED');
  if (failures.length === 0) {
    return `<section><h2>Failure Details</h2><div class="empty">No failures recorded — every executed test case passed. ✅</div></section>`;
  }
  const items = failures
    .map((r) => {
      const shot = r.screenshot
        ? `<div style="margin-top:8px;"><a href="screenshots/${esc(path.basename(r.screenshot))}" target="_blank"><img src="screenshots/${esc(
            path.basename(r.screenshot),
          )}" alt="${esc(r.id)} screenshot" style="max-width:320px;border:1px solid var(--line);border-radius:8px"/></a><div class="small">Screenshot: ${esc(
            path.basename(r.screenshot),
          )}</div></div>`
        : '';
      return `<tr>
        <td><b>${esc(r.id)}</b></td><td>${esc(r.module)}</td><td>${esc(r.title)}</td>
        <td><span class="pill" style="background:${statusColor(r.status)}">${esc(r.status)}</span></td>
        <td>${esc(r.severity)}</td>
        <td>${r.error ? `<div>${esc(r.error)}</div>` : '—'}${shot}
        <div class="small" style="margin-top:6px;">Steps: ${esc(r.steps)}</div>
        <div class="small">Test Data: ${esc(r.testData)}</div>
        <div class="small">Expected: ${esc(r.expected)}</div></td>
      </tr>`;
    })
    .join('');
  return `<section><h2>Failure Details (${failures.length})</h2>
  <table><thead><tr><th>Test ID</th><th>Module</th><th>Test Name</th><th>Status</th><th>Severity</th><th>Details / Evidence</th></tr></thead>
  <tbody>${items}</tbody></table></section>`;
}

function screenshotGallery(report: ExecutionReport): string {
  const shots = report.results.filter((r) => r.screenshot);
  if (shots.length === 0) {
    return `<section><h2>Screenshots</h2><div class="empty">No screenshots captured for this run (no failures requiring evidence).</div></section>`;
  }
  return `<section><h2>Screenshots (${shots.length})</h2><div class="grid2">${shots
    .map(
      (r) => `<div class="card"><div class="small"><b>${esc(r.id)}</b> — ${esc(r.title)}</div><a href="screenshots/${esc(
        path.basename(r.screenshot),
      )}" target="_blank"><img src="screenshots/${esc(path.basename(r.screenshot))}" style="width:100%;margin-top:8px;border-radius:8px;border:1px solid var(--line)"/></a></div>`,
    )
    .join('')}</div></section>`;
}

function historyTable(history: HistoryEntry[]): string {
  if (!history.length) return `<section><h2>Historical Runs</h2><div class="empty">No historical runs recorded yet.</div></section>`;
  return `<section><h2>Historical Runs</h2><table><thead><tr><th>Build</th><th>Date</th><th>Branch</th><th>Commit</th><th>Total</th><th>Passed</th><th>Failed</th><th>Pass Rate</th></tr></thead>
  <tbody>${history
    .slice()
    .reverse()
    .map(
      (h) => `<tr><td>#${esc(h.buildNumber)}</td><td>${esc(new Date(h.executionDate).toLocaleString())}</td><td>${esc(
        h.branch,
      )}</td><td>${esc(h.gitCommit)}</td><td>${h.totalTests}</td><td style="color:${PASS}">${h.passed}</td><td style="color:${FAIL}">${h.failed}</td><td><b>${h.passRate.toFixed(2)}%</b></td></tr>`,
    )
    .join('')}</tbody></table></section>`;
}

function shell(title: string, subtitle: string, body: string, extraScript = ''): string {
  return `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"/>
<meta name="viewport" content="width=device-width, initial-scale=1"/>
<title>${esc(BRAND)} — ${esc(title)}</title><style>${baseCss()}</style></head>
<body>${headerBlock(title, subtitle)}<div class="wrap">${body}</div>
<footer>Generated by the CardioTox AI Selenium Web E2E Framework · ${esc(new Date().toUTCString())}</footer>
${extraScript}</body></html>`;
}

function nav(active: 'report' | 'dashboard' | 'trends'): string {
  const link = (href: string, label: string, key: string) =>
    `<a href="${href}" style="${key === active ? 'font-weight:700' : ''}">${label}</a>`;
  return `<div class="controls">${link('execution-report.html', 'Execution Report', 'report')}${link(
    'dashboard.html',
    'Dashboard',
    'dashboard',
  )}${link('trends.html', 'Trends', 'trends')}</div>`;
}

/** Writes execution-report.html, dashboard.html and trends.html. */
export function generateHtmlReports(report: ExecutionReport, paths: ReportPaths, history: HistoryEntry[]): void {
  const subtitle = `Build #${report.metadata.buildNumber} · ${report.metadata.branch} · ${report.metadata.gitCommit} · ${report.metadata.browser} ${report.metadata.browserVersion} on ${report.metadata.platform}`;

  const executionBody = `${nav('report')}${metricCards(report)}${metaBlock(report)}${moduleTable(
    report.moduleSummary,
  )}${resultsTable(report)}${failureSection(report)}${screenshotGallery(report)}${historyTable(history)}`;
  fs.writeFileSync(
    path.join(paths.html, 'execution-report.html'),
    shell('Execution Report', subtitle, executionBody),
    'utf-8',
  );

  const dashboardBody = `${nav('dashboard')}${metricCards(report)}
  <div class="legend"><span><i style="background:${PASS}"></i>Passed</span><span><i style="background:${FAIL}"></i>Failed</span><span><i style="background:${SKIP}"></i>Skipped</span><span><i style="background:${BLOCKED}"></i>Blocked</span></div>
  ${moduleTable(report.moduleSummary)}${trendChart(report, history)}${historyTable(history)}`;
  fs.writeFileSync(path.join(paths.html, 'dashboard.html'), shell('Quality Dashboard', subtitle, dashboardBody), 'utf-8');

  const trendsBody = `${nav('trends')}${metricCards(report)}<div id="trendRoot">${trendChart(report, history)}${historyTable(
    history,
  )}</div>
  <section><h2>Live History Feed</h2><div class="controls"><button id="reload">Reload history.json</button><span class="small" id="feedStatus">Fetching ../history/history.json …</span></div><div id="feed"></div></section>`;
  const trendsScript = `<script>
  (function(){
    var status=document.getElementById('feedStatus'), feed=document.getElementById('feed');
    function render(entries){
      if(!Array.isArray(entries)||!entries.length){ feed.innerHTML='<div class="empty">No history entries.</div>'; status.textContent='Loaded 0 entries.'; return; }
      var html='<table><thead><tr><th>Build</th><th>Date</th><th>Branch</th><th>Total</th><th>Passed</th><th>Failed</th><th>Pass Rate</th></tr></thead><tbody>';
      entries.slice().reverse().forEach(function(h){ html+='<tr><td>#'+(h.buildNumber||'')+'</td><td>'+new Date(h.executionDate).toLocaleString()+'</td><td>'+(h.branch||'')+'</td><td>'+(h.totalTests||0)+'</td><td>'+(h.passed||0)+'</td><td>'+(h.failed||0)+'</td><td><b>'+(Number(h.passRate||0)).toFixed(2)+'%</b></td></tr>'; });
      html+='</tbody></table>'; feed.innerHTML=html; status.textContent='Loaded '+entries.length+' historical builds.';
    }
    function load(){
      status.textContent='Fetching ../history/history.json …';
      fetch('../history/history.json',{cache:'no-store'}).then(function(r){ if(!r.ok) throw new Error('HTTP '+r.status); return r.json(); })
        .then(function(data){ render(Array.isArray(data)?data:(data.entries||[])); })
        .catch(function(e){ status.textContent='history.json unavailable ('+e.message+'). Showing embedded history.'; });
    }
    document.getElementById('reload').addEventListener('click',load); load();
  })();
  </script>`;
  fs.writeFileSync(path.join(paths.html, 'trends.html'), shell('Execution Trends', subtitle, trendsBody, trendsScript), 'utf-8');

  logger.info('HTML reports written: execution-report.html, dashboard.html, trends.html');
}

function trendChart(report: ExecutionReport, history: HistoryEntry[]): string {
  const entries = history.length ? history.slice(-10) : [
    {
      buildNumber: report.metadata.buildNumber,
      executionDate: report.metadata.executionDate,
      gitCommit: report.metadata.gitCommit,
      branch: report.metadata.branch,
      totalTests: report.metrics.totalTests,
      passed: report.metrics.passed,
      failed: report.metrics.failed,
      skipped: report.metrics.skipped,
      blocked: report.metrics.blocked,
      passRate: report.metrics.passRate,
      durationMs: report.metrics.durationMs,
    },
  ];
  const max = Math.max(...entries.map((e) => e.totalTests), 1);
  const cols = entries
    .map((e) => {
      const scale = (n: number) => Math.round((n / max) * 180);
      return `<div class="col" title="Build #${esc(e.buildNumber)} — ${e.passed} passed / ${e.failed} failed">
        <div class="stack">
          <div class="seg" style="height:${scale(e.failed)}px;background:${FAIL}"></div>
          <div class="seg" style="height:${scale(e.skipped + e.blocked)}px;background:${SKIP}"></div>
          <div class="seg" style="height:${scale(e.passed)}px;background:${PASS}"></div>
        </div>
        <div class="cap">#${esc(e.buildNumber)}·${e.passRate.toFixed(1)}%</div>
      </div>`;
    })
    .join('');
  return `<section><h2>Execution Trend (last ${entries.length} builds)</h2><div class="chart">${cols}</div>
  <div class="legend"><span><i style="background:${PASS}"></i>Passed</span><span><i style="background:${FAIL}"></i>Failed</span><span><i style="background:${SKIP}"></i>Skipped / Blocked</span></div></section>`;
}
