/**
 * Web Worker environment polyfills.
 * Must be imported BEFORE any other imports in the worker entry point.
 *
 * Fixes:
 * - `global.location` is undefined in Web Worker (used by windowEnvironment.ts)
 * - `window.location` is undefined in Web Worker (used by iframe/PostMessage code)
 */

// Polyfill `global.location` — webpack's `global` is `self` in workers,
// and `self.location` is undefined in Web Workers.
// Used by: windowEnvironment.ts (global.location.hash, global.location.search)
if (typeof self !== 'undefined' && !(self as any).location) {
  (self as any).location = {
    origin: '',
    href: '',
    hostname: '',
    port: '',
    protocol: '',
    pathname: '',
    hash: '',
    search: '',
  };
}

// Polyfill `window.location` — same issue, but for code that uses `window.location`.
if (typeof self !== 'undefined' && typeof (self as any).window === 'undefined') {
  (self as any).window = self;
}
