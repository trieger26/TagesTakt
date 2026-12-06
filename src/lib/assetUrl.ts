/**
 * Löst Pfade zu statischen Dateien aus `public/` (z. B. `/themes/...`, `/trends/...`)
 * sauber relativ zu `import.meta.env.BASE_URL` auf – damit funktionieren Bilder sowohl
 * lokal (`/`), auf Vercel (`/`) als auch auf GitHub Pages (`/TagesTakt/`).
 */
export function resolvePublicAssetUrl(assetPath: string): string {
  if (!assetPath) return assetPath;
  if (/^https?:\/\//i.test(assetPath) || assetPath.startsWith('data:')) {
    return assetPath;
  }
  const base =
    typeof import.meta !== 'undefined' && import.meta.env && typeof import.meta.env.BASE_URL === 'string'
      ? import.meta.env.BASE_URL
      : '/';
  const normalizedBase = base.endsWith('/') ? base : `${base}/`;
  const normalizedPath = assetPath.replace(/^\/+/, '');
  return `${normalizedBase}${normalizedPath}`;
}
