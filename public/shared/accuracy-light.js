// Shared by classic browser scripts and the Worker. Display rounding is never
// an input. Invalid values, missing scores and a zero denominator mean ungraded.
(() => {
  'use strict';
  const scale = 10, green = 9, yellow = 8;
  function accuracyLight(correct, total) {
    if (!Number.isFinite(correct) || !Number.isFinite(total) ||
        total <= 0 || correct < 0 || correct > total) return 'gray';
    return correct * scale >= total * green ? 'green'
      : correct * scale >= total * yellow ? 'yellow' : 'red';
  }
  globalThis.MrxuAccuracy = Object.freeze({ accuracyLight, scale, green, yellow });
})();
