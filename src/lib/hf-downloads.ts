export interface DownloadSnapshot {
  asOf: string;
  downloadsAllTime: Record<string, number>;
}

// Keep the original repository IDs for downloads and links.
export function checkpointLabel(id: string) {
  return id.split('/')[1].replace(/^LLaDA-MoE-7B-A1B-/, 'LLaDA-MoE v1 · ');
}

// Count downloads since each checkpoint repository was created.
export async function fetchDownloads(ids: string[]): Promise<DownloadSnapshot> {
  const wanted = new Set(ids);
  const authors = new Set(ids.map(id => id.split('/')[0]));
  const downloadsAllTime: Record<string, number> = {};
  await Promise.allSettled([...authors].map(async author => {
    const query = new URLSearchParams({ author, expand: 'downloadsAllTime', limit: '1000' });
    const response = await fetch(`https://huggingface.co/api/models?${query}`, {
      signal: AbortSignal.timeout(5000),
      referrerPolicy: 'no-referrer',
    });
    if (!response.ok) return;
    const models = await response.json();
    if (!Array.isArray(models)) return;
    for (const model of models) {
      const count = model?.downloadsAllTime;
      if (wanted.has(model?.id) && Number.isSafeInteger(count) && count >= 0) {
        downloadsAllTime[model.id] = count;
      }
    }
  }));
  return { asOf: new Date().toISOString().slice(0, 10), downloadsAllTime };
}

// Only update a release when all of its checkpoints come from the same snapshot.
export function releaseDownloads(ids: string[], snapshot: DownloadSnapshot) {
  const counts = ids.map(id => snapshot.downloadsAllTime[id]);
  if (!counts.length || !counts.every(n => Number.isSafeInteger(n) && n >= 0)) return;
  const format = new Intl.NumberFormat('en-US').format;
  const value = counts.reduce((sum, n) => sum + n, 0);
  return {
    asOf: 'As of ' + new Date(snapshot.asOf).toLocaleDateString('en-US', {
      month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC',
    }),
    value,
    total: format(value),
    compact: value.toLocaleString('en-US', {
      notation: 'compact', maximumFractionDigits: value >= 1_000_000 ? 2 : 1,
    }),
    counts: counts.map(format),
  };
}
