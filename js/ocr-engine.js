/**
 * CardioTox AI — OCR Engine
 * Mapped to com.simats.cardiotoxai.ocr (Android)
 * Reconstructs horizontal text from tabular layouts to recognize side-by-side values correctly.
 */

// ── Keyword dictionaries for document relevance check ──────────────────────
const KEYWORDS = {
  ECG: [
    'heart rate', 'heartrate', 'hr ', 'bpm', 'qtc', 'qt interval', 'qt ',
    'pr interval', 'qrs', 'rhythm', 'sinus', 'ecg', 'ekg', 'electrocardiogram',
    'atrial', 'ventricular', 'rr interval'
  ],
  ARSENIC: [
    'arsenic', 'as ', 'blood arsenic', 'serum arsenic', 'ug/l', 'µg/l',
    'mcg/l', 'ug/dl', 'ppb', 'heavy metal', 'urine arsenic', 'hair arsenic'
  ],
  BIOMARKER: [
    'troponin', 'troponin i', 'troponin t', 'ck-mb', 'ckmb', 'ck mb',
    'creatine kinase', 'ng/ml', 'bnp', 'nt-probnp', 'cardiac marker',
    'myocardial infarction', 'myocardial injury'
  ],
  ECHO: [
    'lvef', 'ejection fraction', 'ef ', '% ef', 'left ventricular',
    'echocardiogram', 'echo', 'wall motion', 'diastolic', 'systolic function',
    'mitral', 'aortic', 'tricuspid'
  ],
};

export function isDocumentRelevant(textObj, category) {
  const raw = typeof textObj === 'string' ? textObj : (textObj.rawText || '');
  const horiz = typeof textObj === 'string' ? '' : (textObj.horizontalText || '');
  const lower = (horiz + '\n' + raw).toLowerCase();

  const keys  = KEYWORDS[category.toUpperCase()] || [];
  const hits  = keys.filter(k => lower.includes(k));
  return { relevant: hits.length >= 2, hits };
}

// ── Extraction Helper Utilities matching Android OcrParser ────────────────
function extractFloat(text, regexes) {
  for (const regex of regexes) {
    const match = text.match(regex);
    if (match) {
      const val = parseFloat(match[1]);
      if (!isNaN(val) && val > 0) return val;
    }
  }
  return null;
}

function extractString(text, regexes) {
  for (const regex of regexes) {
    const match = text.match(regex);
    if (match) {
      const val = match[1].trim();
      if (val) return val.slice(0, 100);
    }
  }
  return null;
}

function extractMsValues(text) {
  const matches = [...text.matchAll(/\b(\d{2,4})\s*ms\b/gi)];
  return matches.map(m => parseFloat(m[1])).filter(v => !isNaN(v));
}

// ── Main Category Parsing Logic ──────────────────────────────────────────
export function parseCategoryText(rawText, horizontalText, category, values) {
  const fullText = horizontalText + '\n' + rawText;

  if (category === 'ECG') {
    values.heartRate = extractFloat(fullText, [
      /heart\s*rate\s*[:\s=]+(\d{2,3})\s*(?:bpm|b\.p\.m)?/i,
      /HR\s*[:\s=]+(\d{2,3})\s*(?:bpm)?/i,
      /(\d{2,3})\s*bpm/i
    ]);

    values.prInterval = extractFloat(fullText, [
      /P[- ]?R\s*(?:interval)?\s*[:\s=]+(\d{2,3})\s*ms?/i,
      /PR\s*[:\s=]+(\d{2,3})/i
    ]);

    values.qrsDuration = extractFloat(fullText, [
      /QRS\s*(?:duration|width|complex)?\s*[:\s=]+(\d{2,3})\s*ms?/i,
      /QRS\s*[:\s=]+(\d{2,3})/i
    ]);

    values.qtInterval = extractFloat(fullText, [
      /QT\s*(?:interval)?\s*[:\s=]+(\d{3,4})\s*ms?/i
    ]);

    values.qtc = extractFloat(fullText, [
      /QT[cC](?:[bB]|Bazett)?\s*(?:\([^)]+\))?\s*(?:[A-Za-z\s]+)?\s*[:\s=]+(\d{3,4})\s*ms/i,
      /QT[cC]\s*[:\s=]+(\d{3,4})\s*ms?/i,
      /corrected\s*QT\s*[:\s=]+(\d{3,4})/i
    ]);

    values.rhythm = extractString(fullText, [
      /rhythm\s*[:\s]+([A-Za-z\s]+?)(?:\.|,|\n|;)/i,
      /(sinus\s*(?:rhythm|tachycardia|bradycardia))/i,
      /(atrial\s*fibrillation)/i
    ]);

    // Fallback: ECG Tabular Column Sequence Matching
    const hasEcgLabels = /PR Interval/i.test(fullText) ||
                         /QTc/i.test(fullText) ||
                         /QRS Complex/i.test(fullText) ||
                         /QRS Duration/i.test(fullText);
    if (hasEcgLabels) {
      let msValues = extractMsValues(rawText);
      if (msValues.length !== 4 && msValues.length !== 5) {
        msValues = extractMsValues(horizontalText);
      }
      if (msValues.length === 5) {
        if (values.prInterval == null)  values.prInterval  = msValues[1];
        if (values.qrsDuration == null) values.qrsDuration = msValues[2];
        if (values.qtInterval == null)  values.qtInterval  = msValues[3];
        if (values.qtc == null)         values.qtc         = msValues[4];
      } else if (msValues.length === 4) {
        if (values.prInterval == null)  values.prInterval  = msValues[0];
        if (values.qrsDuration == null) values.qrsDuration = msValues[1];
        if (values.qtInterval == null)  values.qtInterval  = msValues[2];
        if (values.qtc == null)         values.qtc         = msValues[3];
      }
    }
  }

  if (category === 'ARSENIC') {
    values.bloodArsenic = extractFloat(fullText, [
      /blood\s*arsenic\s*[:\s=]+([\d.]+)\s*(?:μg\/L|ug\/L|mcg\/L|µg\/L|Hg\/L|H\/L)?/i,
      /arsenic\s*\(blood\)\s*[:\s=]+([\d.]+)/i,
      /As\s*blood\s*[:\s=]+([\d.]+)/i,
      /arsenic\s*(?:\(total\))?\s*in\s*blood\s+([\d.]+)/i,
      /arsenic\s*[^0-9\n]{1,40}?\s+([\d.]+)\s*(?:μg\/L|ug\/L|mcg\/L|µg\/L|Hg\/L|H\/L)/i,
      /arsenic[:\s]+([\d.]+)\s*(?:μg|ug|mcg)/i
    ]);

    values.urineArsenic = extractFloat(fullText, [
      /urine\s*arsenic\s*[:\s=]+([\d.]+)\s*(?:μg\/L|ug\/L|Hg\/L|H\/L)?/i,
      /arsenic\s*\(urine\)\s*[:\s=]+([\d.]+)/i,
      /arsenic\s*(?:\(total\))?\s*in\s*urine\s+([\d.]+)/i,
      /arsenic\s*[^0-9\n]{1,40}?\s+([\d.]+)\s*(?:μg\/g|ug\/g|mcg\/g|Hg\/g|μg\/L|ug\/L|Hg\/L|H\/L)/i
    ]);
  }

  if (category === 'BIOMARKER') {
    values.troponinI = extractFloat(fullText, [
      /troponin\s*[-]?\s*[iI1|l\/\]!]\s*[^0-9\n]{0,45}?([\d.]+)/i,
      /cTn[Ii1|l\/\]!]\s*[^0-9\n]{0,30}?([\d.]+)/i,
      /Tn[Ii1|l\/\]!]\s*[^0-9\n]{0,30}?([\d.]+)/i
    ]);

    values.troponinT = extractFloat(fullText, [
      /troponin\s*[-]?\s*[tT]\s*[^0-9\n]{0,45}?([\d.]+)/i,
      /cTn[Tt]\s*[^0-9\n]{0,30}?([\d.]+)/i
    ]);

    values.ckMb = extractFloat(fullText, [
      /CK[-\s]?MB\s*[^0-9\n]{0,30}?([\d.]+)/i,
      /creatine\s*kinase\s*MB\s*[^0-9\n]{0,30}?([\d.]+)/i
    ]);

    values.bnp = extractFloat(fullText, [
      /BNP\s*[^0-9\n]{0,30}?([\d.]+)/i,
      /NT[-\s]?proBNP\s*[^0-9\n]{0,30}?([\d.]+)/i,
      /B[-\s]?type\s*natriuretic\s*[^0-9\n]{0,40}?([\d.]+)/i
    ]);
  }

  if (category === 'ECHO') {
    values.lvef = extractFloat(fullText, [
      /LVEF\s*[:\s=]+([\d.]+)\s*%?/i,
      /ejection\s*fraction\s*[:\s=]+([\d.]+)\s*%?/i,
      /EF\s*[:\s=]+([\d.]+)\s*%/i
    ]);

    values.wallMotion = extractString(fullText, [
      /wall\s*motion\s*[:\s]+([A-Za-z\s]+?)(?:\.|,|\n|;)/i,
      /(no\s*wall\s*motion\s*abnormality)/i,
      /(regional\s*wall\s*motion\s*abnormality)/i
    ]);

    values.valveStatus = extractString(fullText, [
      /mitral\s*valve\s*[:\s]+([A-Za-z\s]+?)(?:\.|,|\n)/i,
      /valve\s*[:\s]+([A-Za-z\s]+?)(?:\.|,|\n)/i
    ]);
  }
}

// ── Retro-compatible wrappers for parser exports ───────────────────────────
export function parseEcgValues(textObj) {
  const values = { heartRate: null, prInterval: null, qrsDuration: null, qtInterval: null, qtc: null, rhythm: null };
  const raw = typeof textObj === 'string' ? textObj : (textObj.rawText || '');
  const horiz = typeof textObj === 'string' ? '' : (textObj.horizontalText || '');
  parseCategoryText(raw, horiz, 'ECG', values);
  return values;
}

export function parseArsenicValues(textObj) {
  const values = { bloodArsenic: null, urineArsenic: null };
  const raw = typeof textObj === 'string' ? textObj : (textObj.rawText || '');
  const horiz = typeof textObj === 'string' ? '' : (textObj.horizontalText || '');
  parseCategoryText(raw, horiz, 'ARSENIC', values);
  return values;
}

export function parseBiomarkerValues(textObj) {
  const values = { troponinI: null, troponinT: null, ckMb: null, bnp: null };
  const raw = typeof textObj === 'string' ? textObj : (textObj.rawText || '');
  const horiz = typeof textObj === 'string' ? '' : (textObj.horizontalText || '');
  parseCategoryText(raw, horiz, 'BIOMARKER', values);
  return values;
}

export function parseEchoValues(textObj) {
  const values = { lvef: null, wallMotion: null, valveStatus: null };
  const raw = typeof textObj === 'string' ? textObj : (textObj.rawText || '');
  const horiz = typeof textObj === 'string' ? '' : (textObj.horizontalText || '');
  parseCategoryText(raw, horiz, 'ECHO', values);
  return values;
}

export function mergeExtractedValues(...sources) {
  const merged = {};
  for (const src of sources) {
    for (const [k, v] of Object.entries(src)) {
      if (merged[k] == null && v != null) merged[k] = v;
    }
  }
  return merged;
}

// ── Horizontal plane reconstruction for tabular data ───────────────────────
function reconstructHorizontalTextTesseract(result) {
  const ocrLines = [];
  if (result.data && result.data.lines) {
    for (const line of result.data.lines) {
      const bbox = line.bbox || { x0: 0, y0: 0, x1: 0, y1: 0 };
      ocrLines.push({
        text: line.text || '',
        top: bbox.y0,
        left: bbox.x0,
        height: bbox.y1 - bbox.y0
      });
    }
  }
  
  ocrLines.sort((a, b) => a.top - b.top);
  
  const horizontalGroups = [];
  for (const line of ocrLines) {
    let added = false;
    for (const group of horizontalGroups) {
      const avgTop = group.reduce((sum, item) => sum + item.top, 0) / group.length;
      const avgHeight = group.reduce((sum, item) => sum + item.height, 0) / group.length;
      const threshold = Math.max(avgHeight * 0.75, 15);
      if (Math.abs(line.top - avgTop) <= threshold) {
        group.push(line);
        added = true;
        break;
      }
    }
    if (!added) {
      horizontalGroups.push([line]);
    }
  }
  
  const reconstructedLines = [];
  for (const group of horizontalGroups) {
    group.sort((a, b) => a.left - b.left);
    reconstructedLines.push(group.map(item => item.text.trim()).join(' '));
  }
  
  return reconstructedLines.join('\n');
}

function reconstructHorizontalTextPdf(items) {
  const ocrLines = [];
  for (const item of items) {
    if (!item.str || item.str.trim() === '') continue;
    const left = item.transform[4];
    const top = -item.transform[5]; 
    const height = Math.abs(item.transform[3]);
    ocrLines.push({
      text: item.str,
      top: top,
      left: left,
      height: height
    });
  }

  ocrLines.sort((a, b) => a.top - b.top);

  const horizontalGroups = [];
  for (const line of ocrLines) {
    let added = false;
    for (const group of horizontalGroups) {
      const avgTop = group.reduce((sum, item) => sum + item.top, 0) / group.length;
      const avgHeight = group.reduce((sum, item) => sum + item.height, 0) / group.length;
      const threshold = Math.max(avgHeight * 0.75, 10); 
      if (Math.abs(line.top - avgTop) <= threshold) {
        group.push(line);
        added = true;
        break;
      }
    }
    if (!added) {
      horizontalGroups.push([line]);
    }
  }

  const reconstructedLines = [];
  for (const group of horizontalGroups) {
    group.sort((a, b) => a.left - b.left);
    reconstructedLines.push(group.map(item => item.text.trim()).join(' '));
  }

  return reconstructedLines.join('\n');
}

// ── Text Extraction (Tesseract.js for images, PDF.js for PDFs) ───────────
export async function extractTextFromFile(file, onProgress) {
  const mime = (file.type || '').toLowerCase();
  const name = (file.name || '').toLowerCase();
  if (mime === 'application/pdf' || mime === 'application/x-pdf' || name.endsWith('.pdf')) {
    return extractTextFromPdf(file, onProgress);
  }
  if (mime.startsWith('image/') || /\.(png|jpe?g|webp|bmp)$/i.test(name)) {
    return extractTextFromImage(file, onProgress);
  }
  throw new Error('Unsupported file type: ' + (mime || name));
}

async function extractTextFromImage(file, onProgress) {
  if (typeof Tesseract === 'undefined') throw new Error('OCR engine unavailable');

  const url = URL.createObjectURL(file);
  try {
    const result = await Tesseract.recognize(url, 'eng', {
      logger: m => {
        if (onProgress && m.status === 'recognizing text') {
          onProgress(m.progress);
        }
      },
    });
    return {
      rawText: result.data.text || '',
      horizontalText: reconstructHorizontalTextTesseract(result)
    };
  } finally {
    URL.revokeObjectURL(url);
  }
}

async function extractTextFromPdf(file, onProgress) {
  if (typeof pdfjsLib === 'undefined') throw new Error('PDF parser unavailable');

  const arrayBuffer = await file.arrayBuffer();
  const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
  const textParts = [];
  const horizontalParts = [];
  for (let i = 1; i <= pdf.numPages; i++) {
    const page    = await pdf.getPage(i);
    const content = await page.getTextContent();
    textParts.push(content.items.map(item => item.str).join(' '));
    horizontalParts.push(reconstructHorizontalTextPdf(content.items));
  }
  const combinedRaw = textParts.join('\n').trim();
  const combinedHoriz = horizontalParts.join('\n').trim();

  // Scanned PDF fallback: render page 1 to canvas and run Tesseract OCR if available
  if (!combinedRaw && pdf.numPages > 0 && typeof Tesseract !== 'undefined') {
    const page = await pdf.getPage(1);
    const viewport = page.getViewport({ scale: 2.0 });
    const canvas = document.createElement('canvas');
    canvas.width = viewport.width;
    canvas.height = viewport.height;
    await page.render({ canvasContext: canvas.getContext('2d'), viewport }).promise;
    const result = await Tesseract.recognize(canvas, 'eng', {
      logger: m => {
        if (onProgress && m.status === 'recognizing text') {
          onProgress(m.progress);
        }
      },
    });
    return {
      rawText: result.data.text || '',
      horizontalText: reconstructHorizontalTextTesseract(result)
    };
  }

  return {
    rawText: combinedRaw,
    horizontalText: combinedHoriz
  };
}

// ── Bazett's Formula helper ──────────────────────────────────────────────
export function computeQtcBazett(qtIntervalMs, heartRateBpm) {
  if (!qtIntervalMs || !heartRateBpm) return null;
  const rrSeconds = 60.0 / heartRateBpm;
  return qtIntervalMs / Math.sqrt(rrSeconds);
}
