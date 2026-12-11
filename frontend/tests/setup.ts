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

// jsdom'da sayfa düzeni yok. BlockNote'un `@` öneri menüsü konumunu bu fonksiyonlarla hesaplar;
// testte konum önemsiz olduğundan boş değer döndüren yer tutucular yeterlidir.
document.elementFromPoint ??= () => null;
document.elementsFromPoint ??= () => [];
Range.prototype.getClientRects ??= () =>
  ({
    length: 0,
    item: () => null,
    [Symbol.iterator]: [][Symbol.iterator],
  }) as unknown as DOMRectList;
for (const target of [Element.prototype, Range.prototype]) {
  const original = target.getBoundingClientRect;
  target.getBoundingClientRect = function getBoundingClientRect(this: Element & Range) {
    const rect = original ? original.call(this) : new DOMRect();
    return Object.assign(rect, { toJSON: () => ({}) });
  };
}
