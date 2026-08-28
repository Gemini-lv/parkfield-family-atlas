export function parseUrlState(url = new URL(globalThis.location?.href ?? 'https://example.invalid/')) {
  const params = url.searchParams;
  const requestedConstraint = params.get('constraint');
  return {
    constraint: ['weak', 'strong', 'broad'].includes(requestedConstraint) ? requestedConstraint : 'weak',
    family: params.get('family') ?? '',
    text: params.get('q') ?? '',
    eventId: params.get('event') ?? '',
    date: params.get('date') ?? '',
    minimumScore: params.has('score') ? Number(params.get('score')) : '',
    minimumEvents: params.has('n') ? Number(params.get('n')) : '',
    minimumStations: params.has('stations') ? Number(params.get('stations')) : '',
    gaps: params.get('gaps') ?? 'all',
    sort: params.get('sort') ?? 'rank',
  };
}

export function stateToSearchParams(state) {
  const params = new URLSearchParams();
  const mapping = {constraint:'constraint', family:'family', text:'q', eventId:'event', date:'date', minimumScore:'score', minimumEvents:'n', minimumStations:'stations', gaps:'gaps', sort:'sort'};
  for (const [key, name] of Object.entries(mapping)) {
    const value = state[key];
    if (value !== '' && value != null && !(name === 'constraint' && value === 'weak') && !(name === 'gaps' && value === 'all') && !(name === 'sort' && value === 'rank')) params.set(name, String(value));
  }
  return params;
}

export function writeUrlState(state, {replace = true} = {}) {
  const url = new URL(location.href);
  url.search = stateToSearchParams(state).toString();
  history[replace ? 'replaceState' : 'pushState']({}, '', url);
}
