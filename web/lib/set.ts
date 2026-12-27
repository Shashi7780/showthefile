// The list of files in a fund. The contract stores only one fingerprint of the whole list, so every list is checked against it.
import { AbiCoder, keccak256 } from 'ethers';
export type Piece = { name: string; size: number; sha256: string };
export const LIST_FILE = 'mirror-files.json', WALLET_FILE = 'mirror-wallet.txt';
export const MAX_FILES = 64, MAX_BYTES = 8000;
const co = AbiCoder.defaultAbiCoder();
/** Letters, numbers, dot, dash, underscore. So a name can never point to another folder or website. */
export const goodName = (n: unknown): n is string => typeof n === 'string' && /^[A-Za-z0-9_-][A-Za-z0-9._-]{0,59}$/.test(n) && !n.includes('..') && !n.endsWith('.') && n !== LIST_FILE && n !== WALLET_FILE;
/** Why Primus could not check this file, or null if it can. */
export function whyNot(name: string, size: number): string | null {
  if (!goodName(name)) return 'Use only letters, numbers, dots, dashes and underscores in the name.';
  if (/\.(html?|xhtml|json)$/i.test(name)) return 'Web pages and JSON files cannot be checked reliably. Save it as .txt.';
  if (size < 1) return 'This file is empty.';
  if (size > MAX_BYTES) return 'Too big. The limit is 8,000 bytes, because Primus must read it in one go.';
  return null;
}
const leaf = (p: Piece, i: number) => keccak256(keccak256(co.encode(['uint256', 'string', 'bytes32'], [i, p.name, '0x' + p.sha256])));
const pair = (a: string, b: string) => keccak256(co.encode(['bytes32', 'bytes32'], BigInt(a) < BigInt(b) ? [a, b] : [b, a]));
export function tree(list: Piece[]) {
  const rows = [list.map(leaf)];
  while (rows.at(-1)!.length > 1) { const r = rows.at(-1)!; rows.push(r.flatMap((x, i) => i % 2 ? [] : [i + 1 < r.length ? pair(x, r[i + 1]) : x])); }
  return { root: rows.at(-1)![0], path(i: number) { const out: string[] = []; for (const r of rows.slice(0, -1)) { const s = r[i ^ 1]; if (s) out.push(s); i >>= 1; } return out; } };
}
/** A list from a website is untrusted: it counts only if it gives exactly the fund's fingerprint. */
export function readList(x: unknown, root: string, count: number): Piece[] | null {
  if (!Array.isArray(x) || x.length !== count || count > MAX_FILES) return null;
  const list = x.map(p => ({ name: p?.name, size: Number(p?.size), sha256: p?.sha256 })) as Piece[];
  if (list.some(p => !goodName(p.name) || !/^[0-9a-f]{64}$/.test(p.sha256) || !(p.size > 0 && p.size <= MAX_BYTES))) return null;
  if (new Set(list.map(p => p.name)).size !== list.length) return null;
  return tree(list).root === root ? list : null;
}
export const sha256hex = async (b: Uint8Array<ArrayBuffer>) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', b))].map(v => v.toString(16).padStart(2, '0')).join('');
/** The same rule as the contract: https, a plain host with a dot, then a folder ending in "/". */
export const goodBase = (b: unknown): b is string => typeof b === 'string' && b.length >= 12 && b.length <= 200 && /^https:\/\/[a-z0-9-]+(\.[a-z0-9-]+)+\/([A-Za-z0-9_~-]+(\.[A-Za-z0-9_~-]+)*\/)*$/.test(b);
/** Tidies what a person pastes: adds https and the last slash, drops index.html, lowers the host. */
export function tidyBase(t: string): string {
  let s = t.trim(); if (!s) return '';
  if (!/^[a-z]+:\/\//i.test(s)) s = 'https://' + s;
  s = s.replace(/[?#].*$/, '').replace(/\/(index\.html?|mirror-wallet\.txt|mirror-files\.json)$/i, '/');
  const m = s.match(/^([a-z]+:\/\/[^/]*)(.*)$/i); if (!m) return s;
  s = m[1].toLowerCase() + m[2]; return s.endsWith('/') ? s : s + '/';
}
