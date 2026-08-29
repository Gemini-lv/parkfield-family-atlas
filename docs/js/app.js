import {filterFamilies, randomFamily, sortFamilies} from './filters.js';
import {decodeFamilyIndex, loadJsonAsset} from './data-loader.js';
import {parseUrlState, writeUrlState} from './state.js';
import {loadFamilyWaveforms} from './shards.js';
import {buildPlotModel, eventPalette, renderFamily} from './viewer.js';
import {eventEvidenceSummary, familyEvidenceSummary} from './catalog-evidence.js';
import {clearLoadingElement, startLoadingTimer} from './loading-ui.js';
import {alignmentRefinementView, familyEvidenceTierView} from './alignment-ui.js';
import {buildAtlasSummaryHtml} from './summary-ui.js';
import {revealViewerForViewport} from './responsive-navigation.js';

const state = {...parseUrlState(), page:0, aligned:true, scaling:'trace', visibleEvents:null, zoom:{minimum:-10,maximum:35}};
const pageSize=50; let datasets={weak:[],strong:[],broad:[]}; let currentTraces=[];
const datasetLoads={};
const indexPaths={weak:'data/weak-index-v1.json.gz?v=4',strong:'data/strong-index-v1.json.gz?v=4',broad:'data/broad-index-v1.json.gz?v=4'};
const $=selector=>document.querySelector(selector);
const controls={text:$('#text-filter'),eventId:$('#event-filter'),date:$('#date-filter'),minimumScore:$('#similarity-filter'),minimumEvents:$('#size-filter'),minimumStations:$('#station-filter'),gaps:$('#gaps-filter'),sort:$('#sort-filter')};
let stopGlobalLoading=null,stopWaveformLoading=null,selectionSerial=0;

function setIndexControlsBusy(busy){document.querySelectorAll('.constraint').forEach(button=>button.disabled=busy);$('#random-button').disabled=busy}
function beginGlobalLoading(population=''){if(stopGlobalLoading)stopGlobalLoading();const overlay=$('#global-loading');overlay.hidden=false;stopGlobalLoading=startLoadingTimer(overlay,'index',{scope:'global',population});setIndexControlsBusy(true)}
function endGlobalLoading(){if(stopGlobalLoading){stopGlobalLoading();stopGlobalLoading=null}$('#global-loading').hidden=true;setIndexControlsBusy(false)}

async function initialise(){
  beginGlobalLoading();
  $('#result-count').textContent='Loading family index…';
  let summary;
  try {
    [summary]=await Promise.all([
      loadJsonAsset('data/atlas-summary.json?v=4'),
      ensureDataset(state.constraint),
    ]);
  } catch(error) {
    showLoadError(error);
    return;
  }
  $('#summary').innerHTML=buildAtlasSummaryHtml(summary);
  for(const [key,input] of Object.entries(controls)){input.value=state[key]??'';input.addEventListener('input',()=>{state[key]=input.value;state.page=0;refresh()});input.addEventListener('change',()=>{state[key]=input.value;state.page=0;refresh()})}
  document.querySelectorAll('.constraint').forEach(button=>button.addEventListener('click',async()=>{state.constraint=button.dataset.constraint;state.page=0;state.family='';const label=constraintLabel(state.constraint).toLowerCase();$('#result-count').textContent=`Loading ${label} index…`;beginGlobalLoading(label);try{await ensureDataset(state.constraint);refresh();endGlobalLoading()}catch(error){showLoadError(error)}}));
  $('#random-button').addEventListener('click',()=>{const family=randomFamily(results());if(family)selectFamily(family)});
  $('#reset-button').addEventListener('click',resetFilters);$('#previous-page').addEventListener('click',()=>{state.page=Math.max(0,state.page-1);refreshRows()});$('#next-page').addEventListener('click',()=>{state.page++;refreshRows()});
  bindBackToResults();
  refresh();
  endGlobalLoading();
  if(state.family){const family=datasets[state.constraint].find(row=>String(row.familyId)===state.family);if(family)await selectFamily(family,false)}
}

async function ensureDataset(constraint){
  if(datasets[constraint].length)return datasets[constraint];
  if(!datasetLoads[constraint])datasetLoads[constraint]=loadJsonAsset(indexPaths[constraint]).then(payload=>datasets[constraint]=decodeFamilyIndex(payload,constraint));
  return datasetLoads[constraint];
}

function showLoadError(error){if(stopGlobalLoading){stopGlobalLoading();stopGlobalLoading=null}const overlay=$('#global-loading');overlay.hidden=false;overlay.className='loading-shell loading-global loading-error';overlay.innerHTML=`<div class="loading-signal" aria-hidden="true"><span></span><span></span><span></span><span></span><span></span></div><div class="loading-copy"><h2>Family index failed to load</h2><p class="loading-stage">The atlas could not finish loading.</p><p class="loading-reassurance">Check the connection and try again.</p><button class="loading-retry" type="button">Reload atlas</button></div>`;overlay.querySelector('.loading-retry').onclick=()=>location.reload();$('#summary').innerHTML='<div class="load-error"><strong>Atlas index unavailable</strong><span>Reload the page or report this error.</span></div>';$('#result-count').textContent='Family index failed to load';setIndexControlsBusy(true);console.error('Parkfield Family Atlas initialisation failed:',error)}

function query(){return {text:state.text,eventId:state.eventId,date:state.date,minimumScore:state.minimumScore,minimumEvents:state.minimumEvents,minimumStations:state.minimumStations,gaps:state.gaps}}
function results(){return sortFamilies(filterFamilies(datasets[state.constraint]??[],query()),state.sort)}
function refresh(){document.querySelectorAll('.constraint').forEach(button=>button.classList.toggle('active',button.dataset.constraint===state.constraint));writeUrlState(state);refreshRows()}
function escapeHtml(value){return String(value).replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]))}
function constraintLabel(constraint){return constraint==='strong'?'strong evidence':constraint==='broad'?'unverified Broad candidates':'weak evidence'}
function populationLabel(family){return familyEvidenceTierView(family).label}
function populationBadges(family){const evidence=family.populationEvidence??{};const labels=[];const tier=familyEvidenceTierView(family);if(tier.provenance)labels.push(tier.provenance);if(evidence.alsoR)labels.push('also R');if(evidence.alsoStrong)labels.push('also strong');if(!labels.length&&family.constraint==='broad')labels.push('Broad N source');return `<div class="population-badges">${labels.map(label=>`<span>${label}</span>`).join('')}</div>`}
function alignmentBadge(family){const refinement=family.populationEvidence?.alignmentRefinement;if(!refinement)return '';const view=alignmentRefinementView(refinement);return `<div class="alignment-status ${view.className}"><strong>${view.label}</strong>${view.warning?`<span>${view.warning}</span>`:''}</div>`}
function evidenceBadges(family){const item=familyEvidenceSummary(family);return `<div class="evidence evidence-${item.kind}"><span>${escapeHtml(item.full)}</span><span>${escapeHtml(item.repeater)}</span></div>`}
function eventBadges(family,eventId){const item=eventEvidenceSummary(family,eventId);return `<small class="event-evidence"><span>${escapeHtml(item.full)}</span><span>${escapeHtml(item.repeater)}</span></small>`}
function refreshRows(){const rows=results(),pages=Math.max(1,Math.ceil(rows.length/pageSize));state.page=Math.min(state.page,pages-1);const subset=rows.slice(state.page*pageSize,(state.page+1)*pageSize);$('#family-rows').innerHTML=subset.map(family=>`<tr data-family="${family.familyId}" class="${String(family.familyId)===state.family?'selected':''}"><td>${Number(family.rank).toLocaleString()}</td><td><strong>${family.familyId}</strong>${populationBadges(family)}</td><td>${family.eventCount}</td><td>${Number(family.similarityScore).toFixed(3)}</td><td>${evidenceBadges(family)}</td><td>${String(family.firstTime).slice(0,10)}</td></tr>`).join('');document.querySelectorAll('#family-rows tr').forEach(row=>row.addEventListener('click',()=>selectFamily(rows.find(item=>String(item.familyId)===row.dataset.family))));$('#result-count').textContent=`${rows.length.toLocaleString()} matching families`;$('#page-label').textContent=`Page ${state.page+1} of ${pages}`;$('#previous-page').disabled=state.page===0;$('#next-page').disabled=state.page>=pages-1}

function resetFilters(){for(const key of Object.keys(controls)){state[key]=key==='gaps'?'all':key==='sort'?'rank':'';controls[key].value=state[key]}state.page=0;refresh()}

async function selectFamily(family,push=true){const serial=++selectionSerial;state.family=String(family.familyId);state.constraint=family.constraint??state.constraint;state.visibleEvents=null;if(push)writeUrlState(state,{replace:false});refreshRows();const viewer=$('#viewer');if(stopWaveformLoading)stopWaveformLoading();stopWaveformLoading=startLoadingTimer(viewer,'waveform',{scope:'viewer',stationCount:5});revealViewerForViewport(window.innerWidth,viewer);try{const record=await loadFamilyWaveforms(family);if(serial!==selectionSerial)return;currentTraces=record.traces;stopWaveformLoading();stopWaveformLoading=null;renderSelected(family)}catch(error){if(serial!==selectionSerial)return;if(stopWaveformLoading)stopWaveformLoading();stopWaveformLoading=null;viewer.className='viewer';viewer.innerHTML=`<button id="back-to-results" class="back-to-results" type="button">↑ Back to families</button><div class="empty-state load-error"><h2>Waveform unavailable</h2><p>${error.message}</p></div>`;bindBackToResults()}}

function renderSelected(family){const viewer=$('#viewer'),events=[...new Map(currentTraces.map(trace=>[trace.eventId,trace])).values()],palette=eventPalette(currentTraces);clearLoadingElement(viewer,{scope:'viewer'});viewer.innerHTML=`<button id="back-to-results" class="back-to-results" type="button">↑ Back to families</button><header class="viewer-header"><div><h2>${populationLabel(family)} ${family.familyId}</h2><div class="viewer-meta">Rank ${Number(family.rank).toLocaleString()} · n=${family.eventCount} · ${family.populationEvidence?.sourcePopulation==='broad'?'post-aligned waveform':'published'} similarity ${Number(family.similarityScore).toFixed(3)} · ${family.firstTime} → ${family.lastTime}</div>${populationBadges(family)}${alignmentBadge(family)}${evidenceBadges(family)}<div class="matching-note">${family.populationEvidence?.evidenceTier==='strong'?'Every displayed non-anchor member passes the strong shared-shift waveform criteria. ':family.populationEvidence?.evidenceTier==='weak'?'This extension retains all members that pass the shared two-station waveform check. ':family.populationEvidence?.evidenceTier==='unverified'?'These members failed the shared waveform-residual check and remain candidates, not confirmed repeaters. ':''}Catalog comparison is post-detection validation. “No association” is not by itself a claim of a new earthquake.</div></div><div class="viewer-actions"><button id="align-toggle" class="${state.aligned?'active':''}">${state.aligned?'Aligned':'Unshifted'}</button><button id="scale-toggle">${state.scaling==='trace'?'Per-trace scale':'Common station scale'}</button><button id="zoom-reset">Reset zoom</button></div></header><div class="waveform-grid">${['LCCB','MMNB','SCYB','SMNB','VCAB'].map(station=>`<section class="station-panel"><div class="station-title"><span>${station}</span><span>fixed UTC · 20 Hz</span></div><canvas data-station="${station}" aria-label="${station} waveform overlay"></canvas></section>`).join('')}</div><div class="event-legend">${events.map(event=>`<div class="legend-item" style="border-color:${palette.get(event.eventId)}"><label><input type="checkbox" data-event="${event.eventId}" checked><span>${event.anchor?'ANCHOR · ':''}E${event.eventId} · ${formatNs(event.timeNs)} · shift ${Number(event.appliedShiftSeconds).toFixed(2)} s · ${event.alignmentReliable===false?'graph shift only':'cross-station refined'}${eventBadges(family,event.eventId)}</span></label></div>`).join('')}</div>`;
  bindBackToResults();
  $('#align-toggle').onclick=()=>{state.aligned=!state.aligned;renderSelected(family)};$('#scale-toggle').onclick=()=>{state.scaling=state.scaling==='trace'?'common':'trace';renderSelected(family)};$('#zoom-reset').onclick=()=>{state.zoom={minimum:-10,maximum:35};draw(family)};document.querySelectorAll('[data-event]').forEach(input=>input.onchange=()=>{const visible=new Set([...document.querySelectorAll('[data-event]:checked')].map(item=>Number(item.dataset.event)));state.visibleEvents=visible;draw(family)});document.querySelectorAll('canvas').forEach(canvas=>canvas.addEventListener('wheel',event=>{event.preventDefault();const width=state.zoom.maximum-state.zoom.minimum,factor=event.deltaY>0?1.2:.8,center=(state.zoom.maximum+state.zoom.minimum)/2,newWidth=Math.max(3,Math.min(45,width*factor));state.zoom={minimum:Math.max(-10,center-newWidth/2),maximum:Math.min(35,center+newWidth/2)};draw(family)},{passive:false}));draw(family)}

function draw(family){const model=buildPlotModel(family,currentTraces,{aligned:state.aligned,visibleEvents:state.visibleEvents,sampleRate:20});const canvases=Object.fromEntries([...document.querySelectorAll('canvas[data-station]')].map(canvas=>[canvas.dataset.station,canvas]));renderFamily(canvases,model,{zoom:state.zoom,scaling:state.scaling})}
function bindBackToResults(){const button=$('#back-to-results');if(button)button.onclick=()=>$('#family-column').scrollIntoView({behavior:'smooth',block:'start'})}
function formatNs(ns){return new Date(Number(ns/1000000n)).toISOString().replace('T',' ').replace('Z',' UTC')}
window.addEventListener('popstate',()=>location.reload());window.addEventListener('resize',()=>{if(state.family){const family=(datasets[state.constraint]??[]).find(row=>String(row.familyId)===state.family);if(family)draw(family)}});initialise();
