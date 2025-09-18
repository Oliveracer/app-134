// Polyfill for import.meta in web environment
if (typeof globalThis !== 'undefined' && !globalThis.import) {
  globalThis.import = {
    meta: {
      url: typeof window !== 'undefined' ? window.location.href : '',
      env: process.env || {}
    }
  };
}

module.exports = {
  meta: {
    url: typeof window !== 'undefined' ? window.location.href : '',
    env: process.env || {}
  }
};