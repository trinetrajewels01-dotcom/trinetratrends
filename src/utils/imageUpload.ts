const MAX_DIMENSION = 800;
const INITIAL_QUALITY = 0.78;
const FALLBACK_QUALITY = 0.62;
const MAX_SINGLE_BYTES = 180_000;
export const MAX_TOTAL_IMAGE_BYTES = 750_000;
export const MAX_PRODUCT_IMAGES = 12;

export function estimateDataUrlBytes(str: string): number {
  if (!str.startsWith('data:')) return str.length;
  const comma = str.indexOf(',');
  const base64Len = comma >= 0 ? str.length - comma - 1 : str.length;
  return Math.round((base64Len * 3) / 4);
}

export function formatKb(bytes: number): string {
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

export function isValidImageUrl(raw: string): boolean {
  const value = raw.trim();
  if (!value) return false;
  if (value.startsWith('/')) return true;
  if (value.startsWith('data:image/')) return true;
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export async function compressImageFile(file: File): Promise<{ dataUrl: string; bytes: number }> {
  if (!file.type.startsWith('image/')) {
    throw new Error(`"${file.name}" is not a supported image file.`);
  }

  const bitmapUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error(`Could not read "${file.name}".`));
      el.src = bitmapUrl;
    });

    const scale = Math.min(1, MAX_DIMENSION / Math.max(img.width, img.height));
    const targetW = Math.max(1, Math.round(img.width * scale));
    const targetH = Math.max(1, Math.round(img.height * scale));

    const canvas = document.createElement('canvas');
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Image processing is not supported in this browser.');

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, targetW, targetH);
    ctx.drawImage(img, 0, 0, targetW, targetH);

    let dataUrl = canvas.toDataURL('image/jpeg', INITIAL_QUALITY);
    let bytes = estimateDataUrlBytes(dataUrl);

    if (bytes > MAX_SINGLE_BYTES) {
      dataUrl = canvas.toDataURL('image/jpeg', FALLBACK_QUALITY);
      bytes = estimateDataUrlBytes(dataUrl);
    }

    if (bytes > MAX_SINGLE_BYTES * 1.5) {
      const smallCanvas = document.createElement('canvas');
      smallCanvas.width = Math.max(1, Math.round(targetW * 0.72));
      smallCanvas.height = Math.max(1, Math.round(targetH * 0.72));
      const smallCtx = smallCanvas.getContext('2d');
      if (smallCtx) {
        smallCtx.fillStyle = '#FFFFFF';
        smallCtx.fillRect(0, 0, smallCanvas.width, smallCanvas.height);
        smallCtx.drawImage(canvas, 0, 0, smallCanvas.width, smallCanvas.height);
        dataUrl = smallCanvas.toDataURL('image/jpeg', 0.6);
        bytes = estimateDataUrlBytes(dataUrl);
      }
    }

    return { dataUrl, bytes };
  } finally {
    URL.revokeObjectURL(bitmapUrl);
  }
}
