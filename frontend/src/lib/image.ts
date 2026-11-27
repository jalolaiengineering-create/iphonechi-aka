/**
 * Telefon kamerasidan olingan katta rasmni yuklashdan oldin kichraytiradi
 * (eng uzun tomoni maxSize px). PNG shaffofligi saqlanadi, qolganlari JPEG.
 */
const MAX_BYTES = 4.5 * 1024 * 1024;

function loadImage(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Rasmni o'qib bo'lmadi"));
    };
    img.src = url;
  });
}

function toBlob(canvas: HTMLCanvasElement, type: string, quality: number): Promise<Blob> {
  return new Promise((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("Rasmni saqlab bo'lmadi"))), type, quality)
  );
}

export async function resizeImage(file: File, maxSize = 1280, quality = 0.85): Promise<Blob> {
  if (!file.type.startsWith('image/')) throw new Error('Faqat rasm faylini tanlang');

  let source: CanvasImageSource;
  let width: number;
  let height: number;
  let bitmap: ImageBitmap | null = null;
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
    source = bitmap;
    width = bitmap.width;
    height = bitmap.height;
  } catch {
    const img = await loadImage(file);
    source = img;
    width = img.naturalWidth;
    height = img.naturalHeight;
  }

  const keepAlpha = file.type === 'image/png';
  const limit = keepAlpha ? Math.min(maxSize, 1000) : maxSize;
  const scale = Math.min(1, limit / Math.max(width, height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(width * scale));
  canvas.height = Math.max(1, Math.round(height * scale));
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error("Rasmni qayta ishlab bo'lmadi");
  if (!keepAlpha) {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }
  ctx.drawImage(source, 0, 0, canvas.width, canvas.height);
  bitmap?.close();

  let blob = await toBlob(canvas, keepAlpha ? 'image/png' : 'image/jpeg', quality);
  if (blob.size > MAX_BYTES) blob = await toBlob(canvas, 'image/jpeg', 0.8);
  return blob;
}
