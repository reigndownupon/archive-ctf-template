import { copyFile, mkdir, mkdtemp, readFile, rename, rm, stat, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { releaseForm } from './seal.mjs';
import { film } from './film.mjs';

const repo = fileURLToPath(new URL('../', import.meta.url));
const [configPath, outputPath] = process.argv.slice(2);
if (!configPath || !outputPath || process.argv.length !== 4) {
  throw new Error('Usage: node tools/build.mjs round.local.json rounds/my-event');
}
const cfg = JSON.parse(await readFile(configPath, 'utf8'));
function checkWords(words) {
  return Array.isArray(words) && words.length === 4 &&
    words.every(word => typeof word === 'string' && /^[a-z]{1,10}$/.test(word));
}
if (!checkWords(cfg.words) || !checkWords(cfg.decoyWords) || cfg.words.join('_') === cfg.decoyWords.join('_')) {
  throw new Error('Provide distinct real and decoy sequences of four lowercase words, each 1–10 letters.');
}
if (!Number.isInteger(cfg.approvedCamera) || cfg.approvedCamera < 1 || cfg.approvedCamera > 3 ||
    typeof cfg.prefix !== 'string' || !/^[A-Z][A-Z0-9]{0,11}$/.test(cfg.prefix)) {
  throw new Error('Use camera 1, 2 or 3 and a 1–12 character uppercase flag prefix.');
}
if (![cfg.title, cfg.brief].every(x => typeof x === 'string' && x.trim().length > 0)) {
  throw new Error('Provide a title and a player brief.');
}
const escape = s => s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
const validFlag = value => typeof value === 'string' && value.startsWith(cfg.prefix + '{') &&
  /^[A-Z][A-Z0-9]{0,11}\{[!-z|~]{1,96}\}$/.test(value) && !/[{}]/.test(value.slice(value.indexOf('{') + 1, -1));
if (![cfg.realFlag, cfg.decoyFlag].every(validFlag) || cfg.realFlag === cfg.decoyFlag) {
  throw new Error('Provide different realFlag and decoyFlag values, both using the configured prefix.');
}
const title = escape(cfg.title);
const release = releaseForm(cfg.words, cfg.decoyWords, cfg.realFlag, cfg.decoyFlag);
const cameras = [1,2,3];
const layout = (name, body, script) => `<!doctype html>
<html lang="en"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex,nofollow,noarchive">
<title>${name}</title><link rel="stylesheet" href="style.css">
<script src="${script}" defer></script>
</head><body><main>${body}</main></body></html>\n`;
const correction = 'The wall notice was copied from the training register. Camera ' + cfg.approvedCamera + ' was sealed at shift change. Use that reel for the release.';
const index = layout(title, `<h1>${title}</h1><p>${escape(cfg.brief)}</p>
<p>Use the evidence to open the release slip and report its mark exactly as printed.</p>
<aside class="notice"><strong>Desk notice</strong><p>The desk copy came from the training register.</p></aside>
<h2>Staff pinboard</h2><details><summary>Signed shift correction</summary><blockquote>${correction}</blockquote></details>
<h2>Camera reels</h2><p>Open a reel to play the moving pattern from its first word. Each word lasts three seconds. Close the reel to stop playback. For a still-text version, ask the organizer for the witness transcript.</p>
${cameras.map(n => `<details data-reel="cam${n}.png"><summary>Camera ${n}</summary><img class="camera" hidden width="256" height="56" alt="Moving dot footage from camera ${n}"></details>`).join('\n')}
<noscript><p>Open a camera image to play it: ${cameras.map(n=>`<a href="cam${n}.png">Camera ${n}</a>`).join(' · ')}.</p></noscript>
${release}
<script defer src="release.js"></script>
<h2>Desk records</h2><p><a href="desk-export.txt">Shift export</a> · <a href="night-shift.html">Staff arcade</a></p>
<p>Some records are forgeries. Send your first flag and the evidence you used to the organizer.</p>`, 'camera.js');
const cabinet = layout('Night Shift', `<h1>Night Shift</h1><p>Maintenance ticket: the cabinet issues souvenir slips. Find the stairs (<code>&gt;</code>) to reach the last floor. You start at <code>@</code>.</p>
<pre aria-label="Floor map"></pre><p id="note" role="status"></p>
<div class="pad"><button>north</button><button>south</button><button>west</button><button>east</button></div>
<p id="souvenir" hidden>Cabinet souvenir: shift complete. The training recording can be checked at the desk.</p><p><a href="index.html">Return to the desk</a></p>`, 'game.js');

const out = resolve(outputPath);
const docs = join(repo, 'docs');
if (out === docs || out.startsWith(docs + '/') || out.startsWith(docs + '\\')) throw new Error('Choose a private output directory outside docs/.');
try {
  await stat(out);
  throw new Error('The output already exists. Choose a fresh round directory.');
} catch (e) { if (e.code !== 'ENOENT') throw e; }
await mkdir(dirname(out), { recursive:true });
const temp = await mkdtemp(join(dirname(out), '.archive-build-'));
try {
  const site = join(temp, 'site');
  await mkdir(site);
  for (const asset of ['style.css', 'camera.js', 'game.js', 'release.js']) await copyFile(join(docs, asset), join(site, asset));
  await writeFile(join(site, 'index.html'), index);
  await writeFile(join(site, 'night-shift.html'), cabinet);
  await writeFile(join(site, 'desk-export.txt'), 'Shift export · training register\nSource: duplicate recording; mark held in release desk.\n');
  const transcript = [];
  for (const n of cameras) {
    const words = n === cfg.approvedCamera ? cfg.words : cfg.decoyWords;
    await writeFile(join(site, 'cam' + n + '.png'), film(words, n * 271));
    transcript.push('Camera ' + n + ': ' + words.join(' / '));
  }
  await writeFile(join(temp, 'host.txt'), [
    cfg.title, 'Scoring key: ' + cfg.realFlag, 'Forged: ' + cfg.decoyFlag, '',
    'Witness transcript to share on request (omit the scoring key above):',
    correction, ...transcript, '',
  ].join('\n'), {mode:0o600});
  await rename(temp, out);
} finally { await rm(temp, {recursive:true, force:true}); }
console.log('Copy the contents of ' + join(out, 'site') + ' to your web host. Keep host.txt with the organizer.');
