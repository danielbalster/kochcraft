export type QrErrorCorrection = 'L' | 'M';

export interface QrMatrixOptions {
  ecc?: QrErrorCorrection;
  version?: number;
  mask?: number;
}

export interface QrSvgOptions extends QrMatrixOptions {
  border?: number;
  dark?: string;
  light?: string;
  pixelSize?: number;
  label?: string;
}

export interface QrMatrix {
  size: number;
  version: number;
  ecc: QrErrorCorrection;
  mask: number;
  modules: boolean[][];
}

const ECC_CODEWORDS_PER_BLOCK: Record<QrErrorCorrection, number[]> = {
  L: [-1, 7, 10, 15, 20, 26, 18, 20, 24, 30, 18, 20, 24, 26, 30, 22, 24, 28, 30, 28, 28, 28, 28, 30, 30, 26, 28, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30],
  M: [-1, 10, 16, 26, 18, 24, 16, 18, 22, 22, 26, 30, 22, 22, 24, 24, 28, 28, 26, 26, 26, 26, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28],
};

const NUM_ERROR_CORRECTION_BLOCKS: Record<QrErrorCorrection, number[]> = {
  L: [-1, 1, 1, 1, 1, 1, 2, 2, 2, 2, 4, 4, 4, 4, 4, 6, 6, 6, 6, 7, 8, 8, 9, 9, 10, 12, 12, 12, 13, 14, 15, 16, 17, 18, 19, 19, 20, 21, 22, 24, 25],
  M: [-1, 1, 1, 1, 2, 2, 4, 4, 4, 5, 5, 5, 8, 9, 9, 10, 10, 11, 13, 14, 16, 17, 17, 18, 20, 21, 23, 25, 26, 28, 29, 31, 33, 35, 37, 38, 40, 43, 45, 47, 49],
};

const ALIGNMENT_POSITIONS: number[][] = [
  [],
  [6, 18],
  [6, 22],
  [6, 26],
  [6, 30],
  [6, 34],
  [6, 22, 38],
  [6, 24, 42],
  [6, 26, 46],
  [6, 28, 50],
  [6, 30, 54],
  [6, 32, 58],
  [6, 34, 62],
  [6, 26, 46, 66],
  [6, 26, 48, 70],
  [6, 26, 50, 74],
  [6, 30, 54, 78],
  [6, 30, 56, 82],
  [6, 30, 58, 86],
  [6, 34, 62, 90],
  [6, 28, 50, 72, 94],
  [6, 26, 50, 74, 98],
  [6, 30, 54, 78, 102],
  [6, 28, 54, 80, 106],
  [6, 32, 58, 84, 110],
  [6, 30, 58, 86, 114],
  [6, 34, 62, 90, 118],
  [6, 26, 50, 74, 98, 122],
  [6, 30, 54, 78, 102, 126],
  [6, 26, 52, 78, 104, 130],
  [6, 30, 56, 82, 108, 134],
  [6, 34, 60, 86, 112, 138],
  [6, 30, 58, 86, 114, 142],
  [6, 34, 62, 90, 118, 146],
  [6, 30, 54, 78, 102, 126, 150],
  [6, 24, 50, 76, 102, 128, 154],
  [6, 28, 54, 80, 106, 132, 158],
  [6, 32, 58, 84, 110, 136, 162],
  [6, 26, 54, 82, 110, 138, 166],
  [6, 30, 58, 86, 114, 142, 170],
];

const FORMAT_ECC_BITS: Record<QrErrorCorrection, number> = { L: 1, M: 0 };

function getBit(value: number, index: number): boolean {
  return ((value >>> index) & 1) !== 0;
}

function getNumRawDataModules(version: number): number {
  let result = (16 * version + 128) * version + 64;
  if (version >= 2) {
    const numAlign = Math.floor(version / 7) + 2;
    result -= (25 * numAlign - 10) * numAlign - 55;
    if (version >= 7) result -= 36;
  }
  return result;
}

function getNumDataCodewords(version: number, ecc: QrErrorCorrection): number {
  return (
    Math.floor(getNumRawDataModules(version) / 8) -
    ECC_CODEWORDS_PER_BLOCK[ecc][version] * NUM_ERROR_CORRECTION_BLOCKS[ecc][version]
  );
}

function utf8Bytes(text: string): number[] {
  return Array.from(new TextEncoder().encode(text));
}

function chooseVersion(byteLength: number, ecc: QrErrorCorrection): number {
  for (let version = 1; version <= 40; version += 1) {
    const countBits = version <= 9 ? 8 : 16;
    const neededBits = 4 + countBits + byteLength * 8;
    if (neededBits <= getNumDataCodewords(version, ecc) * 8) return version;
  }
  throw new Error('QR code payload is too large');
}

class BitBuffer {
  readonly bits: number[] = [];

  append(value: number, length: number): void {
    for (let i = length - 1; i >= 0; i -= 1) {
      this.bits.push((value >>> i) & 1);
    }
  }
}

function buildDataCodewords(bytes: number[], version: number, ecc: QrErrorCorrection): number[] {
  const capacityBits = getNumDataCodewords(version, ecc) * 8;
  const buffer = new BitBuffer();
  buffer.append(0b0100, 4);
  buffer.append(bytes.length, version <= 9 ? 8 : 16);
  for (const byte of bytes) buffer.append(byte, 8);
  buffer.append(0, Math.min(4, capacityBits - buffer.bits.length));
  while (buffer.bits.length % 8 !== 0) buffer.bits.push(0);
  const codewords: number[] = [];
  for (let i = 0; i < buffer.bits.length; i += 8) {
    let value = 0;
    for (let j = 0; j < 8; j += 1) value = (value << 1) | buffer.bits[i + j];
    codewords.push(value);
  }
  for (let pad = 0xec; codewords.length < capacityBits / 8; pad ^= 0xec ^ 0x11) {
    codewords.push(pad);
  }
  return codewords;
}

function rsMultiply(x: number, y: number): number {
  let z = 0;
  for (let i = 7; i >= 0; i -= 1) {
    z = (z << 1) ^ ((z >>> 7) * 0x11d);
    z ^= ((y >>> i) & 1) * x;
  }
  return z;
}

function rsDivisor(degree: number): number[] {
  const result = new Array<number>(degree).fill(0);
  result[degree - 1] = 1;
  let root = 1;
  for (let i = 0; i < degree; i += 1) {
    for (let j = 0; j < result.length; j += 1) {
      result[j] = rsMultiply(result[j], root);
      if (j + 1 < result.length) result[j] ^= result[j + 1];
    }
    root = rsMultiply(root, 0x02);
  }
  return result;
}

function rsRemainder(data: number[], divisor: number[]): number[] {
  const result = new Array<number>(divisor.length).fill(0);
  for (const byte of data) {
    const factor = byte ^ (result.shift() ?? 0);
    result.push(0);
    for (let i = 0; i < divisor.length; i += 1) {
      result[i] ^= rsMultiply(divisor[i], factor);
    }
  }
  return result;
}

function addEccAndInterleave(data: number[], version: number, ecc: QrErrorCorrection): number[] {
  const numBlocks = NUM_ERROR_CORRECTION_BLOCKS[ecc][version];
  const blockEccLen = ECC_CODEWORDS_PER_BLOCK[ecc][version];
  const rawCodewords = Math.floor(getNumRawDataModules(version) / 8);
  const numShortBlocks = numBlocks - (rawCodewords % numBlocks);
  const shortBlockLen = Math.floor(rawCodewords / numBlocks);
  const divisor = rsDivisor(blockEccLen);
  const blocks: number[][] = [];
  let offset = 0;
  for (let i = 0; i < numBlocks; i += 1) {
    const dataLen = shortBlockLen - blockEccLen + (i < numShortBlocks ? 0 : 1);
    const block = data.slice(offset, offset + dataLen);
    offset += dataLen;
    const eccBytes = rsRemainder(block, divisor);
    if (i < numShortBlocks) block.push(0);
    blocks.push([...block, ...eccBytes]);
  }
  const result: number[] = [];
  for (let i = 0; i < blocks[0].length; i += 1) {
    for (let j = 0; j < blocks.length; j += 1) {
      if (i !== shortBlockLen - blockEccLen || j >= numShortBlocks) {
        result.push(blocks[j][i]);
      }
    }
  }
  return result;
}

class MatrixBuilder {
  readonly version: number;
  readonly ecc: QrErrorCorrection;
  readonly size: number;
  readonly modules: boolean[][];
  readonly isFunction: boolean[][];

  constructor(version: number, ecc: QrErrorCorrection) {
    this.version = version;
    this.ecc = ecc;
    this.size = version * 4 + 17;
    this.modules = Array.from({ length: this.size }, () => new Array<boolean>(this.size).fill(false));
    this.isFunction = Array.from({ length: this.size }, () => new Array<boolean>(this.size).fill(false));
  }

  setFunction(x: number, y: number, dark: boolean): void {
    if (x < 0 || y < 0 || x >= this.size || y >= this.size) return;
    this.modules[y][x] = dark;
    this.isFunction[y][x] = true;
  }

  drawFunctionPatterns(): void {
    for (let i = 0; i < this.size; i += 1) {
      this.setFunction(6, i, i % 2 === 0);
      this.setFunction(i, 6, i % 2 === 0);
    }
    this.drawFinder(3, 3);
    this.drawFinder(this.size - 4, 3);
    this.drawFinder(3, this.size - 4);
    const positions = ALIGNMENT_POSITIONS[this.version - 1];
    const last = positions.length - 1;
    for (let i = 0; i < positions.length; i += 1) {
      for (let j = 0; j < positions.length; j += 1) {
        if (i === 0 && j === 0) continue;
        if (i === 0 && j === last) continue;
        if (i === last && j === 0) continue;
        this.drawAlignment(positions[i], positions[j]);
      }
    }
    this.drawFormatBits(0);
    this.drawVersion();
  }

  drawFinder(cx: number, cy: number): void {
    for (let dy = -4; dy <= 4; dy += 1) {
      for (let dx = -4; dx <= 4; dx += 1) {
        const dist = Math.max(Math.abs(dx), Math.abs(dy));
        this.setFunction(cx + dx, cy + dy, dist !== 2 && dist !== 4);
      }
    }
  }

  drawAlignment(cx: number, cy: number): void {
    for (let dy = -2; dy <= 2; dy += 1) {
      for (let dx = -2; dx <= 2; dx += 1) {
        this.setFunction(cx + dx, cy + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
      }
    }
  }

  drawFormatBits(mask: number): void {
    const data = (FORMAT_ECC_BITS[this.ecc] << 3) | mask;
    let rem = data;
    for (let i = 0; i < 10; i += 1) {
      rem = (rem << 1) ^ ((rem >>> 9) * 0x537);
    }
    const bits = ((data << 10) | rem) ^ 0x5412;
    for (let i = 0; i <= 5; i += 1) this.setFunction(8, i, getBit(bits, i));
    this.setFunction(8, 7, getBit(bits, 6));
    this.setFunction(8, 8, getBit(bits, 7));
    this.setFunction(7, 8, getBit(bits, 8));
    for (let i = 9; i < 15; i += 1) this.setFunction(14 - i, 8, getBit(bits, i));
    for (let i = 0; i < 8; i += 1) this.setFunction(this.size - 1 - i, 8, getBit(bits, i));
    for (let i = 8; i < 15; i += 1) this.setFunction(8, this.size - 15 + i, getBit(bits, i));
    this.setFunction(8, this.size - 8, true);
  }

  drawVersion(): void {
    if (this.version < 7) return;
    let rem = this.version;
    for (let i = 0; i < 12; i += 1) {
      rem = (rem << 1) ^ ((rem >>> 11) * 0x1f25);
    }
    const bits = (this.version << 12) | rem;
    for (let i = 0; i < 18; i += 1) {
      const bit = getBit(bits, i);
      const a = this.size - 11 + (i % 3);
      const b = Math.floor(i / 3);
      this.setFunction(a, b, bit);
      this.setFunction(b, a, bit);
    }
  }

  drawCodewords(codewords: number[]): void {
    let bitIndex = 0;
    const totalBits = codewords.length * 8;
    for (let right = this.size - 1; right >= 1; right -= 2) {
      if (right === 6) right = 5;
      for (let vert = 0; vert < this.size; vert += 1) {
        for (let j = 0; j < 2; j += 1) {
          const x = right - j;
          const upward = ((right + 1) & 2) === 0;
          const y = upward ? this.size - 1 - vert : vert;
          if (!this.isFunction[y][x]) {
            let dark = false;
            if (bitIndex < totalBits) {
              dark = getBit(codewords[bitIndex >>> 3], 7 - (bitIndex & 7));
              bitIndex += 1;
            }
            this.modules[y][x] = dark;
          }
        }
      }
    }
  }

  applyMask(mask: number): void {
    for (let y = 0; y < this.size; y += 1) {
      for (let x = 0; x < this.size; x += 1) {
        if (this.isFunction[y][x]) continue;
        let invert = false;
        switch (mask) {
          case 0:
            invert = (x + y) % 2 === 0;
            break;
          case 1:
            invert = y % 2 === 0;
            break;
          case 2:
            invert = x % 3 === 0;
            break;
          case 3:
            invert = (x + y) % 3 === 0;
            break;
          case 4:
            invert = (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0;
            break;
          case 5:
            invert = ((x * y) % 2) + ((x * y) % 3) === 0;
            break;
          case 6:
            invert = (((x * y) % 2) + ((x * y) % 3)) % 2 === 0;
            break;
          default:
            invert = (((x + y) % 2) + ((x * y) % 3)) % 2 === 0;
            break;
        }
        if (invert) this.modules[y][x] = !this.modules[y][x];
      }
    }
  }

  cloneModules(source: boolean[][]): boolean[][] {
    return source.map((row) => [...row]);
  }

  penaltyScore(): number {
    const size = this.size;
    let result = 0;
    const modules = this.modules;

    const scanLine = (get: (index: number) => boolean): void => {
      let runColor = false;
      let runLength = 0;
      let lastBits = 0;
      for (let i = 0; i < size; i += 1) {
        const current = get(i);
        if (i === 0) {
          runColor = current;
          runLength = 1;
        } else if (current === runColor) {
          runLength += 1;
          if (runLength === 5) {
            result += 3;
          } else if (runLength > 5) {
            result += 1;
          }
        } else {
          runColor = current;
          runLength = 1;
        }
        lastBits = ((lastBits << 1) | (current ? 1 : 0)) & 0x7ff;
        if (i >= 10) {
          if (lastBits === 0x05d || lastBits === 0x5d0) result += 40;
        }
      }
    };

    for (let y = 0; y < size; y += 1) scanLine((x) => modules[y][x]);
    for (let x = 0; x < size; x += 1) scanLine((y) => modules[y][x]);

    for (let y = 0; y < size - 1; y += 1) {
      for (let x = 0; x < size - 1; x += 1) {
        const color = modules[y][x];
        if (
          color === modules[y][x + 1] &&
          color === modules[y + 1][x] &&
          color === modules[y + 1][x + 1]
        ) {
          result += 3;
        }
      }
    }

    let dark = 0;
    for (let y = 0; y < size; y += 1) {
      for (let x = 0; x < size; x += 1) {
        if (modules[y][x]) dark += 1;
      }
    }
    const total = size * size;
    const deviation = Math.abs(dark * 100 - total * 50) / total;
    result += Math.floor(deviation / 5) * 10;
    return result;
  }
}

export function encodeQrMatrix(text: string, options: QrMatrixOptions = {}): QrMatrix {
  const ecc = options.ecc ?? 'M';
  const bytes = utf8Bytes(text);
  const version = options.version ?? chooseVersion(bytes.length, ecc);
  if (version < 1 || version > 40) throw new Error('QR version out of range');
  const countBits = version <= 9 ? 8 : 16;
  if (4 + countBits + bytes.length * 8 > getNumDataCodewords(version, ecc) * 8) {
    throw new Error('QR code payload is too large for requested version');
  }
  const data = buildDataCodewords(bytes, version, ecc);
  const codewords = addEccAndInterleave(data, version, ecc);
  const builder = new MatrixBuilder(version, ecc);
  builder.drawFunctionPatterns();
  builder.drawCodewords(codewords);
  const baseModules = builder.cloneModules(builder.modules);

  let bestMask = 0;
  let bestScore = Number.POSITIVE_INFINITY;
  let bestModules = baseModules;
  const masks = options.mask !== undefined ? [options.mask] : [0, 1, 2, 3, 4, 5, 6, 7];
  for (const mask of masks) {
    builder.modules.splice(0, builder.modules.length, ...builder.cloneModules(baseModules));
    builder.applyMask(mask);
    builder.drawFormatBits(mask);
    const score = builder.penaltyScore();
    if (score < bestScore) {
      bestScore = score;
      bestMask = mask;
      bestModules = builder.cloneModules(builder.modules);
    }
  }

  return {
    size: builder.size,
    version,
    ecc,
    mask: options.mask ?? bestMask,
    modules: bestModules,
  };
}

export function renderQrSvg(text: string, options: QrSvgOptions = {}): string {
  let matrix: QrMatrix;
  try {
    matrix = encodeQrMatrix(text, options);
  } catch (error) {
    if (!options.ecc && !options.version) {
      matrix = encodeQrMatrix(text, { ...options, ecc: 'L' });
    } else {
      throw error;
    }
  }
  const border = options.border ?? 4;
  const dark = options.dark ?? '#16241f';
  const light = options.light ?? '#ffffff';
  const pixelSize = options.pixelSize ?? 320;
  const dimension = matrix.size + border * 2;
  const parts: string[] = [];
  for (let y = 0; y < matrix.size; y += 1) {
    for (let x = 0; x < matrix.size; x += 1) {
      if (matrix.modules[y][x]) {
        parts.push(`M${x + border} ${y + border}h1v1h-1z`);
      }
    }
  }
  const label = options.label ?? 'QR-Code';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${dimension} ${dimension}" width="${pixelSize}" height="${pixelSize}" shape-rendering="crispEdges" role="img" aria-label="${label}"><rect width="${dimension}" height="${dimension}" fill="${light}"/><path d="${parts.join('')}" fill="${dark}"/></svg>`;
}

export function qrSvgDataUri(text: string, options: QrSvgOptions = {}): string {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(renderQrSvg(text, options))}`;
}
