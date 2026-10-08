// Environment setup for Node / tsx CLI testing
if (typeof (globalThis as any).localStorage === 'undefined') {
  const memStore: Record<string, string> = {};
  (globalThis as any).localStorage = {
    getItem: (key: string) => memStore[key] || null,
    setItem: (key: string, val: string) => {
      memStore[key] = String(val);
    },
    removeItem: (key: string) => {
      delete memStore[key];
    },
    clear: () => {
      Object.keys(memStore).forEach((k) => delete memStore[k]);
    },
    key: (i: number) => Object.keys(memStore)[i] || null,
    length: 0,
  };
}

if (typeof (globalThis as any).window === 'undefined') {
  (globalThis as any).window = {
    localStorage: (globalThis as any).localStorage,
    confirm: () => true,
  };
}
