// Polyfill for `@ton/crypto-primitives` in Web Worker context.
// The original package uses `window.crypto` directly, which is not available
// in Web Workers (where `self` is the global object).
// This module patches the global `window` to point to `self` so that
// browser-specific code (like `window.crypto.getRandomValues`) works.

import * as Original from '@ton/crypto-primitives';

// In Web Worker context, `window` is not defined. Make it point to `self`
// so that `@ton/crypto-primitives` browser code (which uses `window.crypto`) works.
if (typeof self !== 'undefined' && typeof (globalThis as any).window === 'undefined') {
  Object.defineProperty(globalThis, 'window', {
    value: self,
    writable: false,
    configurable: true,
  });
}

export * from '@ton/crypto-primitives';
export default Original;
