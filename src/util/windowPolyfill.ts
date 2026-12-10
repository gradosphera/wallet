/**
 * Polyfill for `window` in Web Worker context.
 *
 * Used via webpack ProvidePlugin to inject `window` variable into every module.
 *
 * - Main browser thread: `window` is already a global → return it as-is.
 * - Web Worker: `window` doesn't exist → create a Proxy around `self` that
 *   delegates all property access to `self` (providing `self.crypto`, etc.)
 *   and provides a mock `location`.
 */

// In the main browser thread, `window` is already a global — return it.
// In Web Workers, `window` is not defined — create a Proxy around `self`.
export default (typeof window !== 'undefined'
  ? window  // main thread: native window
  : (typeof self !== 'undefined'
    ? new Proxy(self, {
        get(target, prop: string | symbol) {
          if (prop === 'location') {
            // Web Workers don't have `location` but some code expects it.
            return {
              origin: '',
              href: '',
              hostname: '',
              port: '',
              protocol: '',
              pathname: '',
              search: '',
              hash: '',
            };
          }
          return Reflect.get(target, prop);
        },
      })
    : undefined)
) as typeof window;
