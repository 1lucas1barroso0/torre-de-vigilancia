export const canonicalOrigin = 'https://torre-de-vigilancia.vercel.app';
export const legacyOrigin = 'https://dc-random.vercel.app';
export const siteName = 'Torre de Vigilância';
export const publicRoutes = ['/', '/random', '/roletas', '/fichas', '/manual', '/fontes', '/ben10.html'];

export function canonicalUrl(path) {
  return new URL(path, canonicalOrigin).href;
}
