const cache = new Map();

export function decodeShard(buffer) {
  const view = new DataView(buffer);
  if (view.byteLength < 4) throw new Error('Truncated waveform shard');
  const headerLength = view.getUint32(0, true);
  const headerStart = 4;
  const dataStart = headerStart + headerLength;
  const header = JSON.parse(new TextDecoder().decode(new Uint8Array(buffer, headerStart, headerLength)));
  if (header.format !== 'parkfield-family-atlas-shard-v1') throw new Error(`Unsupported shard format: ${header.format}`);
  const families = header.families.map(family => ({
    ...family,
    traces: family.traces.map(trace => {
      let samples = null;
      if (trace.available) {
        const source = new Int16Array(buffer, dataStart + Number(trace.offsetInt16) * 2, Number(trace.sampleCount));
        const restored = Float32Array.from(source, value => value * Number(trace.scale) + Number(trace.medianOffset));
        if (trace.finiteRanges && Number(trace.availableFraction) < 1) {
          samples = new Float32Array(restored.length); samples.fill(Number.NaN);
          for (const [begin, end] of trace.finiteRanges) samples.set(restored.subarray(begin, end), begin);
        } else samples = restored;
      }
      return {...trace, eventId:Number(trace.eventId), timeNs:BigInt(trace.timeNs), samples};
    }),
  }));
  return {...header, families};
}

async function ungzip(response) {
  const bytes = await response.arrayBuffer();
  const magic = new Uint8Array(bytes, 0, Math.min(2, bytes.byteLength));
  const isGzip = magic.length === 2 && magic[0] === 0x1f && magic[1] === 0x8b;
  if (!response.url.endsWith('.gz') || !isGzip) return bytes;
  if (!globalThis.DecompressionStream) throw new Error('This browser does not support gzip waveform decoding.');
  const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
  return new Response(stream).arrayBuffer();
}

export async function loadShard(url) {
  if (!cache.has(url)) {
    cache.set(url, (async () => {
      const response = await fetch(url);
      if (!response.ok) throw new Error(`Waveform shard request failed (${response.status})`);
      return decodeShard(await ungzip(response));
    })());
  }
  return cache.get(url);
}

export async function loadFamilyWaveforms(family, baseUrl = 'data/waveforms/') {
  if (!family.shard) throw new Error('Family index does not declare a waveform shard');
  const shard = await loadShard(new URL(family.shard, new URL(baseUrl, document.baseURI)).href);
  const waveformFamilyId = family.waveformFamilyId ?? family.familyId;
  const result = shard.families.find(item => String(item.familyId) === String(waveformFamilyId));
  if (!result) throw new Error(`Waveform record ${waveformFamilyId} is missing from ${family.shard}`);
  const wantedEvents = new Set((family.eventIds ?? []).map(Number));
  const shifts = family.shiftsByEvent ?? {};
  const traces = result.traces
    .filter(trace => !wantedEvents.size || wantedEvents.has(Number(trace.eventId)))
    .map(trace => ({
      ...trace,
      appliedShiftSeconds: Number(shifts[String(trace.eventId)] ?? trace.appliedShiftSeconds ?? 0),
      anchor: Number(trace.eventId) === Number(family.anchorEventId),
    }));
  return {...result, familyId: family.familyId, constraint: family.constraint, rank: family.rank, traces};
}
