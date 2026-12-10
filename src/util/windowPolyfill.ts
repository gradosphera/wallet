/**
 * Polyfill for `window` in Web Worker context.
 *
 * @ton/crypto-primitives uses `window.crypto` directly, which is not available
 * in Web Workers (where `self` is the global object).
 *
 * This module is used via webpack ProvidePlugin to inject `window` variable
 * into every module in the bundle. In the main browser thread, `window` is
 * already a global — this module simply re-exports it. In workers, it returns
 * a proxy around `self` that delegates all property access to `self`, but
 * provides `location` (which is absent in Web Workers).
 */

// In Web Worker context, `window` is not defined. Create a proxy around `self`
// that delegates all property access to `self` (providing `self.crypto`, etc.)
// and provides a mock `location` (which is absent in Web Workers).
export default (typeof self !== 'undefined' && typeof window === 'undefined'
  ? new Proxy(self, {
    get(target, prop: string | symbol) {
      if (prop === 'location') {
        // Web Workers don't have `location` but some code (e.g. iframe communication)
        // expects it. Provide a minimal mock that satisfies code like `window.location.origin`.
        return {
          get origin() { return (self as any).location?.origin ?? ''; },
          get href() { return (self as any).location?.href ?? ''; },
          get hostname() { return (self as any).location?.hostname ?? ''; },
          get port() { return (self as any).location?.port ?? ''; },
          get protocol() { return (self as any).location?.protocol ?? ''; },
          get pathname() { return (self as any).location?.pathname ?? ''; },
        };
      }
      // For all other properties, delegate to `self` (e.g. `self.crypto`)
      return Reflect.get(target, prop);
    },
  })
  : undefined) as typeof window | undefined;
