import '@testing-library/jest-dom/vitest'

// jsdom no implementa estos observadores (los usa border-beam): stubs mínimos.
for (const nombre of ['IntersectionObserver', 'ResizeObserver']) {
  if (typeof globalThis[nombre] === 'undefined') {
    globalThis[nombre] = class {
      observe() {}
      unobserve() {}
      disconnect() {}
      takeRecords() {
        return []
      }
    }
  }
}

// jsdom tampoco trae matchMedia (lo usa border-beam): stub que nunca coincide.
if (typeof window !== 'undefined' && typeof window.matchMedia !== 'function') {
  window.matchMedia = (consulta) => ({
    matches: false,
    media: consulta,
    addEventListener() {},
    removeEventListener() {},
    addListener() {},
    removeListener() {},
    dispatchEvent: () => false,
  })
}
