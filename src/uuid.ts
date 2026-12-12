const HEX = '0123456789abcdef';

type CryptoSource = { getRandomValues?: (array: Uint8Array) => Uint8Array };

/** Monotonic counter mixed into the fallback seed so two calls cannot share a seed. */
let fallbackCounter = 0;

/**
 * Cryptographically secure bytes when the host offers them: the standard
 * `crypto.getRandomValues`, or the mini-program `wx.getRandomValues`. Both are
 * pure random-number sources: no device identifier is read and nothing is stored.
 * Returns null when neither exists, so the caller can fall back explicitly.
 */
function secureBytes(length: number): Uint8Array | null {
  const bytes = new Uint8Array(length);
  const host = globalThis as unknown as {
    crypto?: CryptoSource;
    wx?: { getRandomValues?: (options: { length: number }) => ArrayBuffer | Uint8Array };
  };

  try {
    const webCrypto = host.crypto;
    if (webCrypto && typeof webCrypto.getRandomValues === 'function') {
      webCrypto.getRandomValues(bytes);
      return bytes;
    }
  } catch {
    /* fall through to the next source */
  }

  try {
    const wxApi = host.wx;
    if (wxApi && typeof wxApi.getRandomValues === 'function') {
      const out = wxApi.getRandomValues({ length });
      if (out instanceof Uint8Array) return out.slice(0, length);
      if (out instanceof ArrayBuffer) return new Uint8Array(out.slice(0, length));
    }
  } catch {
    /* fall through to the fallback */
  }

  return null;
}

/**
 * Last-resort entropy: time plus a process counter plus Math.random, mixed with
 * xorshift32 so the bytes are not a naive concatenation. This path exists only
 * for hosts without any CSPRNG; it still yields version/variant-correct UUIDs.
 */
function fallbackBytes(length: number): Uint8Array {
  const out = new Uint8Array(length);
  let mix = (Date.now() ^ Math.imul(fallbackCounter, 0x9e3779b9)) >>> 0;
  fallbackCounter += 1;
  for (let i = 0; i < length; i += 1) {
    mix = (mix ^ Math.floor(Math.random() * 0x100000000)) >>> 0;
    mix = Math.imul(mix ^ (mix >>> 15), 0x2545f491) >>> 0;
    mix = (mix ^ (mix >>> 13)) >>> 0;
    out[i] = mix & 0xff;
  }
  return out;
}

/**
 * RFC 4122 version 4 UUID. Entropy comes from a CSPRNG when available (crypto or
 * wx.getRandomValues) and from a mixed fallback otherwise. No device identifier,
 * no storage read, no platform-specific identity API is used anywhere.
 */
export function uuidv4(): string {
  const bytes = secureBytes(16) ?? fallbackBytes(16);
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  let out = '';
  for (let i = 0; i < 16; i += 1) {
    if (i === 4 || i === 6 || i === 8 || i === 10) out += '-';
    out += HEX[bytes[i] >> 4] + HEX[bytes[i] & 0x0f];
  }
  return out;
}
