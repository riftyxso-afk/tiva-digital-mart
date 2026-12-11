import type { Product } from "@/types/store";

export function isValidImageUrl(value: string | null | undefined) {
  if (!value) return false;
  if (value.startsWith("/") || value.startsWith("data:image/")) return true;
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

export function resolveProductImage(
  product: Pick<Product, "slug" | "image_url" | "product_type" | "categories">,
) {
  if (isValidImageUrl(product.image_url)) return product.image_url as string;
  return product.product_type === "digital"
    ? "/images/prod-prompt-pack.jpg"
    : "/images/prod-rgb-strip.jpg";
}

function detectSafeImageMime(bytes: Uint8Array): "image/jpeg" | "image/png" | "image/gif" | "image/webp" | null {
  if (bytes.length < 12) return null;
  // JPEG: FF D8 FF
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return "image/jpeg";
  }
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    return "image/png";
  }
  // GIF: 47 49 46 38
  if (bytes[0] === 0x47 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x38) {
    return "image/gif";
  }
  // WebP: RIFF....WEBP
  if (
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return "image/webp";
  }
  return null;
}

export async function imageFileToDataUrl(file: File, maxBytes = 2 * 1024 * 1024): Promise<string> {
  if (file.size === 0 || file.size > maxBytes) {
    throw new Error(`Ukuran gambar maksimal ${Math.round(maxBytes / (1024 * 1024))} MB.`);
  }
  const arrayBuffer = await file.arrayBuffer();
  const bytes = new Uint8Array(arrayBuffer);
  const detectedMime = detectSafeImageMime(bytes);
  if (!detectedMime) {
    throw new Error("Format file tidak valid. Hanya gambar JPG, PNG, WebP, atau GIF asli yang diperbolehkan.");
  }
  const base64 = Buffer.from(arrayBuffer).toString("base64");
  return `data:${detectedMime};base64,${base64}`;
}
