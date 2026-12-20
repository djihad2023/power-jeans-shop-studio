// Maps image paths stored by the original Express app (/uploads/seed/*, /images/*)
// to the hosted copies of those files, so migrated records keep their original values.
const modules = import.meta.glob<{ url: string }>("../assets/legacy/*.asset.json", {
  eager: true,
  import: "default",
});

const map: Record<string, string> = {};
for (const [file, asset] of Object.entries(modules)) {
  const name = file.split("/").pop()?.replace(/\.asset\.json$/, "") ?? "";
  if (!name || !asset?.url) continue;
  if (name.startsWith("seed-")) map[`/uploads/seed/${name.slice(5)}`] = asset.url;
  else map[`/images/${name}`] = asset.url;
}

export const DEFAULT_IMAGE = "/images/power-logo.jpg";

export function resolveAssetUrl(path?: string | null): string {
  const value = path || DEFAULT_IMAGE;
  if (/^https?:\/\//i.test(value) || value.startsWith("data:") || value.startsWith("blob:")) {
    return value;
  }
  const hosted = map[value];
  if (hosted) return hosted;
  // Images uploaded through the old admin lived under /uploads/products/<file>.
  if (value.startsWith("/uploads/products/")) {
    return `/api/public/images/${value.slice("/uploads/products/".length)}`;
  }
  return value;
}
