const INDEX_SLOW_SECONDS = 15;

export function describeLoadingState(kind, elapsedSeconds, options = {}) {
  const elapsed = Math.max(0, Math.floor(Number(elapsedSeconds) || 0));
  if (kind === 'waveform') {
    const stationCount = Number(options.stationCount) || 5;
    return {
      title: 'Loading waveform bundle…',
      stage: `Retrieving aligned samples for ${stationCount} stations`,
      elapsed: `Elapsed: ${elapsed} s`,
      reassurance: elapsed >= INDEX_SLOW_SECONDS
        ? 'Still working — waveform bundles can take longer on a slow connection.'
        : 'The family table remains available while these samples load.',
    };
  }
  return {
    title: 'Loading family atlas…',
    stage: options.population
      ? `Downloading and decoding the ${options.population} family index`
      : 'Downloading and decoding the family index',
    elapsed: `Elapsed: ${elapsed} s`,
    reassurance: elapsed >= INDEX_SLOW_SECONDS
      ? 'Still working — the family index is large. Please keep this page open.'
      : 'The initial load may take 10–60 seconds, depending on network speed.',
  };
}

function loadingContent(kind, elapsedSeconds, options) {
  const state = describeLoadingState(kind, elapsedSeconds, options);
  return `<div class="loading-signal" aria-hidden="true"><span></span><span></span><span></span><span></span><span></span></div><div class="loading-copy"><h2>${state.title}</h2><p class="loading-stage">${state.stage}</p><p class="loading-elapsed">${state.elapsed}</p><p class="loading-reassurance">${state.reassurance}</p></div>`;
}

export function createLoadingMarkup(kind, elapsedSeconds, options = {}) {
  const scope = options.scope === 'viewer' ? 'viewer' : 'global';
  return `<div class="loading-shell loading-${scope}" role="status" aria-live="polite" aria-atomic="true">${loadingContent(kind, elapsedSeconds, options)}</div>`;
}

export function renderLoadingElement(element, kind, elapsedSeconds, options = {}) {
  const scope = options.scope === 'viewer' ? 'viewer' : 'global';
  element.className = `${scope === 'viewer' ? 'viewer ' : ''}loading-shell loading-${scope}`;
  element.setAttribute('role', 'status');
  element.setAttribute('aria-live', 'polite');
  element.setAttribute('aria-atomic', 'true');
  element.innerHTML = loadingContent(kind, elapsedSeconds, options);
}

export function startLoadingTimer(element, kind, options = {}) {
  const startedAt = Date.now();
  const update = () => renderLoadingElement(element, kind, (Date.now() - startedAt) / 1000, options);
  update();
  const interval = globalThis.setInterval(update, 1000);
  return () => globalThis.clearInterval(interval);
}

export function clearLoadingElement(element, options = {}) {
  element.className = options.scope === 'viewer' ? 'viewer' : '';
  element.removeAttribute('role');
  element.removeAttribute('aria-live');
  element.removeAttribute('aria-atomic');
}
