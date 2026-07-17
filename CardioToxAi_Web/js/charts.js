/**
 * CardioTox AI — Historical Risk Trend Chart
 * Renders a vertical bar chart on an HTML5 Canvas element.
 */
import { riskColor, riskBgColor } from './utils.js';

/**
 * @param {HTMLCanvasElement} canvas
 * @param {Array} records  — array of { overallRiskScore, overallRiskCategory, createdAt, id }
 * @param {string} currentRecordId — highlight this bar
 */
export function renderRiskTrendChart(canvas, records, currentRecordId = null) {
  if (!canvas || !records || records.length === 0) return;

  const ctx    = canvas.getContext('2d');
  const dpr    = window.devicePixelRatio || 1;
  const W      = canvas.clientWidth;
  const H      = canvas.clientHeight;
  canvas.width  = W * dpr;
  canvas.height = H * dpr;
  ctx.scale(dpr, dpr);

  const padL = 36, padR = 16, padT = 16, padB = 48;
  const chartW = W - padL - padR;
  const chartH = H - padT - padB;

  // Background
  ctx.fillStyle = '#FAFAFA';
  ctx.fillRect(0, 0, W, H);

  // Grid lines (0, 30, 60, 80, 100)
  const gridLines = [0, 30, 60, 80, 100];
  ctx.setLineDash([4, 4]);
  ctx.lineWidth = 1;
  gridLines.forEach(val => {
    const y = padT + chartH - (val / 100) * chartH;
    ctx.strokeStyle = val === 0 ? '#E2E8F0' : '#E2E8F0';
    ctx.beginPath(); ctx.moveTo(padL, y); ctx.lineTo(padL + chartW, y); ctx.stroke();

    ctx.setLineDash([]);
    ctx.fillStyle = '#94A3B8';
    ctx.font = `${10 * dpr / dpr}px Inter, sans-serif`;
    ctx.textAlign = 'right';
    ctx.fillText(val, padL - 4, y + 4);
    ctx.setLineDash([4, 4]);
  });
  ctx.setLineDash([]);

  // X-axis
  ctx.strokeStyle = '#CBD5E1';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(padL, padT + chartH);
  ctx.lineTo(padL + chartW, padT + chartH);
  ctx.stroke();

  const n = records.length;
  if (n === 0) return;

  const barW   = Math.min(36, (chartW / n) * 0.6);
  const gap    = chartW / n;

  records.forEach((rec, i) => {
    const score    = rec.overallRiskScore || 0;
    const category = rec.overallRiskCategory || 'Low';
    const isCurrent = rec.id === currentRecordId || (i === n - 1 && currentRecordId == null);

    const x  = padL + i * gap + (gap - barW) / 2;
    const bh = (score / 100) * chartH;
    const y  = padT + chartH - bh;

    const color   = riskColor(category);
    const bgColor = riskBgColor(category);

    // Glow for current bar
    if (isCurrent) {
      ctx.shadowColor = color;
      ctx.shadowBlur  = 12;
    }

    // Bar body (rounded top)
    const radius = Math.min(6, barW / 2);
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.lineTo(x + barW - radius, y);
    ctx.quadraticCurveTo(x + barW, y, x + barW, y + radius);
    ctx.lineTo(x + barW, y + bh);
    ctx.lineTo(x, y + bh);
    ctx.lineTo(x, y + radius);
    ctx.quadraticCurveTo(x, y, x + radius, y);
    ctx.closePath();

    // Gradient fill
    const grad = ctx.createLinearGradient(x, y, x, y + bh);
    grad.addColorStop(0, color);
    grad.addColorStop(1, bgColor);
    ctx.fillStyle = grad;
    ctx.fill();

    ctx.shadowBlur = 0;

    // Score label on top of bar
    ctx.fillStyle = isCurrent ? color : '#475569';
    ctx.font = `${isCurrent ? 'bold ' : ''}${11}px Inter, sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText(score, x + barW / 2, y - 4);

    // Date label at bottom
    const date = rec.createdAt ? new Date(rec.createdAt) : new Date();
    const label = `${date.getDate()}/${date.getMonth() + 1}`;
    ctx.fillStyle = '#64748B';
    ctx.font = `10px Inter, sans-serif`;
    ctx.fillText(label, x + barW / 2, padT + chartH + 16);

    // Current indicator dot
    if (isCurrent) {
      ctx.beginPath();
      ctx.arc(x + barW / 2, padT + chartH + 28, 3, 0, Math.PI * 2);
      ctx.fillStyle = color;
      ctx.fill();
    }
  });

  // Y-axis label
  ctx.save();
  ctx.translate(10, padT + chartH / 2);
  ctx.rotate(-Math.PI / 2);
  ctx.fillStyle = '#94A3B8';
  ctx.font = '10px Inter, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('Risk Score', 0, 0);
  ctx.restore();
}
