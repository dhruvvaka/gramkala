const DATA_URL_PATTERN = /^data:image\/(png|jpe?g|webp);base64,[A-Za-z0-9+/=]+$/;
const LOCAL_IMAGE_PATTERN = /^\/images\/[A-Za-z0-9/_.-]+$/;
const MAX_IMAGE_CHARS = 2_200_000;

/** Accept compressed browser data URLs (from the upload field) or bundled local images. */
export function isValidImageValue(value: string | null | undefined): value is string {
  if (!value) return false;
  if (value.length > MAX_IMAGE_CHARS) return false;
  if (value.startsWith("data:")) return DATA_URL_PATTERN.test(value);
  return LOCAL_IMAGE_PATTERN.test(value) && !value.includes("..");
}

export function rupeesToPaise(value: string): number | null {
  const trimmed = value.trim();
  if (!/^\d+(\.\d{1,2})?$/.test(trimmed)) return null;
  const rupees = Number(trimmed);
  if (!Number.isFinite(rupees) || rupees <= 0 || rupees > 10_000_000) return null;
  return Math.round(rupees * 100);
}

export function normalizePhone(value: string): string {
  return value.replace(/[\s-]/g, "").replace(/^\+?91/, "").replace(/^0/, "");
}
