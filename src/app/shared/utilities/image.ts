import { saronConfig } from '../../core/config/saron.config';

export type ImageValidation = { ok: true } | { ok: false; error: string };

export function validateImageFile(file: File): ImageValidation {
  const { acceptedTypes, maxFileBytes } = saronConfig.upload;
  if (!acceptedTypes.includes(file.type)) {
    return { ok: false, error: `"${file.name}" is not a supported image. Please use a JPG, PNG or WebP photo.` };
  }
  if (file.size > maxFileBytes) {
    return { ok: false, error: `"${file.name}" is larger than ${Math.round(maxFileBytes / 1024 / 1024)} MB. Please choose a smaller photo.` };
  }
  return { ok: true };
}

/** Downscales a photo to keep browser storage small. Result is a JPEG data URL. */
export async function downscaleImage(file: File): Promise<{ url: string; sizeBytes: number }> {
  const { maxDimension, jpegQuality } = saronConfig.upload;
  const bitmapUrl = URL.createObjectURL(file);
  try {
    const img = await loadImage(bitmapUrl);
    const scale = Math.min(1, maxDimension / Math.max(img.width, img.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(img.width * scale));
    canvas.height = Math.max(1, Math.round(img.height * scale));
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Canvas is not available.');
    }
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    const url = canvas.toDataURL('image/jpeg', jpegQuality);
    return { url, sizeBytes: Math.round((url.length * 3) / 4) };
  } finally {
    URL.revokeObjectURL(bitmapUrl);
  }
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('The image could not be read.'));
    img.src = src;
  });
}
