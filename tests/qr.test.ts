import assert from 'node:assert/strict';
import { test } from 'node:test';
import { encodeQrMatrix, qrSvgDataUri, renderQrSvg } from '../src/lib/qr.ts';

const helloMatrix = [
  '111111101101001111111',
  '100000100110101000001',
  '101110100111101011101',
  '101110101001001011101',
  '101110101000101011101',
  '100000101011001000001',
  '111111101010101111111',
  '000000001111100000000',
  '100010111111011111001',
  '000111001011100101111',
  '101100101011001110010',
  '111001000100011010000',
  '001011100100111000110',
  '000000001110111001011',
  '111111101100110001010',
  '100000100001100100010',
  '101110101001001110101',
  '101110100001100001011',
  '101110100111001111000',
  '100000100100011000000',
  '111111101000111110101',
];

function matrixRows(text: string, options?: Parameters<typeof encodeQrMatrix>[1]): string[] {
  const matrix = encodeQrMatrix(text, options);
  return matrix.modules.map((row) => row.map((cell) => (cell ? '1' : '0')).join(''));
}

test('QR encoder produces the expected byte-mode version 1 matrix', () => {
  const matrix = encodeQrMatrix('HELLO', { ecc: 'M' });
  assert.equal(matrix.version, 1);
  assert.equal(matrix.size, 21);
  assert.deepEqual(matrixRows('HELLO', { ecc: 'M' }), helloMatrix);
});

test('QR encoder selects larger versions for long payloads and supports forced masks', () => {
  const short = encodeQrMatrix('https://example.org/#/assistenz?d=abc', { ecc: 'M' });
  assert.ok(short.version >= 2);
  const long = encodeQrMatrix('x'.repeat(1200), { ecc: 'M' });
  assert.ok(long.version > 20);
  assert.equal(long.size, long.version * 4 + 17);
  const forced = encodeQrMatrix('HELLO', { ecc: 'M', mask: 0 });
  assert.equal(forced.mask, 0);
  assert.equal(forced.modules[0][0], true);
  assert.throws(() => encodeQrMatrix('x'.repeat(3000), { ecc: 'M' }), /too large/);
  assert.throws(() => encodeQrMatrix('x'.repeat(100), { ecc: 'M', version: 1 }), /too large/);
});

test('QR SVG rendering produces standalone SVG and data URI output', () => {
  const svg = renderQrSvg('HELLO', { ecc: 'M', pixelSize: 300, label: 'Test' });
  assert.match(svg, /^<svg xmlns="http:\/\/www.w3.org\/2000\/svg"/);
  assert.match(svg, /aria-label="Test"/);
  assert.match(svg, /fill="#16241f"/);
  assert.match(svg, /width="300"/);
  const uri = qrSvgDataUri('HELLO', { ecc: 'M' });
  assert.ok(uri.startsWith('data:image/svg+xml;charset=utf-8,'));
});
