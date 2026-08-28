const STATIONS = ['LCCB','MMNB','SCYB','SMNB','VCAB'];
const ANCHOR = '#20262B';
const REDS = ['#9b1c17','#bd2b20','#d54632','#e45b43','#a90000','#7f1713'];

export function buildPlotModel(family, traces, options = {}) {
  const sampleRate = Number(options.sampleRate ?? 20);
  const aligned = options.aligned !== false;
  const visible = options.visibleEvents ?? null;
  const eventIds = [...new Set(traces.map(trace => Number(trace.eventId)))];
  const anchorIds = new Set(traces.filter(trace => trace.anchor).map(trace => Number(trace.eventId)));
  const colors = new Map();
  let memberIndex = 0;
  for (const eventId of eventIds) colors.set(eventId, anchorIds.has(eventId) ? ANCHOR : REDS[memberIndex++ % REDS.length]);
  return {
    family,
    sampleRate,
    preSeconds: 10,
    durationSeconds: 45,
    aligned,
    stations: STATIONS.map(station => ({
      station,
      events: traces.filter(trace => trace.station === station && (!visible || visible.has(Number(trace.eventId)))).map(trace => ({
        ...trace,
        color: colors.get(Number(trace.eventId)),
        shiftSamples: aligned ? Math.round(Number(trace.appliedShiftSeconds) * sampleRate) : 0,
      })),
    })),
  };
}

function finiteScale(samples) {
  if (!samples) return 1;
  const values = [...samples].filter(Number.isFinite).map(Math.abs).sort((a,b)=>a-b);
  return values.length ? values[Math.min(values.length - 1, Math.floor(values.length * .99))] || 1 : 1;
}

function drawPanel(canvas, panel, model, options = {}) {
  const ratio = globalThis.devicePixelRatio || 1;
  const width = Math.max(300, canvas.clientWidth || 900);
  const height = Math.max(120, canvas.clientHeight || 150);
  canvas.width = Math.round(width * ratio); canvas.height = Math.round(height * ratio);
  const context = canvas.getContext('2d');
  context.setTransform(ratio,0,0,ratio,0,0);
  const margin = {left:42,right:12,top:8,bottom:24};
  const plotWidth = width-margin.left-margin.right, plotHeight=height-margin.top-margin.bottom;
  const zoom = options.zoom ?? {minimum:-10,maximum:35};
  const x = seconds => margin.left + (seconds-zoom.minimum)/(zoom.maximum-zoom.minimum)*plotWidth;
  context.clearRect(0,0,width,height); context.fillStyle='#fbfcfb'; context.fillRect(0,0,width,height);
  context.fillStyle='#e8eef1'; context.fillRect(x(Math.max(0,zoom.minimum)),margin.top,Math.max(0,x(Math.min(15,zoom.maximum))-x(Math.max(0,zoom.minimum))),plotHeight);
  context.strokeStyle='#c8d2d5'; context.lineWidth=1;
  for (let second=Math.ceil(zoom.minimum/5)*5;second<=zoom.maximum;second+=5){context.beginPath();context.moveTo(x(second),margin.top);context.lineTo(x(second),margin.top+plotHeight);context.stroke();context.fillStyle='#65777f';context.font='10px sans-serif';context.fillText(`${second}s`,x(second)-8,height-7)}
  context.strokeStyle='#aab6b9';context.beginPath();context.moveTo(margin.left,margin.top+plotHeight/2);context.lineTo(width-margin.right,margin.top+plotHeight/2);context.stroke();
  const commonScale = options.scaling === 'common' ? Math.max(1e-12,...panel.events.map(event=>finiteScale(event.samples))) : null;
  let available=0;
  for(const event of panel.events){if(!event.available||!event.samples)continue;available++;const scale=commonScale??finiteScale(event.samples);context.strokeStyle=event.color;context.globalAlpha=.88;context.lineWidth=event.anchor?1.4:1;context.beginPath();let started=false;for(let i=0;i<event.samples.length;i++){const time=(i+event.shiftSamples)/model.sampleRate-model.preSeconds;if(time<zoom.minimum||time>zoom.maximum)continue;const value=event.samples[i];if(!Number.isFinite(value)){started=false;continue}const px=x(time),py=margin.top+plotHeight/2-value/scale*plotHeight*.39;if(!started){context.moveTo(px,py);started=true}else context.lineTo(px,py)}context.stroke()}
  context.globalAlpha=1;
  if(!available){context.fillStyle='#9e3b2d';context.font='12px sans-serif';context.textAlign='center';context.fillText('Missing / partial continuous data at fixed event UTC',margin.left+plotWidth/2,margin.top+plotHeight/2);context.textAlign='left'}
}

export function renderFamily(canvasByStation, plotModel, options = {}) {
  for (const panel of plotModel.stations) {
    const canvas = canvasByStation[panel.station];
    if (canvas) drawPanel(canvas, panel, plotModel, options);
  }
}

export function eventPalette(traces) {
  const model = buildPlotModel({}, traces);
  const result = new Map();
  for (const panel of model.stations) for (const event of panel.events) result.set(event.eventId, event.color);
  return result;
}
