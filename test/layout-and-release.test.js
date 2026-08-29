import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import {spawnSync} from 'node:child_process';
import zlib from 'node:zlib';

const root = path.resolve(import.meta.dirname, '..');
const docs = path.join(root, 'docs');
const edge = '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge';

function readJsonGzip(relativePath) {
  return JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(docs, relativePath))));
}

function readShardHeader(relativePath) {
  const raw = zlib.gunzipSync(fs.readFileSync(path.join(docs, relativePath)));
  const headerLength = raw.readUInt32LE(0);
  return JSON.parse(raw.subarray(4, 4 + headerLength).toString('utf8'));
}

test('desktop workspace keeps both panes at a stable viewport-bounded height', () => {
  const html = fs.readFileSync(path.join(docs, 'index.html'), 'utf8');
  const styles = fs.readFileSync(path.join(docs, 'styles.css'), 'utf8');
  const workspace = html.match(/<section class="workspace">([\s\S]*?)<article class="viewer"/u)?.[1] ?? '';

  assert.match(workspace, /<div class="family-column"[^>]*>[\s\S]*?<aside class="family-list"/u);
  assert.match(workspace, /<aside class="family-list"/u);
  assert.match(workspace, /class="family-table-scroll"[\s\S]*?<table/u);
  assert.ok(workspace.indexOf('class="family-table-scroll"') < workspace.indexOf('class="controls"'));
  assert.match(styles, /\.workspace\s*\{[^}]*height:\s*clamp\(680px,\s*calc\(100dvh - 190px\),\s*900px\)[^}]*align-items:\s*stretch/u);
  assert.match(styles, /\.family-column\s*\{[^}]*height:\s*100%[^}]*min-height:\s*0/u);
  assert.match(styles, /\.family-list\s*\{[^}]*display:\s*grid[^}]*grid-template-rows:\s*minmax\(0,\s*1fr\) auto auto/u);
  assert.match(styles, /\.family-list\s*\{[^}]*height:\s*100%/u);
  assert.match(styles, /\.viewer\s*\{[^}]*height:\s*100%[^}]*overflow:\s*auto/u);
  assert.match(styles, /\.family-table-scroll\s*\{[^}]*overflow:\s*auto/u);
});

test('narrow layouts use a bounded result pane and remove low-priority table columns', () => {
  const html = fs.readFileSync(path.join(docs, 'index.html'), 'utf8');
  const styles = fs.readFileSync(path.join(docs, 'styles.css'), 'utf8');

  assert.match(html, /id="family-column"/u);
  assert.match(html, /id="back-to-results"/u);
  assert.match(styles, /@media \(max-width:\s*1000px\)[\s\S]*?\.workspace\s*\{[^}]*height:\s*auto/u);
  assert.match(styles, /@media \(max-width:\s*1000px\)[\s\S]*?\.family-column\s*\{[^}]*height:\s*clamp\(520px,\s*65dvh,\s*620px\)/u);
  assert.match(styles, /@media \(max-width:\s*600px\)[\s\S]*?th:nth-child\(5\)[\s\S]*?display:\s*none/u);
  assert.match(styles, /@media \(max-width:\s*600px\)[\s\S]*?\.constraint small\s*\{[^}]*display:\s*none/u);
});

test('very narrow viewports use a compact masthead without the long introduction', () => {
  const styles = fs.readFileSync(path.join(docs, 'styles.css'), 'utf8');
  const mobileRules = styles.match(/@media \(max-width:\s*600px\)\s*\{[\s\S]*\n\}/u)?.[0] ?? '';
  const paragraphRule = mobileRules.match(/\.masthead p\s*\{[^}]*\}/u)?.[0] ?? '';
  const eyebrowRule = mobileRules.match(/\.eyebrow\s*\{[^}]*\}/u)?.[0] ?? '';

  assert.match(paragraphRule, /display:\s*none/u);
  assert.match(eyebrowRule, /white-space:\s*nowrap/u);
  assert.match(eyebrowRule, /letter-spacing:\s*\.09em/u);
});

test('desktop masthead keeps the introduction wider than the summary', {skip: !fs.existsSync(edge)}, () => {
  const fixturePath = path.join(os.tmpdir(), `parkfield-masthead-${process.pid}.html`);
  const stylesheet = new URL(`file://${path.join(docs, 'styles.css')}`).href;
  fs.writeFileSync(fixturePath, `<!doctype html>
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <link rel="stylesheet" href="${stylesheet}">
    <header class="masthead">
      <div class="masthead-copy">
        <div class="eyebrow">2004–2014 · Five stations · 20 Hz</div>
        <h1>Parkfield Family Atlas</h1>
        <p>Explore ten years of cross-station waveform families produced by a deterministic, catalog-independent signal-discovery workflow.</p>
      </div>
      <div class="summary">
        <div><strong>26,783</strong><span>Strong families · +11,784 from Broad N</span></div>
        <div><strong>17,941</strong><span>Weak families · +4,672 from Broad N</span></div>
        <div><strong>10,685</strong><span>Unverified Broad candidates</span></div>
        <div><strong>90,584</strong><span>Source memberships</span></div>
        <div><strong>5</strong><span>Fixed-UTC stations</span></div>
      </div>
    </header>
    <script>
      const copy = document.querySelector('.masthead-copy').getBoundingClientRect();
      const summary = document.querySelector('.summary').getBoundingClientRect();
      document.body.dataset.layout = JSON.stringify({copyWidth: copy.width, summaryWidth: summary.width});
    </script>`);

  try {
    const result = spawnSync(edge, [
      '--headless=new',
      '--disable-gpu',
      '--no-first-run',
      '--allow-file-access-from-files',
      '--window-size=1280,720',
      '--dump-dom',
      new URL(`file://${fixturePath}`).href,
    ], {encoding: 'utf8'});
    assert.equal(result.status, 0, result.stderr);
    const match = result.stdout.match(/data-layout="([^"]+)"/u);
    assert.ok(match, 'headless browser should report masthead column widths');
    const layout = JSON.parse(match[1].replaceAll('&quot;', '"'));
    assert.ok(layout.copyWidth >= 600, `introduction collapsed to ${layout.copyWidth}px`);
    assert.ok(layout.summaryWidth <= 520, `summary expanded to ${layout.summaryWidth}px`);
  } finally {
    fs.rmSync(fixturePath, {force: true});
  }
});

test('public indexes and waveform shards exclude exact-unity similarity families', () => {
  const weak = readJsonGzip('data/weak-index-v1.json.gz');
  const strong = readJsonGzip('data/strong-index-v1.json.gz');
  const broad = readJsonGzip('data/broad-index-v1.json.gz');
  const summary = JSON.parse(fs.readFileSync(path.join(docs, 'data/atlas-summary.json'), 'utf8'));
  const manifest = JSON.parse(fs.readFileSync(path.join(docs, 'data/waveforms/manifest.json'), 'utf8'));
  const firstShard = readShardHeader('data/waveforms/weak-ranks-000001-000100.bin.gz');

  assert.equal(weak.rows.some(row => Number(row[6]) === 1), false);
  assert.equal(strong.rows.some(row => Number(row[6]) === 1), false);
  assert.equal(broad.rows.some(row => Number(row[6]) === 1), false);
  assert.equal(weak.rows.length, 17_941);
  assert.equal(strong.rows.length, 26_783);
  assert.equal(summary.weakFamilyCount, 17_941);
  assert.equal(summary.promotedStrongCoreCount, 11_784);
  assert.equal(summary.promotedWeakExtensionCount, 4_672);
  assert.equal(summary.broadCommunityCount, 10_685);
  assert.equal(broad.rows.length, 10_685);

  const removed = new Set(['W08242', 'W01881', 'W08243']);
  assert.equal(firstShard.families.some(family => removed.has(family.familyId)), false);
  assert.equal(manifest[0].family_count, 97);
});

test('the revised first PDF and browser indexes have cache-safe public references', () => {
  const weak = readJsonGzip('data/weak-index-v1.json.gz');
  const app = fs.readFileSync(path.join(docs, 'js/app.js'), 'utf8');
  const firstPdfRows = weak.rows.filter(row => Number(row[14]) === 0);

  assert.match(weak.pdf[0], /weak-ranks-000004-000100-cc0\.9968-0\.9751\.pdf$/u);
  assert.deepEqual(firstPdfRows.map(row => Number(row[15])), Array.from({length: 97}, (_, index) => index + 1));
  assert.match(app, /weak-index-v1\.json\.gz\?v=4/u);
  assert.match(app, /strong-index-v1\.json\.gz\?v=4/u);
  assert.match(app, /broad-index-v1\.json\.gz\?v=4/u);
  assert.match(app, /atlas-summary\.json\?v=4/u);
});
