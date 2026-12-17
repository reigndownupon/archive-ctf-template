import { deflateSync } from 'node:zlib';

// Five-column pixel lettering keeps the clip independent of system fonts.
const letters = {
  a:'01110/10001/10001/11111/10001/10001/10001', b:'11110/10001/10001/11110/10001/10001/11110',
  c:'01111/10000/10000/10000/10000/10000/01111', d:'11110/10001/10001/10001/10001/10001/11110',
  e:'11111/10000/10000/11110/10000/10000/11111', f:'11111/10000/10000/11110/10000/10000/10000',
  g:'01111/10000/10000/10111/10001/10001/01111', h:'10001/10001/10001/11111/10001/10001/10001',
  i:'11111/00100/00100/00100/00100/00100/11111', j:'00111/00010/00010/00010/00010/10010/01100',
  k:'10001/10010/10100/11000/10100/10010/10001', l:'10000/10000/10000/10000/10000/10000/11111',
  m:'10001/11011/10101/10101/10001/10001/10001', n:'10001/11001/11001/10101/10011/10011/10001',
  o:'01110/10001/10001/10001/10001/10001/01110', p:'11110/10001/10001/11110/10000/10000/10000',
  q:'01110/10001/10001/10001/10101/10010/01101', r:'11110/10001/10001/11110/10100/10010/10001',
  s:'01111/10000/10000/01110/00001/00001/11110', t:'11111/00100/00100/00100/00100/00100/00100',
  u:'10001/10001/10001/10001/10001/10001/01110', v:'10001/10001/10001/10001/10001/01010/00100',
  w:'10001/10001/10001/10101/10101/11011/10001', x:'10001/10001/01010/00100/01010/10001/10001',
  y:'10001/10001/01010/00100/00100/00100/00100', z:'11111/00001/00010/00100/01000/10000/11111',
};
const width = 256, height = 56, scale = 4, framesPerWord = 36;
function maskFor(word) {
  const mask = new Uint8Array(width * height);
  const start = Math.floor((width - (word.length * 6 - 1) * scale) / 2);
  for (const [index, letter] of [...word].entries()) {
    const rows = letters[letter].split('/');
    for (const [row, bits] of rows.entries()) {
      for (let col = 0; col < bits.length; col++) {
        if (bits[col] !== '1') continue;
        const left = start + (index * 6 + col) * scale;
        const top = (height - 7 * scale) / 2 + row * scale;
        for (let y = top; y < top + scale; y++) mask.fill(1, y * width + left, y * width + left + scale);
      }
    }
  }
  return mask;
}

const crcTable = Uint32Array.from({length:256}, (_, byte) => {
  let n = byte;
  for (let i = 0; i < 8; i++) n = (n & 1) ? (n >>> 1) ^ 0xedb88320 : n >>> 1;
  return n >>> 0;
});
function chunk(type, data) {
  const result = Buffer.alloc(12 + data.length);
  result.writeUInt32BE(data.length);
  result.write(type, 4, 4, 'ascii');
  data.copy(result, 8);
  let crc = 0xffffffff;
  for (const byte of result.subarray(4, -4)) crc = crcTable[(crc ^ byte) & 255] ^ (crc >>> 8);
  result.writeUInt32BE((crc ^ 0xffffffff) >>> 0, result.length - 4);
  return result;
}
function uints(...values) {
  const result = Buffer.alloc(values.length * 4);
  values.forEach((value, i) => result.writeUInt32BE(value, 4 * i));
  return result;
}

// Indexed PNG/APNG. Pixels inside and outside a letter move in opposite directions.
export function film(words, seed) {
  let state = seed;
  const dots = Uint8Array.from({length:width * height}, () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state >>> 31;
  });
  const output = [Buffer.from([137,80,78,71,13,10,26,10]),
    chunk('IHDR', Buffer.concat([uints(width, height), Buffer.from([1,3,0,0,0])])),
    chunk('PLTE', Buffer.from([77,87,80,181,191,178])),
    chunk('acTL', uints(words.length * framesPerWord, 0))];
  let sequence = 0;
  for (const [index, word] of words.entries()) {
    const mask = maskFor(word);
    for (let frame = 0; frame < framesPerWord; frame++) {
      const rows = Buffer.alloc((width / 8 + 1) * height);
      for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
          const offset = mask[y * width + x] ? frame : -frame;
          const dot = dots[y * width + ((x + width + offset) % width)];
          rows[y * (width / 8 + 1) + 1 + (x >> 3)] |= dot << (7 - (x & 7));
        }
      }
      output.push(chunk('fcTL', Buffer.concat([uints(sequence++, width, height, 0, 0), Buffer.from([0,1,0,12,0,0])])));
      const pixels = deflateSync(rows);
      output.push(index === 0 && frame === 0 ? chunk('IDAT', pixels) : chunk('fdAT', Buffer.concat([uints(sequence++), pixels])));
    }
  }
  output.push(chunk('IEND', Buffer.alloc(0)));
  return Buffer.concat(output);
}
