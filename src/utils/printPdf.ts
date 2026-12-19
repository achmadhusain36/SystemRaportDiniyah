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
    if (alpha === 0) return 'transparent';
    return `rgba(${data[0]}, ${data[1]}, ${data[2]}, ${alpha})`;
  } catch {
    return value;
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

function sanitizeClonedElementColors(clonedRoot: HTMLElement, win: Window) {
  const all = [clonedRoot, ...Array.from(clonedRoot.querySelectorAll<HTMLElement>('*'))];
  for (const el of all) {
    const computed = win.getComputedStyle(el);
    for (const prop of COLOR_STYLE_PROPS) {
      const val = computed.getPropertyValue(prop);
      if (val && UNSUPPORTED_COLOR_RE.test(val)) {
        el.style.setProperty(prop, cssColorToRgba(val), 'important');
      }
    }
    const bgImg = computed.getPropertyValue('background-image');
    if (bgImg && UNSUPPORTED_COLOR_RE.test(bgImg)) {
      el.style.setProperty('background-image', 'none', 'important');
    }
    const shadow = computed.getPropertyValue('box-shadow');
    if (shadow && UNSUPPORTED_COLOR_RE.test(shadow)) {
      el.style.setProperty('box-shadow', 'none', 'important');
    }
  }
}

function sanitizeClonedStylesheets(doc: Document) {
  const styles = Array.from(doc.querySelectorAll('style'));
  const tokenRe = /(?:oklch|oklab|lab|lch)\([^()]*\)/gi;
  for (const style of styles) {
    if (style.textContent && UNSUPPORTED_COLOR_RE.test(style.textContent)) {
      style.textContent = style.textContent.replace(tokenRe, (match) =>
        cssColorToRgba(match),
      );
      // Handle nested color-mix(...) fallback cleanly
      if (/color-mix\(/i.test(style.textContent)) {
        style.textContent = style.textContent.replace(
          /color-mix\([^;{}]+\)/gi,
          'rgba(0, 0, 0, 0.08)',
        );
      }
    }
  }
}

export async function downloadElementsAsPdf(
  elements: HTMLElement[],
  filename: string,
  orientation: 'portrait' | 'landscape' = 'portrait',
): Promise<void> {
  if (elements.length === 0) {
    throw new Error('Tidak ada halaman yang dapat diunduh.');
  }

  const pdf = new jsPDF({
    orientation,
    unit: 'mm',
    format: 'a4',
    compress: true,
  });

  const pageWidth = pdf.internal.pageSize.getWidth();
  const pageHeight = pdf.internal.pageSize.getHeight();
  const marginX = 6;
  const marginY = 6;
  const usableWidth = pageWidth - marginX * 2;
  const usableHeight = pageHeight - marginY * 2;

  for (let i = 0; i < elements.length; i++) {
    const el = elements[i];
    const canvas = await html2canvas(el, {
      scale: 2,
      useCORS: true,
      allowTaint: false,
      backgroundColor: '#ffffff',
      logging: false,
      windowWidth: Math.max(el.scrollWidth, 800),
      onclone: (doc) => {
        sanitizeClonedStylesheets(doc);
        const clonedTarget = doc.querySelector<HTMLElement>(
          `[data-pdf-capture-index="${i}"]`,
        );
        if (clonedTarget && doc.defaultView) {
          clonedTarget.style.boxShadow = 'none';
          clonedTarget.style.borderRadius = '0';
          clonedTarget.style.border = 'none';
          sanitizeClonedElementColors(clonedTarget, doc.defaultView);
        }
      },
    });

    const imgData = canvas.toDataURL('image/jpeg', 0.92);
    const imgRatio = canvas.width / canvas.height;
    let renderW = usableWidth;
    let renderH = renderW / imgRatio;

    if (renderH > usableHeight) {
      renderH = usableHeight;
      renderW = renderH * imgRatio;
    }

    const offsetX = marginX + (usableWidth - renderW) / 2;
    const offsetY = marginY;

    if (i > 0) pdf.addPage();
    pdf.addImage(imgData, 'JPEG', offsetX, offsetY, renderW, renderH, undefined, 'FAST');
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

  // Temporarily tag elements so html2canvas's onclone can locate each target accurately
  elements.forEach((el, idx) => {
    el.setAttribute('data-pdf-capture-index', String(idx));
  });
  try {
    await downloadElementsAsPdf(elements, filename, orientation);
  } finally {
    elements.forEach((el) => {
      el.removeAttribute('data-pdf-capture-index');
    });
  }
}
