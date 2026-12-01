import { getCollection, type CollectionEntry } from 'astro:content';
import { paperHref } from './publications';

/** Where a log entry links: its paper, education, experience or achievement. Unknown ids fail the build. */
export async function logHref(n: CollectionEntry<'log'>): Promise<string | undefined> {
  const { paper, education, experience, achievement } = n.data;
  if (paper) return paperHref(paper);
  const targets = [
    ['education', education, '/journey/'],
    ['experience', experience, '/journey/'],
    ['achievements', achievement, '/achievements/'],
  ] as const;
  for (const [collection, id, page] of targets) {
    if (!id) continue;
    const ids = (await getCollection(collection)).map((e) => e.id);
    if (!ids.includes(id)) throw new Error(`Log entry ${n.id}: unknown ${collection} id "${id}" (see src/data/log.yaml)`);
    return `${page}#${id}`;
  }
  return undefined;
}

/** Log entries, newest first, each with its link. */
export async function logEntries() {
  const log = (await getCollection('log')).sort((a, b) => b.data.date.localeCompare(a.data.date));
  return Promise.all(log.map(async (n) => ({ ...n, href: await logHref(n) })));
}
