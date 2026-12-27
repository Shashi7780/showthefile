// Server only. Reads small files from websites that strangers name, so it refuses private networks, redirects and big answers.
import https from 'node:https';
import { lookup } from 'node:dns';
import { BlockList, isIP } from 'node:net';
import { createHash } from 'node:crypto';
import { getFund, getSites, type Fund, type Site } from './chain.ts';
import { LIST_FILE, goodBase, goodName, readList, WALLET_FILE, type Piece } from './set.ts';
import first from './first-set.json' with { type: 'json' };
const bad = new BlockList();
for (const [a, n] of [['0.0.0.0', 8], ['10.0.0.0', 8], ['100.64.0.0', 10], ['127.0.0.0', 8], ['169.254.0.0', 16], ['172.16.0.0', 12], ['192.0.0.0', 24], ['192.0.2.0', 24], ['192.88.99.0', 24], ['192.168.0.0', 16], ['198.18.0.0', 15], ['198.51.100.0', 24], ['203.0.113.0', 24], ['224.0.0.0', 4], ['240.0.0.0', 4]] as const) bad.addSubnet(a, n, 'ipv4');
/** Only ordinary public addresses. For IPv6 that is 2000::/3, without the ranges that can hide an IPv4 address. */
export function isPublic(ip: string) {
  if (isIP(ip) === 4) return !bad.check(ip, 'ipv4');
  if (isIP(ip) !== 6) return false;
  return /^[23][0-9a-f]{3}:/i.test(ip) && !/^(2002:|2001:0{0,4}:|2001:db8:)/i.test(ip);
}
/** The address is checked at the moment of connecting, so a name cannot change its mind in between. */
const safeLookup: any = (host: string, opt: any, cb: any) => lookup(host, { ...opt, all: true }, (e, all: any) => {
  if (e) return cb(e);
  const ok = all.filter((a: any) => isPublic(a.address));
  if (!ok.length || ok.length !== all.length) return cb(new Error('private address'));
  return opt?.all ? cb(null, ok) : cb(null, ok[0].address, ok[0].family);
});
export type Got = { status: number; body: Buffer };
export function getFile(base: string, name: string, max = 20_000): Promise<Got> {
  if (!goodBase(base) || (!goodName(name) && name !== LIST_FILE && name !== WALLET_FILE) || isIP(new URL(base).hostname)) return Promise.reject(new Error('address'));
  return new Promise((yes, no) => {
    const r = https.get(base + name, { lookup: safeLookup, timeout: 8000, headers: { 'User-Agent': 'ShowTheFile', 'Accept-Encoding': 'identity' } }, a => {
      const parts: Buffer[] = []; let n = 0;
      a.on('data', d => { n += d.length; if (n > max) { r.destroy(new Error('too big')); return; } parts.push(d); });
      a.on('end', () => yes({ status: a.statusCode ?? 0, body: Buffer.concat(parts) })); a.on('error', no);
    });
    const t = setTimeout(() => r.destroy(new Error('too slow')), 12_000);
    r.on('timeout', () => r.destroy(new Error('too slow'))); r.on('error', no); r.on('close', () => clearTimeout(t));
  });
}
export const sha = (b: Buffer) => createHash('sha256').update(b).digest('hex');

const lists = new Map<string, Piece[]>();
/** The fund's file list, from any of its websites. Checked against the fund, so it does not matter which one. */
export async function listOf(f: Fund, sites: { base: string }[]): Promise<Piece[] | null> {
  const known = lists.get(f.terms.root) ?? readList(first, f.terms.root, f.terms.pieces);
  if (known) return known;
  for (const s of sites.slice(0, 5)) try {
    const g = await getFile(s.base, LIST_FILE); if (g.status !== 200) continue;
    const l = readList(JSON.parse(g.body.toString('utf8')), f.terms.root, f.terms.pieces);
    if (l) { if (lists.size > 500) lists.clear(); lists.set(f.terms.root, l); return l; }
  } catch { /* try the next website */ }
  return null;
}
export type View = { fund: Fund; sites: Site[]; files: Piece[] | null };
const views = new Map<number, { at: number; v: Promise<View | null> }>();
export function getView(id: number, fresh = 5000): Promise<View | null> {
  const c = views.get(id); if (c && Date.now() - c.at < fresh) return c.v;
  const v = (async () => { const fund = await getFund(id); if (!fund) return null; const sites = await getSites(id); return { fund, sites, files: await listOf(fund, sites) }; })();
  if (views.size > 500) views.clear();
  views.set(id, { at: Date.now(), v }); v.catch(() => views.delete(id)); return v;
}
