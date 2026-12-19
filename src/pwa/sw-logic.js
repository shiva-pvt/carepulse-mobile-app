export const CACHE_VERSION = 'carepulse-v1';
export const PRECACHE_ASSETS = [
  '/',
  '/index.html',
  '/styles.css',
  '/app.js',
  '/manifest.webmanifest',
  '/icon.svg'
];

/**
 * Determine the caching strategy for a given request URL and method.
 *
 * @param {string} method
 * @param {string} pathname
 * @returns {'network-only' | 'cache-first' | 'network-first'}
 */
export function resolveCacheStrategy(method, pathname) {
  if (method !== 'GET') {
    return 'network-only';
  }
  if (pathname.startsWith('/api/')) {
    return 'network-first';
  }
  return 'cache-first';
}
