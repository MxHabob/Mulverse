// Minimal ISO/IEC 18004 Byte-mode QR Code SVG generator (Versions 1-10, EC Level L)
// Zero external dependencies, runs 100% locally in the browser for TOTP secrets.

const GF_EXP = new Uint8Array(512);
const GF_LOG = new Uint8Array(256);
{
  let x = 1;
  for (let i = 0; i < 255; i++) {
    GF_EXP[i] = x;
    GF_LOG[x] = i;
    x <<= 1;
    if (x & 0x100) x ^= 0x11d;
  }
  for (let i = 255; i < 512; i++) GF_EXP[i] = GF_EXP[i - 255]!;
}

function gfMul(a: number, b: number): number {
  if (a === 0 || b === 0) return 0;
  return GF_EXP[GF_LOG[a]! + GF_LOG[b]!]!;
}

function rsPoly(ecLen: number): number[] {
  let poly = [1];
  for (let i = 0; i < ecLen; i++) {
    const next = new Array<number>(poly.length + 1).fill(0);
    const factor = GF_EXP[i]!;
    for (let j = 0; j < poly.length; j++) {
      next[j]! ^= poly[j]!;
      next[j + 1]! ^= gfMul(poly[j]!, factor);
    }
    poly = next;
  }
  return poly;
}

function rsEncode(data: number[], ecLen: number): number[] {
  const gen = rsPoly(ecLen);
  const res = [...data, ...new Array<number>(ecLen).fill(0)];
  for (let i = 0; i < data.length; i++) {
    const coef = res[i]!;
    if (coef !== 0) {
      for (let j = 0; j < gen.length; j++) {
        res[i + j]! ^= gfMul(gen[j]!, coef);
      }
    }
  }
  return res.slice(data.length);
}

// Version specs for EC Level L: [totalCodewords, ecPerBlock, blocksG1, dataG1, blocksG2, dataG2, alignPos[]]
const VERSIONS: Array<
  [number, number, number, number, number, number, number[]]
> = [
  [26, 7, 1, 19, 0, 0, []],
  [44, 10, 1, 34, 0, 0, [6, 18]],
  [70, 15, 1, 55, 0, 0, [6, 22]],
  [100, 20, 1, 80, 0, 0, [6, 26]],
  [134, 26, 1, 108, 0, 0, [6, 30]],
  [172, 18, 2, 68, 0, 0, [6, 34]],
  [196, 20, 2, 78, 0, 0, [6, 22, 38]],
  [242, 24, 2, 97, 0, 0, [6, 24, 42]],
  [292, 30, 2, 116, 0, 0, [6, 26, 46]],
  [346, 18, 2, 68, 2, 69, [6, 28, 50]],
];

function encodeData(bytes: Uint8Array): {
  version: number;
  codewords: number[];
} {
  const len = bytes.length;
  let versionIdx = VERSIONS.findIndex(([, , b1, d1, b2, d2], idx) => {
    const cap = b1 * d1 + b2 * d2;
    const headerBits = 4 + (idx >= 9 ? 16 : 8);
    return len * 8 + headerBits <= cap * 8;
  });
  if (versionIdx === -1) {
    // fallback check explicitly
    for (let i = 0; i < VERSIONS.length; i++) {
      const [, , b1, d1, b2, d2] = VERSIONS[i]!;
      const cap = b1 * d1 + b2 * d2;
      const lenBits = i >= 9 ? 16 : 8;
      if (4 + lenBits + len * 8 <= cap * 8) {
        versionIdx = i;
        break;
      }
    }
  }
  if (versionIdx === -1) versionIdx = VERSIONS.length - 1;
  const version = versionIdx + 1;
  const [, ecLen, b1, d1, b2, d2] = VERSIONS[versionIdx]!;
  const totalData = b1 * d1 + b2 * d2;

  const bits: number[] = [];
  const pushBits = (val: number, n: number) => {
    for (let i = n - 1; i >= 0; i--) bits.push((val >> i) & 1);
  };
  pushBits(0b0100, 4); // Byte mode
  pushBits(len, version >= 10 ? 16 : 8);
  for (let i = 0; i < len; i++) pushBits(bytes[i]!, 8);
  for (let i = 0; i < 4 && bits.length < totalData * 8; i++) bits.push(0);
  while (bits.length % 8 !== 0) bits.push(0);

  const data: number[] = [];
  for (let i = 0; i < bits.length; i += 8) {
    let b = 0;
    for (let j = 0; j < 8; j++) b = (b << 1) | bits[i + j]!;
    data.push(b);
  }
  const pads = [0xec, 0x11];
  let padIdx = 0;
  while (data.length < totalData) {
    data.push(pads[padIdx % 2]!);
    padIdx++;
  }

  const dataBlocks: number[][] = [];
  const ecBlocks: number[][] = [];
  let offset = 0;
  for (let i = 0; i < b1; i++) {
    const block = data.slice(offset, offset + d1);
    offset += d1;
    dataBlocks.push(block);
    ecBlocks.push(rsEncode(block, ecLen));
  }
  for (let i = 0; i < b2; i++) {
    const block = data.slice(offset, offset + d2);
    offset += d2;
    dataBlocks.push(block);
    ecBlocks.push(rsEncode(block, ecLen));
  }

  const codewords: number[] = [];
  const maxData = Math.max(d1, d2);
  for (let i = 0; i < maxData; i++) {
    for (const block of dataBlocks)
      if (i < block.length) codewords.push(block[i]!);
  }
  for (let i = 0; i < ecLen; i++) {
    for (const block of ecBlocks)
      if (i < block.length) codewords.push(block[i]!);
  }
  return { version, codewords };
}

export function generateQrSvgPath(text: string): {
  size: number;
  path: string;
} {
  const bytes = new TextEncoder().encode(text);
  const { version, codewords } = encodeData(bytes);
  const size = version * 4 + 17;
  const grid: Array<Array<number | null>> = Array.from({ length: size }, () =>
    new Array<number | null>(size).fill(null),
  );
  const reserved: boolean[][] = Array.from({ length: size }, () =>
    new Array<boolean>(size).fill(false),
  );

  const setModule = (r: number, c: number, val: number, lock = true) => {
    if (r < 0 || c < 0 || r >= size || c >= size) return;
    grid[r]![c] = val;
    if (lock) reserved[r]![c] = true;
  };

  const placeFinder = (row: number, col: number) => {
    for (let r = -1; r <= 7; r++) {
      for (let c = -1; c <= 7; c++) {
        if (row + r < 0 || col + c < 0 || row + r >= size || col + c >= size)
          continue;
        const inOuter = r >= 0 && r <= 6 && c >= 0 && c <= 6;
        const isDark =
          inOuter &&
          (r === 0 ||
            r === 6 ||
            c === 0 ||
            c === 6 ||
            (r >= 2 && r <= 4 && c >= 2 && c <= 4));
        setModule(row + r, col + c, isDark ? 1 : 0);
      }
    }
  };

  placeFinder(0, 0);
  placeFinder(0, size - 7);
  placeFinder(size - 7, 0);

  const align = VERSIONS[version - 1]![6];
  for (const r of align) {
    for (const c of align) {
      if (reserved[r]![c]) continue;
      for (let dr = -2; dr <= 2; dr++) {
        for (let dc = -2; dc <= 2; dc++) {
          const dark =
            Math.abs(dr) === 2 || Math.abs(dc) === 2 || (dr === 0 && dc === 0);
          setModule(r + dr, c + dc, dark ? 1 : 0);
        }
      }
    }
  }

  for (let i = 8; i < size - 8; i++) {
    if (!reserved[6]![i]) setModule(6, i, i % 2 === 0 ? 1 : 0);
    if (!reserved[i]![6]) setModule(i, 6, i % 2 === 0 ? 1 : 0);
  }
  setModule(size - 8, 8, 1);

  // Reserve format info
  for (let i = 0; i < 9; i++) {
    if (i !== 6) {
      reserved[8]![i] = true;
      reserved[i]![8] = true;
    }
  }
  for (let i = 0; i < 8; i++) {
    reserved[8]![size - 1 - i] = true;
    reserved[size - 1 - i]![8] = true;
  }

  // Place data bits (mask 0: (r + c) % 2 === 0)
  const bitStream: number[] = [];
  for (const cw of codewords) {
    for (let b = 7; b >= 0; b--) bitStream.push((cw >> b) & 1);
  }
  let bitIdx = 0;
  let up = true;
  for (let col = size - 1; col >= 0; col -= 2) {
    if (col === 6) col--;
    for (let step = 0; step < size; step++) {
      const r = up ? size - 1 - step : step;
      for (let dc = 0; dc < 2; dc++) {
        const c = col - dc;
        if (c < 0 || reserved[r]![c]) continue;
        const rawBit = bitIdx < bitStream.length ? bitStream[bitIdx++]! : 0;
        const masked = (r + c) % 2 === 0 ? rawBit ^ 1 : rawBit;
        grid[r]![c] = masked;
      }
    }
    up = !up;
  }

  // Format info for EC Level L (01) + Mask 0 (000) -> 01000 -> BCH = 111011111000100
  const fmt = 0b111011111000100;
  for (let i = 0; i < 6; i++) {
    const bit = (fmt >> (14 - i)) & 1;
    grid[8]![i] = bit;
    grid[size - 1 - i]![8] = bit;
  }
  grid[8]![7] = (fmt >> 8) & 1;
  grid[8]![8] = (fmt >> 7) & 1;
  grid[7]![8] = (fmt >> 6) & 1;
  for (let i = 0; i < 6; i++) {
    grid[5 - i]![8] = (fmt >> (5 - i)) & 1;
  }
  for (let i = 0; i < 8; i++) {
    grid[8]![size - 8 + i] = (fmt >> (7 - i)) & 1;
  }

  let path = "";
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (grid[r]![c] === 1) path += `M${c},${r}h1v1h-1z`;
    }
  }
  return { size, path };
}
