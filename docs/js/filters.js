const numberOrNull = value => value === '' || value == null ? null : Number(value);

export function filterFamilies(families, query = {}) {
  const text = String(query.text ?? '').trim().toLowerCase();
  const eventId = String(query.eventId ?? '').trim();
  const date = String(query.date ?? '').trim();
  const minimumScore = numberOrNull(query.minimumScore);
  const minimumEvents = numberOrNull(query.minimumEvents);
  const minimumStations = numberOrNull(query.minimumStations);
  const gaps = query.gaps ?? 'all';
  return families.filter(family => {
    if (text) {
      const haystack = `${family.familyId} ${family.sourceFamilyId ?? ''} ${(family.eventIds ?? []).join(' ')}`.toLowerCase();
      if (!haystack.includes(text)) return false;
    }
    if (eventId && !(family.eventIds ?? []).some(id => String(id) === eventId)) return false;
    if (date && !dateOverlaps(family, date)) return false;
    if (minimumScore != null && Number(family.similarityScore) < minimumScore) return false;
    if (minimumEvents != null && Number(family.eventCount) < minimumEvents) return false;
    if (minimumStations != null && (family.stations ?? []).length < minimumStations) return false;
    if (gaps === 'complete' && Number(family.missingTraceCount ?? 0) > 0) return false;
    if (gaps === 'missing' && Number(family.missingTraceCount ?? 0) === 0) return false;
    return true;
  });
}

function dateOverlaps(family, prefix) {
  const first = String(family.firstTime ?? '');
  const last = String(family.lastTime ?? first);
  if (/^\d{4}(-\d{2})?(-\d{2})?$/.test(prefix)) {
    const start = `${prefix}${prefix.length === 4 ? '-01-01' : prefix.length === 7 ? '-01' : ''}T00:00:00Z`;
    const endDate = new Date(start);
    if (prefix.length === 4) endDate.setUTCFullYear(endDate.getUTCFullYear() + 1);
    else if (prefix.length === 7) endDate.setUTCMonth(endDate.getUTCMonth() + 1);
    else endDate.setUTCDate(endDate.getUTCDate() + 1);
    return new Date(last) >= new Date(start) && new Date(first) < endDate;
  }
  return first.includes(prefix) || last.includes(prefix);
}

export function sortFamilies(families, sortKey = 'rank') {
  const copy = [...families];
  const compareId = (a, b) => String(a.familyId).localeCompare(String(b.familyId), undefined, {numeric: true});
  const comparators = {
    rank: (a, b) => Number(a.rank) - Number(b.rank) || compareId(a, b),
    'score-desc': (a, b) => Number(b.similarityScore) - Number(a.similarityScore) || compareId(a, b),
    'time-asc': (a, b) => String(a.firstTime).localeCompare(String(b.firstTime)) || compareId(a, b),
    'size-desc': (a, b) => Number(b.eventCount) - Number(a.eventCount) || compareId(a, b),
  };
  return copy.sort(comparators[sortKey] ?? comparators.rank);
}

export function randomFamily(families, random = Math.random) {
  if (!families.length) return null;
  return families[Math.min(families.length - 1, Math.floor(random() * families.length))];
}
