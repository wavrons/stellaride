export const LANDING_BACKGROUND_URL =
  'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&q=80&w=2000';

export const TRIPS_GRADIENT_FALLBACK =
  'linear-gradient(to bottom, #001f3f 0%, #003d5c 25%, #4a7c8f 50%, #ff8c42 75%, #ff6b1a 100%)';

const LANDING_BACKGROUND_LAYER = `url('${LANDING_BACKGROUND_URL}')`;

export const SUPPORTED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
export const TRIP_COVER_MAX_BYTES = 8 * 1024 * 1024;
export const AVATAR_MAX_BYTES = 5 * 1024 * 1024;

export function buildTripBackgroundImage(): string {
  return LANDING_BACKGROUND_LAYER;
}

export function buildTripDetailBackgroundImage(coverUrl?: string): string {
  if (coverUrl?.trim()) {
    return `url('${coverUrl}')`;
  }

  return TRIPS_GRADIENT_FALLBACK;
}

export function buildAccountBackgroundImage(): string {
  return LANDING_BACKGROUND_LAYER;
}

export function getDisplayInitials(value: string): string {
  const parts = value
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2);

  if (parts.length === 0) {
    return '??';
  }

  return parts.map((part) => part[0]?.toUpperCase() ?? '').join('');
}

function loadImage(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const image = new Image();

    image.onload = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(image);
    };

    image.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Failed to load image file.'));
    };

    image.src = objectUrl;
  });
}

export async function createCenteredSquareBlob(
  file: File,
  outputSize: number,
  quality = 0.9,
): Promise<Blob> {
  const image = await loadImage(file);
  const cropSize = Math.min(image.width, image.height);
  const cropX = Math.floor((image.width - cropSize) / 2);
  const cropY = Math.floor((image.height - cropSize) / 2);

  const canvas = document.createElement('canvas');
  const finalSize = Math.max(64, Math.min(outputSize, cropSize));
  canvas.width = finalSize;
  canvas.height = finalSize;

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Unable to process image. Please try another file.');
  }

  ctx.drawImage(image, cropX, cropY, cropSize, cropSize, 0, 0, finalSize, finalSize);

  const blob = await new Promise<Blob | null>((resolve) => {
    canvas.toBlob(resolve, 'image/jpeg', quality);
  });

  if (!blob) {
    throw new Error('Unable to finalize image. Please try another file.');
  }

  return blob;
}
