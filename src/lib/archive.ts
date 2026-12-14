export function matchesArchiveEntry(
  title: string,
  tags: string[],
  query: string,
  activeTag: string,
): boolean {
  const normalizedTags = tags.map((tag) => tag.toLowerCase());
  const searchable = `${title} ${normalizedTags.join(' ')}`.toLowerCase();
  const matchesQuery = !query || searchable.includes(query.toLowerCase());
  const matchesTag = !activeTag || normalizedTags.includes(activeTag.toLowerCase());
  return matchesQuery && matchesTag;
}

export interface RelatedEntry {
  id: string;
  kind: string;
  data: {
    title: string;
    projectId?: string;
    tags: string[];
    date: Date;
  };
}

// Collections normally share a slug. A projectId joins entries with different slugs.
export function projectKey(entry: Pick<RelatedEntry, 'id' | 'data'>) {
  return entry.data.projectId ?? entry.id;
}

export function selectRelated<T extends RelatedEntry>(
  entries: T[],
  current: Pick<RelatedEntry, 'id' | 'kind'>,
  tags: string[],
  limit = 3,
): T[] {
  const wanted = new Set(tags.map((tag) => tag.toLowerCase()));
  const isCurrent = (entry: T) => entry.id === current.id && entry.kind === current.kind;
  const source = entries.find(isCurrent);
  const project = source ? projectKey(source) : current.id;

  const ranked = entries
    .filter(entry => !isCurrent(entry))
    .map((entry) => ({
      entry,
      sameProject: projectKey(entry) === project,
      shared: entry.data.tags.filter((tag) => wanted.has(tag.toLowerCase())).length,
    }))
    .filter(({ sameProject, shared }) => sameProject || shared > 0)
    .toSorted((a, b) => Number(b.sameProject) - Number(a.sameProject)
      || b.shared - a.shared || b.entry.data.date.valueOf() - a.entry.data.date.valueOf());

  const related: T[] = [];
  const seen = new Set<string>();
  for (const { entry, sameProject } of ranked) {
    if (related.length >= limit) break;
    const key = projectKey(entry);
    if (!sameProject && seen.has(key)) continue;
    related.push(entry);
    seen.add(key);
  }
  return related;
}
