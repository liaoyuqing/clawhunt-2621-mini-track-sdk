const HEX = '0123456789abcdef';

/**
 * RFC 4122 version 4 UUID built from Math.random only.
 * No device identifier, no storage read, no platform-specific API.
 */
export function uuidv4(): string {
  let out = '';
  for (let i = 0; i < 36; i += 1) {
    if (i === 8 || i === 13 || i === 18 || i === 23) out += '-';
    else if (i === 14) out += '4';
    else if (i === 19) out += HEX[8 + Math.floor(Math.random() * 4)];
    else out += HEX[Math.floor(Math.random() * 16)];
  }
  return out;
}
