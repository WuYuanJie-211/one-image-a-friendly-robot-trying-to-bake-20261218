import { chmodSync, mkdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const MAX_BYTES = 1048576;
const EXPECTED_WIDTH = 1024;
const EXPECTED_HEIGHT = 1024;
const PNG_SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];

function fail(message: string): never {
  throw new Error(message);
}

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(buf: Buffer, start: number, end: number): number {
  let crc = 0xffffffff;
  for (let i = start; i < end; i++) {
    crc = CRC_TABLE[(crc ^ buf[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function validatePng(data: Buffer): void {
  if (data.length === 0) fail("entry.png is empty");
  if (data.length > MAX_BYTES) {
    fail(`entry.png is ${data.length} bytes, limit is ${MAX_BYTES}`);
  }
  if (data.length < PNG_SIGNATURE.length) fail("entry.png is too short for a PNG signature");
  for (let i = 0; i < PNG_SIGNATURE.length; i++) {
    if (data[i] !== PNG_SIGNATURE[i]) fail(`PNG signature mismatch at byte ${i}`);
  }

  let offset = PNG_SIGNATURE.length;
  let chunkIndex = 0;
  let sawIend = false;
  let sawIdat = false;

  while (offset < data.length) {
    if (offset + 8 > data.length) fail(`truncated chunk header at offset ${offset}`);
    const length = data.readUInt32BE(offset);
    const type = data.toString("ascii", offset + 4, offset + 8);
    const dataStart = offset + 8;
    const dataEnd = dataStart + length;
    const crcEnd = dataEnd + 4;
    if (crcEnd > data.length) {
      fail(`chunk ${type} at offset ${offset} overruns file (needs ${crcEnd}, has ${data.length})`);
    }
    const storedCrc = data.readUInt32BE(dataEnd);
    const computedCrc = crc32(data, offset + 4, dataEnd);
    if (storedCrc !== computedCrc) {
      fail(`CRC mismatch in chunk ${type} at offset ${offset}`);
    }
    if (type === "IDAT") sawIdat = true;

    if (chunkIndex === 0) {
      if (type !== "IHDR") fail(`first chunk must be IHDR, got ${type}`);
      if (length !== 13) fail(`IHDR length must be 13, got ${length}`);
      const width = data.readUInt32BE(dataStart);
      const height = data.readUInt32BE(dataStart + 4);
      if (width !== EXPECTED_WIDTH || height !== EXPECTED_HEIGHT) {
        fail(`IHDR dimensions must be ${EXPECTED_WIDTH}x${EXPECTED_HEIGHT}, got ${width}x${height}`);
      }
      const bitDepth = data[dataStart + 8];
      const colorType = data[dataStart + 9];
      const compression = data[dataStart + 10];
      const filterMethod = data[dataStart + 11];
      const interlace = data[dataStart + 12];
      if (bitDepth !== 8) fail(`IHDR bit depth must be 8, got ${bitDepth}`);
      if (colorType !== 2 && colorType !== 3 && colorType !== 6) {
        fail(`IHDR color type must be 2, 3 or 6, got ${colorType}`);
      }
      if (compression !== 0) fail(`IHDR compression must be 0, got ${compression}`);
      if (filterMethod !== 0) fail(`IHDR filter method must be 0, got ${filterMethod}`);
      if (interlace !== 0) fail(`IHDR interlace must be 0 (non-interlaced), got ${interlace}`);
    }

    offset = crcEnd;
    chunkIndex++;

    if (type === "IEND") {
      if (length !== 0) fail(`IEND length must be 0, got ${length}`);
      if (offset !== data.length) {
        fail(`trailing bytes after IEND: IEND ends at ${offset}, file is ${data.length} bytes`);
      }
      sawIend = true;
      break;
    }
  }

  if (!sawIend) fail("PNG chunk stream ended without IEND");
  if (!sawIdat) fail("PNG chunk stream contains no IDAT chunk");
  if (chunkIndex < 3) fail("PNG must contain at least IHDR, IDAT and IEND chunks");
}

function main(): void {
  const repoRoot = dirname(fileURLToPath(import.meta.url));
  const sourcePath = join(repoRoot, "assets", "entry.png");
  const data = readFileSync(sourcePath);

  validatePng(data);

  const outPath = process.env.ENTRY_OUT ? resolve(process.env.ENTRY_OUT) : "/output/entry.png";
  mkdirSync(dirname(outPath), { recursive: true });
  writeFileSync(outPath, data);
  chmodSync(outPath, 0o644);

  const written = readFileSync(outPath);
  validatePng(written);
  if (written.length !== data.length || !written.equals(data)) {
    fail("read-back mismatch: output bytes differ from assets/entry.png");
  }
  const outStat = statSync(outPath);
  if (outStat.size !== data.length) {
    fail(`output size must be ${data.length} bytes, got ${outStat.size}`);
  }
  const mode = outStat.mode & 0o777;
  if (mode !== 0o644) fail(`output mode must be 0644, got 0${mode.toString(8)}`);

  console.log(`wrote ${outPath} (${data.length} bytes, ${EXPECTED_WIDTH}x${EXPECTED_HEIGHT})`);
}

main();
