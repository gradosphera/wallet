/**
 * Polyfill for `window` in Web Worker context.
 *
 * @ton/crypto-primitives uses `window.crypto` directly, which is not available
 * in Web Workers (where `self` is the global object).
 *
 * This module is used via webpack ProvidePlugin to inject `window` variable
 * into every module in the bundle. In the main browser thread, `window` is
 * already a global — this module simply re-exports it. In workers, it returns
 * `self` so that `window.crypto.getRandomValues()` and `window.crypto.subtle`
 * work correctly.
 */

// In Web Worker context, `window` is not defined. Return `self` instead.
// This is used by webpack ProvidePlugin to inject `window` into every module.
export default (typeof self !== 'undefined' ? self : undefined) as typeof window;
