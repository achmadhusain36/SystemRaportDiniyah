import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';

export function isEmbeddedPreview(): boolean {
  try {
    return window.self !== window.top;
  } catch {
    return true;
  }
}

let colorCanvasCtx: CanvasRenderingContext2D | null = null;
function getColorCtx(): CanvasRenderingContext2D | null {
  if (colorCanvasCtx) return colorCanvasCtx;
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 1;
  canvas.height = 1;
  colorCanvasCtx = canvas.getContext('2d', { willReadFrequently: true });
  return colorCanvasCtx;
}

const UNSUPPORTED_COLOR_RE = /\b(?:oklch|oklab|lab|lch|color-mix|color)\(/i;

function cssColorToRgba(value: string): string {
  if (!value || !UNSUPPORTED_COLOR_RE.test(value)) return value;
  const ctx = getColorCtx();
  if (!ctx) return value;

  try {
    ctx.clearRect(0, 0, 1, 1);
    ctx.fillStyle = '#000000';
    ctx.fillStyle = value;
    ctx.fillRect(0, 0, 1, 1);
    const data = ctx.getImageData(0, 0, 1, 1).data;
    const alpha = +(data[3] / 255).toFixed(3);
    if (alpha === 0) return 'rgba(0, 0, 0, 0)';
    return `rgba(${data[0]}, ${data[1]}, ${data[2]}, ${alpha})`;
  } catch {
    return value;
  }
}

/**
 * Replaces balanced CSS function calls like oklch(...), oklab(...), color-mix(...)
 * without breaking surrounding braces, semicolons, or nested var(...) expressions.
 */
function replaceCssFunctions(
  css: string,
  fnNames: string[],
  replacer: (match: string) => string,
): string {
  const startRe = new RegExp(`\\b(?:${fnNames.join('|')})\\(`, 'gi');
  let result = '';
  let cursor = 0;

  while (cursor < css.length) {
    startRe.lastIndex = cursor;
    const match = startRe.exec(css);
    if (!match) {
      result += css.slice(cursor);
      break;
    }

    const start = match.index;
    let depth = 1;
    let i = start + match[0].length;
    while (i < css.length && depth > 0) {
      if (css[i] === '(') depth++;
      else if (css[i] === ')') depth--;
      i++;
    }

    if (depth === 0) {
      const fullExpr = css.slice(start, i);
      result += css.slice(cursor, start) + replacer(fullExpr);
      cursor = i;
    } else {
      result += css.slice(cursor, start + match[0].length);
      cursor = start + match[0].length;
    }
  }

  return result;
}

function sanitizeClonedStylesheets(doc: Document) {
  const styles = Array.from(doc.querySelectorAll('style'));
  for (const style of styles) {
    const raw = style.textContent;
    if (!raw || !UNSUPPORTED_COLOR_RE.test(raw)) continue;

    // Resolve simple oklch/oklab/lab/lch functions via Canvas 2D first
    let next = replaceCssFunctions(raw, ['oklch', 'oklab', 'lab', 'lch'], (expr) =>
      expr.includes('var(') ? expr : cssColorToRgba(expr),
    );
    // Replace color-mix(...) safely without corrupting CSS rule structure
    if (/\bcolor-mix\(/i.test(next)) {
      next = replaceCssFunctions(next, ['color-mix'], () => 'rgba(0, 0, 0, 0.06)');
    }
    // Fallback for any remaining color(...) / var-nested oklch(...)
    if (UNSUPPORTED_COLOR_RE.test(next)) {
      next = replaceCssFunctions(
        next,
        ['oklch', 'oklab', 'lab', 'lch', 'color'],
        (expr) => {
          const converted = cssColorToRgba(expr);
          return UNSUPPORTED_COLOR_RE.test(converted) ? '#334155' : converted;
        },
      );
    }
    style.textContent = next;
  }
}

const COLOR_STYLE_PROPS = [
  'color',
  'background-color',
  'border-top-color',
  'border-right-color',
  'border-bottom-color',
  'border-left-color',
  'outline-color',
  'text-decoration-color',
  'fill',
  'stroke',
] as const;

function snapshotElementColors(source: HTMLElement, target: HTMLElement, forceBlackText = false) {
  const srcNodes = [source, ...Array.from(source.querySelectorAll<HTMLElement>('*'))];
  const dstNodes = [target, ...Array.from(target.querySelectorAll<HTMLElement>('*'))];
  const count = Math.min(srcNodes.length, dstNodes.length);

  for (let i = 0; i < count; i++) {
    const srcEl = srcNodes[i];
    const dstEl = dstNodes[i];
    const computed = window.getComputedStyle(srcEl);

    for (const prop of COLOR_STYLE_PROPS) {
      const val = computed.getPropertyValue(prop);
      if (val && UNSUPPORTED_COLOR_RE.test(val)) {
        dstEl.style.setProperty(prop, cssColorToRgba(val), 'important');
      }
    }

    if (forceBlackText) {
      dstEl.style.setProperty('color', '#000000', 'important');
    }

    const bgImg = computed.getPropertyValue('background-image');
    if (bgImg && UNSUPPORTED_COLOR_RE.test(bgImg)) {
      dstEl.style.setProperty('background-image', 'none', 'important');
    }
    const shadow = computed.getPropertyValue('box-shadow');
    if (shadow && UNSUPPORTED_COLOR_RE.test(shadow)) {
      dstEl.style.setProperty('box-shadow', 'none', 'important');
    }

    // Keep Arabic ligatures intact inside html2canvas
    if (dstEl.getAttribute('dir') === 'rtl') {
      dstEl.style.setProperty('letter-spacing', '0px', 'important');
    }

    // Never clip tables or wide headers
    const overflowX = computed.getPropertyValue('overflow-x');
    if (overflowX === 'auto' || overflowX === 'scroll' || overflowX === 'hidden') {
      dstEl.style.setProperty('overflow-x', 'visible', 'important');
      dstEl.style.setProperty('overflow', 'visible', 'important');
    }
  }
}

async function waitForAssets(container: HTMLElement) {
  if (document.fonts && typeof document.fonts.ready?.then === 'function') {
    await document.fonts.ready.catch(() => undefined);
  }
  const images = Array.from(container.querySelectorAll<HTMLImageElement>('img'));
  await Promise.all(
    images.map(async (img) => {
      if (!img.complete) {
        await new Promise<void>((resolve) => {
          const done = () => resolve();
          img.addEventListener('load', done, { once: true });
          img.addEventListener('error', done, { once: true });
          window.setTimeout(done, 3000);
        });
      }
      if (typeof img.decode === 'function') {
        await img.decode().catch(() => undefined);
      }
    }),
  );
}

/**
 * Renders each HTML page element inside an isolated fixed-width A4 sandbox
 * so PDF output closely matches the desktop A4 web layout even on mobile
 * screens or inside narrow preview iframes.
 */
export async function downloadElementsAsPdf(
  elements: HTMLElement[],
  filename: string,
  orientation: 'portrait' | 'landscape' = 'portrait',
): Promise<void> {
  if (elements.length === 0) {
    throw new Error('Tidak ada halaman yang dapat diunduh.');
  }

  const targetWidthPx = orientation === 'landscape' ? 1123 : 800;
  const targetA4HeightPx = orientation === 'landscape' ? 794 : 1131;

  const pdf = new jsPDF({
    orientation,
    unit: 'mm',
    format: 'a4',
    compress: true,
  });

  const pageWidthMm = pdf.internal.pageSize.getWidth();
  const pageHeightMm = pdf.internal.pageSize.getHeight();
  // Always use lossless PNG for crisp, artifact-free black text and 1px table borders
  const captureScale = elements.length <= 15 ? 3 : 2.5;

  // Fix Tailwind v4 preflight `img { display: block }` breaking html2canvas FontMetrics
  // baseline measurement inside `document.body` (which shifts all text downward into borders).
  const metricsFixStyle = document.createElement('style');
  metricsFixStyle.setAttribute('data-pdf-font-metrics-fix', 'true');
  metricsFixStyle.textContent = `
    body > div[style*="visibility: hidden"] > img,
    body > div[style*="visibility:hidden"] > img {
      display: inline !important;
    }
  `;
  document.head.appendChild(metricsFixStyle);

  // Create an offscreen staging container with exact A4 desktop width
  const staging = document.createElement('div');
  staging.setAttribute('data-pdf-staging', 'true');
  staging.style.position = 'fixed';
  staging.style.left = '-10000px';
  staging.style.top = '0';
  staging.style.width = `${targetWidthPx}px`;
  staging.style.background = '#ffffff';
  staging.style.zIndex = '-1';
  staging.style.pointerEvents = 'none';
  document.body.appendChild(staging);

  try {
    for (let i = 0; i < elements.length; i++) {
      const sourceEl = elements[i];
      await waitForAssets(sourceEl);

      // Deep clone into exact A4 width staging host
      const clone = sourceEl.cloneNode(true) as HTMLElement;
      const isFullPage = sourceEl.getAttribute('data-pdf-fullpage') === 'true';
      const isPressPage = sourceEl.getAttribute('data-pdf-press') === 'true';

      clone.style.boxSizing = 'border-box';
      clone.style.width = `${targetWidthPx}px`;
      clone.style.maxWidth = `${targetWidthPx}px`;
      clone.style.margin = '0';
      clone.style.borderRadius = '0';
      clone.style.boxShadow = 'none';
      clone.style.border = 'none';
      clone.style.backgroundColor = '#ffffff';
      clone.style.overflow = 'visible';

      if (isPressPage) {
        clone.style.padding = '2.5mm';
        clone.style.color = '#000000';
      }

      if (isFullPage) {
        clone.style.height = 'auto';
        clone.style.minHeight = `${targetA4HeightPx}px`;
        clone.style.display = 'flex';
        clone.style.flexDirection = 'column';
        clone.style.justifyContent = 'space-between';
      } else {
        clone.style.minHeight = '0';
        clone.style.height = 'auto';
      }

      staging.innerHTML = '';
      staging.appendChild(clone);

      // Snapshot exact browser-computed colors (resolving Tailwind v4 oklch) onto the clone
      snapshotElementColors(sourceEl, clone, isPressPage);
      await waitForAssets(clone);

      // Ensure flexbox & fonts settle before capture
      await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));

      const captureHeight = Math.ceil(
        isFullPage
          ? Math.max(targetA4HeightPx, clone.scrollHeight, clone.offsetHeight)
          : Math.max(clone.scrollHeight, clone.offsetHeight),
      );

      const canvas = await html2canvas(clone, {
        scale: captureScale,
        useCORS: true,
        allowTaint: false,
        backgroundColor: '#ffffff',
        logging: false,
        width: targetWidthPx,
        height: captureHeight,
        windowWidth: Math.max(targetWidthPx + 100, 1280),
        windowHeight: Math.max(captureHeight + 100, targetA4HeightPx + 100),
        x: 0,
        y: 0,
        scrollX: 0,
        scrollY: 0,
        onclone: (clonedDoc) => {
          sanitizeClonedStylesheets(clonedDoc);
          const clonedFix = clonedDoc.createElement('style');
          clonedFix.textContent = `
            body > div[style*="visibility: hidden"] > img,
            body > div[style*="visibility:hidden"] > img {
              display: inline !important;
            }
          `;
          clonedDoc.head.appendChild(clonedFix);
          const appRoot = clonedDoc.getElementById('root');
          if (appRoot) {
            appRoot.style.display = 'none';
          }
          const clonedStaging = clonedDoc.querySelector<HTMLElement>('[data-pdf-staging="true"]');
          if (clonedStaging) {
            clonedStaging.style.position = 'absolute';
            clonedStaging.style.left = '0';
            clonedStaging.style.top = '0';
            clonedStaging.style.width = `${targetWidthPx}px`;
            clonedStaging.style.margin = '0';
            clonedStaging.style.padding = '0';
            clonedStaging.style.zIndex = '1';
          }
          clonedDoc.documentElement.style.margin = '0';
          clonedDoc.documentElement.style.padding = '0';
          clonedDoc.body.style.margin = '0';
          clonedDoc.body.style.padding = '0';
          clonedDoc.body.style.background = '#ffffff';
          clonedDoc.body.style.width = `${targetWidthPx}px`;
          clonedDoc.body.style.height = `${captureHeight}px`;
          clonedDoc.body.style.overflow = 'hidden';
        },
      });

      const imgData = canvas.toDataURL('image/png');
      const imgRatio = canvas.width / canvas.height;
      let renderW = pageWidthMm;
      let renderH = renderW / imgRatio;

      if (renderH > pageHeightMm) {
        renderH = pageHeightMm;
        renderW = renderH * imgRatio;
      }

      const offsetX = (pageWidthMm - renderW) / 2;
      const offsetY = 0;

      if (i > 0) pdf.addPage();
      pdf.addImage(imgData, 'PNG', offsetX, offsetY, renderW, renderH, undefined, 'FAST');

      // Immediately release backing buffer memory for large class exports
      canvas.width = 0;
      canvas.height = 0;
    }
  } finally {
    staging.remove();
    metricsFixStyle.remove();
  }

  const safeName = filename.replace(/[\\/:*?"<>|]+/g, '-').trim() || 'raport.pdf';
  pdf.save(safeName.endsWith('.pdf') ? safeName : `${safeName}.pdf`);
}

export async function capturePagesToPdf(
  container: HTMLElement | null,
  selector: string,
  filename: string,
  orientation: 'portrait' | 'landscape' = 'portrait',
): Promise<void> {
  if (!container) {
    throw new Error('Halaman belum siap diunduh.');
  }
  const elements = Array.from(container.querySelectorAll<HTMLElement>(selector));
  if (elements.length === 0) {
    throw new Error('Tidak ada halaman yang ditemukan untuk diunduh.');
  }
  await downloadElementsAsPdf(elements, filename, orientation);
}
