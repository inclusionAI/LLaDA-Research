import { fetchDownloads, releaseDownloads } from './hf-downloads';

// The shortcut list contains all releases in build order, with only the top three shown.
async function refresh() {
  const models = Array.from(document.querySelectorAll<HTMLElement>('[data-model-repos]'), row => ({
    row, ids: row.dataset.modelRepos!.split(',').filter(Boolean),
    url: row.querySelector('a')!.href, total: Number(row.dataset.total),
  }));
  const snapshot = await fetchDownloads(models.flatMap(model => model.ids));
  const counts = new Map<string, NonNullable<ReturnType<typeof releaseDownloads>>>();
  for (const model of models) {
    const stats = releaseDownloads(model.ids, snapshot);
    if (!stats) continue;
    counts.set(model.url, stats);
    model.total = stats.value;
  }
  const list = models[0]?.row.parentElement;
  if (list) {
    models.sort((a, b) => b.total - a.total);
    models.forEach(({ row }, i) => {
      row.hidden = i >= 3;
      if (list.children[i] !== row) list.insertBefore(row, list.children[i]);
    });
  }
  return counts;
}

let request: ReturnType<typeof refresh> | undefined;
export function liveModelCounts() {
  return request ??= refresh();
}
