import { getCollection, type CollectionEntry } from 'astro:content';
import { paperHref } from './publications';

type Kind = 'paper' | 'education' | 'experience' | 'achievement';
const pages = { education: '/journey/', experience: '/journey/', achievement: '/achievements/' } as const;
const collections = { education: 'education', experience: 'experience', achievement: 'achievements' } as const;

/** Link for one target; unknown ids fail the build. */
async function resolve(entry: string, kind: Kind, id: string): Promise<string> {
  if (kind === 'paper') return paperHref(id);
  const ids = (await getCollection(collections[kind])).map((e) => e.id);
  if (!ids.includes(id)) throw new Error(`Log entry ${entry}: unknown ${kind} id "${id}" (see src/data/log.yaml)`);
  return `${pages[kind]}#${id}`;
}

export interface Segment { text: string; href?: string }

/** Splits text with inline links like "[HopFormer](paper:<id>)" or "[BUET](https://…)" into linked and plain parts. */
async function segments(entry: string, text: string): Promise<Segment[]> {
  const out: Segment[] = [];
  const re = /\[([^\]]+)\]\((?:(paper|education|experience|achievement):([^)\s]+)|(https:\/\/[^)\s]+))\)/g;
  let last = 0;
  for (const m of text.matchAll(re)) {
    if (m.index > last) out.push({ text: text.slice(last, m.index) });
    out.push({ text: m[1], href: m[4] ?? (await resolve(entry, m[2] as Kind, m[3])) });
    last = m.index + m[0].length;
  }
  if (last < text.length) out.push({ text: text.slice(last) });
  return out;
}

/** Log entries, newest first, with `parts` (full text) and `shortParts` (home page text)
 *  split into plain text and inline links. */
export async function logEntries() {
  const log = (await getCollection('log')).sort((a, b) => b.data.date.localeCompare(a.data.date));
  return Promise.all(
    log.map(async (n) => ({
      ...n,
      parts: await segments(n.id, n.data.text),
      shortParts: await segments(n.id, n.data.short ?? n.data.text),
    })),
  );
}
