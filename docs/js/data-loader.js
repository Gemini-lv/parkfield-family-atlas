async function responseBytes(response) {
  const bytes = await response.arrayBuffer();
  const magic = new Uint8Array(bytes, 0, Math.min(2, bytes.byteLength));
  const isGzip = magic.length === 2 && magic[0] === 0x1f && magic[1] === 0x8b;
  if (!isGzip) return bytes;
  if (!globalThis.DecompressionStream) {
    throw new Error('This browser cannot decompress the atlas index. Please use a current browser.');
  }
  const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
  return new Response(stream).arrayBuffer();
}

export async function loadJsonAsset(path, {fetchImpl = fetch} = {}) {
  const response = await fetchImpl(path);
  if (!response.ok) throw new Error(`${path} request failed (${response.status})`);
  const bytes = await responseBytes(response);
  try {
    return JSON.parse(new TextDecoder().decode(bytes));
  } catch (error) {
    throw new Error(`${path} contains invalid JSON: ${error.message}`);
  }
}

const STATIONS = ['LCCB', 'MMNB', 'SCYB', 'SMNB', 'VCAB'];

export function decodeFamilyIndex(payload, constraint) {
  return payload.rows.map(row => {
    const [
      familyId, waveformFamilyId, sourceFamilyId, rank, anchorEventId,
      eventCount, similarityScore, firstTimeMs, lastTimeMs, stationBits,
      eventIds, shifts, missingTraceCount, shardIndex, pdfIndex, pdfPage,
      catalogEvidence, populationEvidence,
    ] = row;
    return {
      familyId, waveformFamilyId, sourceFamilyId, constraint, rank,
      anchorEventId, eventCount, similarityScore,
      firstTime: new Date(firstTimeMs).toISOString(),
      lastTime: new Date(lastTimeMs).toISOString(),
      stations: STATIONS.filter((_, index) => stationBits & (1 << index)),
      eventIds,
      shiftsByEvent: Object.fromEntries(eventIds.map((eventId, index) => [String(eventId), shifts[index]])),
      missingTraceCount,
      shard: payload.shards[shardIndex],
      pdfUrl: Number(pdfIndex) >= 0 ? (payload.pdf[pdfIndex] ?? null) : null,
      pdfPage: pdfPage ?? null,
      catalogEvidence: catalogEvidence ?? {fullCatalogEventCount:0,repeaterCatalogEventCount:0,reportedRepeaterFamilies:[],events:{}},
      populationEvidence: populationEvidence ?? {alsoR:false,alsoStrong:false},
    };
  });
}
