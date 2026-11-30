import "@testing-library/jest-dom/vitest";

// jsdom'da `matchMedia` yok; BlockNote'un arayüz kütüphanesi (Mantine) renk temasını onunla okur.
Object.defineProperty(window, "matchMedia", {
  writable: true,
  value: (query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
    addListener: () => undefined,
    removeListener: () => undefined,
    dispatchEvent: () => false,
  }),
});
