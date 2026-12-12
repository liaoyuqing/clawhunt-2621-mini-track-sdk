import { describe, expect, it } from 'vitest';

import { uuidv4 } from '../src/uuid';

const UUID_V4_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

describe('uuidv4 entropy', () => {
  it('produces RFC 4122 version 4 UUIDs', () => {
    for (let i = 0; i < 200; i += 1) {
      expect(uuidv4()).toMatch(UUID_V4_RE);
    }
  });

  it('never repeats across a batch', () => {
    const seen = new Set<string>();
    for (let i = 0; i < 2000; i += 1) {
      seen.add(uuidv4());
    }
    expect(seen.size).toBe(2000);
  });

  it('draws from crypto.getRandomValues when the host provides it', () => {
    const descriptor = Object.getOwnPropertyDescriptor(globalThis, 'crypto');
    let calls = 0;
    const fake = {
      getRandomValues(array: Uint8Array) {
        calls += 1;
        for (let i = 0; i < array.length; i += 1) array[i] = (i * 37 + calls) & 0xff;
        return array;
      },
    };
    Object.defineProperty(globalThis, 'crypto', { configurable: true, value: fake });
    try {
      uuidv4();
      expect(calls).toBe(1);
    } finally {
      if (descriptor) Object.defineProperty(globalThis, 'crypto', descriptor);
      else Reflect.deleteProperty(globalThis, 'crypto');
    }
  });
});
