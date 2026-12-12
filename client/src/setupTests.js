import "@testing-library/jest-dom/vitest";
import { beforeEach } from "vitest";

const storage = new Map();
const localStorageMock = {
  getItem(key) {
    const value = storage.get(String(key));
    return value === undefined ? null : value;
  },
  setItem(key, value) {
    storage.set(String(key), String(value));
  },
  removeItem(key) {
    storage.delete(String(key));
  },
  clear() {
    storage.clear();
  },
  key(index) {
    return Array.from(storage.keys())[index] ?? null;
  },
  get length() {
    return storage.size;
  },
};

Object.defineProperty(globalThis, "localStorage", {
  configurable: true,
  value: localStorageMock,
});

beforeEach(() => {
  localStorage.clear();
});
