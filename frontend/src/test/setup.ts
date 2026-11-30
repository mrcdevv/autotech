import "@testing-library/jest-dom/vitest";

// Node 25+ defines its own global `localStorage`, which is `undefined` unless Node runs
// with `--localstorage-file`. That global shadows jsdom's Storage, so every test touching
// localStorage would crash. Install an in-memory Storage when that happens.
if (typeof globalThis.localStorage === "undefined" || globalThis.localStorage === null) {
  class MemoryStorage implements Storage {
    private store = new Map<string, string>();

    get length(): number {
      return this.store.size;
    }

    clear(): void {
      this.store.clear();
    }

    getItem(key: string): string | null {
      return this.store.has(key) ? (this.store.get(key) as string) : null;
    }

    key(index: number): string | null {
      return Array.from(this.store.keys())[index] ?? null;
    }

    removeItem(key: string): void {
      this.store.delete(key);
    }

    setItem(key: string, value: string): void {
      this.store.set(key, String(value));
    }
  }

  const storage = new MemoryStorage();
  Object.defineProperty(globalThis, "localStorage", { value: storage, configurable: true, writable: true });
  if (typeof window !== "undefined") {
    Object.defineProperty(window, "localStorage", { value: storage, configurable: true, writable: true });
  }
}
