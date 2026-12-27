// A plain, uncompressed zip, so the files come out exactly as they went in.
const T = Uint32Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc = (b: Uint8Array) => { let c = 0xffffffff; for (const x of b) c = T[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
export function zip(files: { name: string; data: Uint8Array }[]): Uint8Array<ArrayBuffer> {
  const e = new TextEncoder(), parts: Uint8Array[] = [], dir: Uint8Array[] = []; let at = 0;
  const num = (l: [number, 2 | 4][]) => { const b = new Uint8Array(l.reduce((s, x) => s + x[1], 0)), v = new DataView(b.buffer); let o = 0; for (const [n, w] of l) { w === 2 ? v.setUint16(o, n, true) : v.setUint32(o, n, true); o += w; } return b; };
  for (const f of files) {
    const n = e.encode(f.name), c = crc(f.data), s = f.data.length, same: [number, 2 | 4][] = [[20, 2], [0x800, 2], [0, 2], [0, 2], [0x21, 2], [c, 4], [s, 4], [s, 4], [n.length, 2], [0, 2]];
    const h = num([[0x04034b50, 4], ...same]); parts.push(h, n, f.data);
    dir.push(num([[0x02014b50, 4], [20, 2], ...same, [0, 2], [0, 2], [0, 2], [0, 4], [at, 4]]), n); at += h.length + n.length + s;
  }
  const size = dir.reduce((s, x) => s + x.length, 0), all = [...parts, ...dir, num([[0x06054b50, 4], [0, 2], [0, 2], [files.length, 2], [files.length, 2], [size, 4], [at, 4], [0, 2]])];
  const out = new Uint8Array(all.reduce((s, x) => s + x.length, 0)); let o = 0; for (const x of all) { out.set(x, o); o += x.length; } return out;
}
export function save(name: string, data: Uint8Array<ArrayBuffer>) {
  const u = URL.createObjectURL(new Blob([data], { type: 'application/zip' })), a = document.createElement('a'); a.href = u; a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(u), 5000);
}
