function getSupabaseHostname(): string | null {
  const raw = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!raw) return null;
  try {
    const parsed = new URL(raw);
    return parsed.hostname || null;
  } catch {
    return null;
  }
}

const supabaseHost = getSupabaseHostname();

export const ALLOWED_IMAGE_HOSTS: readonly string[] = supabaseHost
  ? ["images.unsplash.com", supabaseHost]
  : ["images.unsplash.com"];

export const LOCAL_PRODUCT_IMAGE_PRESETS = [
  { label: "Salmon Fillet Premium", url: "/images/products/salmon-fillet-premium.jpg" },
  { label: "Daging Sapi Tenderloin", url: "/images/products/daging-sapi-tenderloin.jpg" },
  { label: "Dada Ayam Fillet", url: "/images/products/dada-ayam-fillet.jpg" },
  { label: "Ikan Kembung Segar", url: "/images/products/ikan-kembung-segar.jpg" },
  { label: "Chicken Bowl", url: "/images/products/chicken-bowl.webp" },
  { label: "Beef Lasagna", url: "/images/products/beef-lasagna.webp" },
  { label: "Wild Salmon", url: "/images/products/wild-salmon.webp" },
  { label: "Mixed Veggies", url: "/images/products/mixed-veggies.webp" },
  { label: "Vanilla Ice Cream", url: "/images/products/vanilla-ice-cream.webp" },
] as const;

export const LOCAL_PRODUCT_IMAGE_PATHS: readonly string[] = LOCAL_PRODUCT_IMAGE_PRESETS.map(
  (preset) => preset.url
);

export function isAllowedProductImageUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed) return false;

  if (trimmed.startsWith("/images/")) {
    return !trimmed.includes("..") && /^\/images\/[a-zA-Z0-9/_\-.]+$/.test(trimmed);
  }

  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "https:" && ALLOWED_IMAGE_HOSTS.includes(parsed.hostname);
  } catch {
    return false;
  }
}
