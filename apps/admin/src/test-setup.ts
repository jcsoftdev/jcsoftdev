import '@testing-library/jest-dom';

class InertObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
}

class InertDataTransfer {
  private readonly added: File[] = [];
  readonly items = { add: (file: File) => this.added.push(file) };

  get files() {
    return this.added;
  }
}

globalThis.DataTransfer ??= InertDataTransfer as unknown as typeof DataTransfer;
globalThis.ResizeObserver ??= InertObserver;
Element.prototype.scrollIntoView ??= () => {};
Element.prototype.hasPointerCapture ??= () => false;
