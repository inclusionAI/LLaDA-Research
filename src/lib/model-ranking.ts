import { getCollection } from 'astro:content';
import fallback from '../data/hf-downloads.json';
import { sortPublished } from './content';
import { fetchDownloads, releaseDownloads, type DownloadSnapshot } from './hf-downloads';

// All static pages in a build share one request per publisher and one ranking.
let cache: { key: string; data: Promise<DownloadSnapshot> } | undefined;

export async function rankedModels(includeDrafts = false) {
  const entries = sortPublished(await getCollection('models'), includeDrafts);
  const ids = entries.flatMap(entry => entry.data.checkpoints);
  const key = ids.join(',');
  if (cache?.key !== key) cache = { key, data: fetchDownloads(ids) };
  const snapshot = await cache.data;
  return entries.map(entry => ({
    ...entry,
    stats: releaseDownloads(entry.data.checkpoints, snapshot) ?? releaseDownloads(entry.data.checkpoints, fallback),
  })).toSorted((a, b) => (b.stats?.value ?? -1) - (a.stats?.value ?? -1));
}
