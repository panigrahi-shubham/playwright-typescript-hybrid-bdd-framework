// Renders a motion-graphics video from a scene file: HTML scenes, a deterministic timeline,
// Chromium screenshots for every frame, and ffmpeg to encode H.264 MP4.
//
//   npx tsx video/render.ts part2                 full video → ../videos/part2-playwright.mp4 (+ .srt)
//   npx tsx video/render.ts part2 --preview 12,95 only PNG stills at those seconds (for checking)
//   npx tsx video/render.ts part2 --html          only write the HTML (open it and call render(t) in the console)
// The part defaults to part1. Each part is a file video/<name>.scenes.ts listed in PARTS.
//
// Needs ffmpeg on the PATH. Set PW_CHROMIUM_PATH if Chromium is installed in a non-standard place.
import { chromium } from '@playwright/test';
import { spawn, execFileSync } from 'node:child_process';
import { mkdir, writeFile, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import type { Scene, VideoMeta } from './kit';
import { speakable } from './speech';

const FPS = 30;
const W = 1920, H = 1080;
const OUT_DIR = path.resolve(__dirname, '..', '..', 'videos');
const PARTS: Record<string, string> = { part1: './part1-typescript.scenes', part2: './part2-playwright.scenes' };
let scenes: Scene[] = [];
let meta: VideoMeta;

/** How long a caption stays on screen: about 2.6 words a second, plus time to look at the picture. */
const captionSeconds = (text: string) => Math.min(12, Math.max(4.5, text.split(/\s+/).length / 3 + 1.4));

interface Timed extends Scene { start: number; dur: number; capStart: number[]; capDur: number[] }

/** The latest moment, after its caption starts, that an element of caption k finishes animating. */
function animationEnds(html: string, captions: number): number[] {
  const ends = new Array(captions).fill(0);
  for (const m of html.matchAll(/data-at="(\d+)" data-d="([\d.]+)"(?: data-len="([\d.]+)")?/g)) {
    const k = Number(m[1]);
    if (k < captions) ends[k] = Math.max(ends[k], Number(m[2]) + Number(m[3] ?? 0.6));
  }
  return ends;
}

/** voice: seconds of narration per caption id ("scene-caption"), when a voice-over is made. */
function timeline(list: Scene[], voice?: Record<string, number>): { timed: Timed[]; total: number } {
  let t = 0;
  const timed = list.map((s, si) => {
    const ends = animationEnds(s.html, s.captions.length);
    const capDur = s.captions.map((c, k) => voice
      ? Math.max(voice[`${si}-${k}`] + 0.9, ends[k] + 1.2, 3.5)   // the voice sets the pace; animations still finish
      : captionSeconds(c));
    capDur[capDur.length - 1] += 0.8;                       // let the last picture settle
    const capStart = capDur.map((_, i) => capDur.slice(0, i).reduce((x, y) => x + y, 0.5));
    const dur = 0.5 + capDur.reduce((x, y) => x + y, 0);
    const out = { ...s, start: t, dur, capStart, capDur };
    t += dur;
    return out;
  });
  return { timed, total: t };
}

/** Speaks every caption with Kokoro (video/narrate.py) and returns each caption's length in seconds. */
async function makeVoice(dir: string): Promise<Record<string, number>> {
  const lines = scenes.flatMap((s, si) => s.captions.map((c, k) => ({ id: `${si}-${k}`, text: speakable(c) })));
  await mkdir(dir, { recursive: true });
  const file = path.join(dir, 'lines.json');
  await writeFile(file, JSON.stringify(lines, null, 2));
  console.log(`Voice-over: ${lines.length} lines with Kokoro (${process.env.KOKORO_VOICE ?? 'af_heart'})…`);
  const out = execFileSync('python3', [path.join(__dirname, 'narrate.py'), 'speak', file, dir], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'], maxBuffer: 1 << 24 });
  return JSON.parse(out.trim().split('\n').pop()!);
}

const CSS = `
* { box-sizing: border-box; margin: 0; padding: 0; }
html, body { width: ${W}px; height: ${H}px; overflow: hidden; background: #0b1624; }
body { font-family: Inter, "DejaVu Sans", "Noto Color Emoji", sans-serif; color: #e9f0f7; -webkit-font-smoothing: antialiased; }
#bg { position: absolute; inset: 0; background:
  radial-gradient(1200px 700px at 85% -10%, rgba(49,120,198,.35), transparent 60%),
  radial-gradient(900px 600px at -10% 110%, rgba(74,155,230,.18), transparent 60%), #0b1624; }
#grid { position: absolute; inset: 0; background-image: linear-gradient(rgba(255,255,255,.035) 1px, transparent 1px),
  linear-gradient(90deg, rgba(255,255,255,.035) 1px, transparent 1px); background-size: 48px 48px; }
#brand { position: absolute; top: 46px; right: 64px; font-size: 20px; color: #7f9bb8; letter-spacing: .06em; display: flex; gap: 12px; align-items: center; }
#brand b { background: #3178c6; color: #fff; border-radius: 6px; padding: 2px 8px; font-size: 16px; }
.scene { position: absolute; inset: 0; opacity: 0; display: none; }
.hdr { position: absolute; top: 48px; left: 120px; display: flex; align-items: center; gap: 22px; }
.hdr .sec { font: 700 26px/1 "JetBrains Mono", monospace; color: #0b1624; background: #6fb4f0; padding: 10px 14px; border-radius: 10px; }
.hdr h2 { font: 700 46px/1.1 "Inter Display", Inter, sans-serif; letter-spacing: -0.01em; }
.hdr .line { position: absolute; left: 0; top: 78px; width: 140px; height: 4px; border-radius: 4px; background: #3178c6; }
.body { position: absolute; top: 190px; left: 120px; right: 120px; bottom: 250px; }
#cap { position: absolute; left: 50%; bottom: 62px; transform: translateX(-50%); width: 1560px; min-height: 132px;
  background: rgba(6,14,24,.82); border: 1px solid rgba(111,180,240,.22); border-left: 6px solid #4a9be6; border-radius: 16px;
  padding: 24px 36px; display: flex; align-items: center; }
#capText { font-size: 33px; line-height: 1.42; color: #f3f7fb; font-weight: 450; }
#capText code, #capText b { font-family: "JetBrains Mono", monospace; font-weight: 600; color: #9fd0ff; font-size: .92em; }
#bar { position: absolute; left: 0; bottom: 0; height: 8px; width: 100%; background: rgba(255,255,255,.06); }
#barFill { height: 100%; width: 0; background: linear-gradient(90deg, #3178c6, #6fb4f0); }
.tick { position: absolute; bottom: 0; width: 2px; height: 8px; background: rgba(11,22,36,.9); }
#secLabel { position: absolute; bottom: 18px; left: 120px; font-size: 16px; color: #6d87a2; letter-spacing: .08em; text-transform: uppercase; }
/* building blocks */
.row { display: flex; gap: 40px; align-items: flex-start; }
.col { display: flex; flex-direction: column; gap: 22px; }
.center { display: flex; align-items: center; justify-content: center; }
.fill { position: absolute; inset: 0; }
.card { background: rgba(14,30,48,.92); border: 1px solid rgba(111,180,240,.22); border-radius: 18px; padding: 22px 26px; }
.card h4 { font-size: 26px; margin-bottom: 8px; }
.card p, .card li { font-size: 23px; line-height: 1.45; color: #c8d6e5; }
.card ul { padding-left: 26px; }
.muted { color: #8aa3bd; }
.good { color: #5fd38d !important; } .bad { color: #ff7b72 !important; } .warn { color: #f2cc60 !important; } .info { color: #79c0ff !important; }
.bgood { border-color: rgba(95,211,141,.55) !important; } .bbad { border-color: rgba(255,123,114,.6) !important; } .bwarn { border-color: rgba(242,204,96,.55) !important; } .binfo { border-color: rgba(121,192,255,.55) !important; }
.pill { display: inline-flex; align-items: center; gap: 10px; border-radius: 999px; padding: 10px 20px; font-size: 22px;
  background: rgba(49,120,198,.18); border: 1px solid rgba(111,180,240,.4); color: #dbe9f7; }
.pill.bad { background: rgba(255,123,114,.12); border-color: rgba(255,123,114,.5); }
.pill.good { background: rgba(95,211,141,.12); border-color: rgba(95,211,141,.5); }
.mono { font-family: "JetBrains Mono", monospace; }
.big { font: 600 40px/1.3 "JetBrains Mono", monospace; }
.huge { font: 800 64px/1.1 "Inter Display", Inter, sans-serif; letter-spacing: -0.02em; }
.label { font-size: 18px; letter-spacing: .14em; text-transform: uppercase; color: #7f9bb8; font-weight: 600; }
.note { position: absolute; font-size: 21px; line-height: 1.35; color: #0b1624; background: #f2cc60; border-radius: 10px; padding: 8px 14px; font-weight: 600; white-space: nowrap; }
.note.blue { background: #79c0ff; } .note.green { background: #5fd38d; } .note.red { background: #ff7b72; }
.arrow { position: absolute; height: 4px; background: #6fb4f0; border-radius: 4px; transform-origin: left center; }
.arrow::after { content: ""; position: absolute; right: -4px; top: -8px; border-left: 16px solid #6fb4f0; border-top: 10px solid transparent; border-bottom: 10px solid transparent; }
.varrow { position: absolute; width: 4px; background: #6fb4f0; border-radius: 4px; transform-origin: center top; }
.varrow::after { content: ""; position: absolute; bottom: -4px; left: -8px; border-top: 16px solid #6fb4f0; border-left: 10px solid transparent; border-right: 10px solid transparent; }
.check { display: inline-flex; width: 38px; height: 38px; border-radius: 50%; align-items: center; justify-content: center; font-weight: 800; font-size: 24px; color: #0b1624; }
.check.ok { background: #5fd38d; } .check.no { background: #ff7b72; }
.chip { font: 600 24px/1 "JetBrains Mono", monospace; padding: 14px 18px; border-radius: 12px; background: #13263c; border: 1px solid rgba(111,180,240,.3); }
.chip.f { border-color: rgba(255,123,114,.55); color: #ffb4ae; } .chip.t { border-color: rgba(95,211,141,.55); color: #a9efc4; }
/* code */
.codewrap { position: relative; }
.file { font: 600 19px/1 "JetBrains Mono", monospace; color: #9fb7cf; background: #13263c; display: inline-block; padding: 10px 16px; border-radius: 10px 10px 0 0; border: 1px solid rgba(111,180,240,.2); border-bottom: 0; }
pre.code { font-family: "JetBrains Mono", monospace; line-height: 1.55; background: #08121e; border: 1px solid rgba(111,180,240,.22);
  border-radius: 16px; padding: 24px 28px; color: #d6e2ee; font-variant-ligatures: none; font-feature-settings: "liga" 0, "calt" 0; }
.file + pre.code { border-top-left-radius: 0; }
.ln { position: relative; white-space: pre; }
.lt { position: relative; z-index: 1; display: inline-block; }
.mark { position: absolute; left: -14px; right: -14px; top: 0; bottom: 0; border-radius: 6px; z-index: 0; }
.mark.blue { background: rgba(121,192,255,.16); box-shadow: inset 4px 0 #79c0ff; }
.mark.red { background: rgba(255,123,114,.16); box-shadow: inset 4px 0 #ff7b72; }
.mark.green { background: rgba(95,211,141,.15); box-shadow: inset 4px 0 #5fd38d; }
.mark.amber { background: rgba(242,204,96,.15); box-shadow: inset 4px 0 #f2cc60; }
code.ic { font-family: "JetBrains Mono", monospace; font-size: .92em; background: rgba(8,18,30,.8); border: 1px solid rgba(111,180,240,.22); border-radius: 8px; padding: 2px 8px; font-variant-ligatures: none; }
.hljs-keyword, .hljs-meta .hljs-keyword, .hljs-doctag, .hljs-template-tag { color: #ff7b72; }
.hljs-type, .hljs-title.class_ { color: #ffa657; }
.hljs-title, .hljs-title.function_ { color: #d2a8ff; }
.hljs-attr, .hljs-attribute, .hljs-literal, .hljs-meta, .hljs-number, .hljs-operator, .hljs-variable { color: #79c0ff; }
.hljs-regexp, .hljs-string, .hljs-meta .hljs-string { color: #a5d6ff; }
.hljs-built_in, .hljs-symbol { color: #ffa657; }
.hljs-comment, .hljs-code { color: #8b9eb3; font-style: italic; }
.hljs-name, .hljs-quote, .hljs-selector-tag { color: #7ee787; }
.hljs-params { color: #e6edf3; }
/* no programming ligatures anywhere: show == and === as typed */
* { font-variant-ligatures: none !important; font-feature-settings: "liga" 0, "calt" 0 !important; }
/* intro */
.pwlogo { width: 150px; height: 150px; border-radius: 34px; position: relative; background: linear-gradient(135deg, #2ead5f, #1f7a44); box-shadow: 0 30px 80px rgba(46,173,95,.4); }
.pwlogo span { position: absolute; left: 0; right: 0; top: 50%; transform: translateY(-52%); text-align: center; font-size: 76px; color: #fff; padding-left: 10px; }
.intro { position: absolute; left: 160px; top: 150px; right: 160px; }
.tslogo { width: 150px; height: 150px; background: #3178c6; border-radius: 22px; position: relative; box-shadow: 0 30px 80px rgba(49,120,198,.45); }
.tslogo span { position: absolute; right: 16px; bottom: 8px; font: 800 70px/1 "Inter Display", Inter, sans-serif; color: #fff; letter-spacing: -0.04em; }
.kicker { font-size: 22px; letter-spacing: .26em; text-transform: uppercase; color: #8fc3f2; font-weight: 600; }
.intro h1 { font: 800 112px/1.0 "Inter Display", Inter, sans-serif; letter-spacing: -0.03em; }
.intro h1 span { color: #6fb4f0; }
.intro .sub { font-size: 32px; line-height: 1.45; color: #c9dbed; max-width: 1150px; }
`;

const ENGINE = `
const clamp = p => p < 0 ? 0 : p > 1 ? 1 : p;
const ease = p => 1 - Math.pow(1 - clamp(p), 3);
const back = p => { p = clamp(p); const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(p - 1, 3) + c1 * Math.pow(p - 1, 2); };
const LEN = { up: .6, fade: .5, left: .6, right: .6, pop: .55, type: .6, grow: .8, growy: .8, draw: 1 };
let S = [], TOTAL = 0;
window.setup = (timed, total) => {
  TOTAL = total;
  S = timed.map((s, i) => {
    const el = document.getElementById('s' + i);
    const items = [...el.querySelectorAll('[data-a]')].map(e => ({
      e, kind: e.dataset.a, at: +e.dataset.at, d: +e.dataset.d, len: +(e.dataset.len || LEN[e.dataset.a] || .6),
      out: e.dataset.out === undefined ? null : +e.dataset.out, od: +(e.dataset.od || 0)
    }));
    items.forEach(it => { if (it.kind === 'grow') it.e.style.transformOrigin = 'left center'; if (it.kind === 'growy') it.e.style.transformOrigin = 'center top'; });
    return { ...s, el, items };
  });
  const bar = document.getElementById('bar');
  S.forEach(s => { if (s.start > 0) { const t = document.createElement('div'); t.className = 'tick'; t.style.left = (s.start / total * 100) + '%'; bar.append(t); } });
};
window.render = (T) => {
  let current = null;
  for (const s of S) {
    const local = T - s.start;
    const on = local >= 0 && local < s.dur;
    if (!on) { s.el.style.display = 'none'; continue; }
    current = s;
    s.el.style.display = 'block';
    const first = s === S[0], last = s === S[S.length - 1];
    s.el.style.opacity = Math.min(first ? 1 : clamp(local / .45), last ? 1 : clamp((s.dur - local) / .45));
    for (const it of s.items) {
      const start = s.capStart[it.at] + it.d;
      const p = (local - start) / it.len, e = ease(p);
      let op = p <= 0 ? 0 : 1, tf = '', clip = '';
      switch (it.kind) {
        case 'up': op = e; tf = 'translateY(' + ((1 - e) * 28).toFixed(2) + 'px)'; break;
        case 'fade': op = e; break;
        case 'left': op = e; tf = 'translateX(' + ((1 - e) * -44).toFixed(2) + 'px)'; break;
        case 'right': op = e; tf = 'translateX(' + ((1 - e) * 44).toFixed(2) + 'px)'; break;
        case 'pop': op = clamp(p * 2); tf = 'scale(' + (0.82 + 0.18 * back(p)).toFixed(4) + ')'; break;
        case 'type': clip = 'inset(-4px ' + ((1 - clamp(p)) * 100).toFixed(2) + '% -4px 0)'; break;
        case 'grow': tf = 'scaleX(' + e.toFixed(4) + ')'; op = p <= 0 ? 0 : 1; break;
        case 'growy': tf = 'scaleY(' + e.toFixed(4) + ')'; op = p <= 0 ? 0 : 1; break;
        case 'draw': it.e.style.strokeDashoffset = (1 - e).toFixed(4); op = p <= 0 ? 0 : 1; break;
      }
      if (it.out !== null) {
        const q = ease((local - s.capStart[it.out] - it.od) / .4);
        op *= 1 - q;
        if (q > 0) tf += ' translateY(' + (-q * 18).toFixed(2) + 'px)';
      }
      it.e.style.opacity = op.toFixed(3);
      it.e.style.transform = tf;
      if (it.kind === 'type') it.e.style.clipPath = clip;
    }
  }
  const cap = document.getElementById('capText'), box = document.getElementById('cap');
  if (current) {
    const local = T - current.start;
    let k = 0; current.capStart.forEach((c, i) => { if (local >= c) k = i; });
    const cs = current.capStart[k], ce = cs + current.capDur[k];
    if (cap.dataset.k !== current.el.id + k) { cap.innerHTML = current.captions[k]; cap.dataset.k = current.el.id + k; }
    const lastCap = current === S[S.length - 1] && k === current.captions.length - 1;
    box.style.opacity = local < .5 ? 0 : Math.min(clamp((local - cs) / .3), lastCap ? 1 : clamp((ce - local) / .25)).toFixed(3);
    document.getElementById('secLabel').textContent = current.intro ? '' : current.section + '  ·  ' + current.title.replace(/<[^>]+>/g, '');
  }
  document.getElementById('barFill').style.width = (T / TOTAL * 100).toFixed(3) + '%';
};
`;

function pageHtml(timed: Timed[]): string {
  const body = timed.map((s, i) => `<div class="scene" id="s${i}">${s.intro ? '' : `<div class="hdr" data-a="left" data-at="0" data-d="0"><span class="sec">${s.section}</span><h2>${s.title}</h2><span class="line"></span></div>`}
<div class="body">${s.html}</div></div>`).join('\n');
  return `<!DOCTYPE html><html><head><meta charset="utf-8"><style>${CSS}</style></head><body>
<div id="bg"></div><div id="grid"></div><div id="brand"><b>TS</b> Playwright + TypeScript · ${meta.brand}</div>
${body}
<div id="cap"><div id="capText"></div></div><div id="secLabel"></div><div id="bar"><div id="barFill"></div></div>
<script>${ENGINE}</script></body></html>`;
}

/** Captions as SubRip subtitles, so players can show the narration too. */
function srt(timed: Timed[]): string {
  const ts = (t: number) => {
    const ms = Math.round(t * 1000), h = Math.floor(ms / 3600000), m = Math.floor(ms / 60000) % 60, s = Math.floor(ms / 1000) % 60;
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')},${String(ms % 1000).padStart(3, '0')}`;
  };
  let n = 0;
  return timed.flatMap(s => s.captions.map((c, k) => {
    const st = s.start + s.capStart[k], en = st + s.capDur[k] - 0.2;
    return `${++n}\n${ts(st)} --> ${ts(en)}\n${c.replace(/<[^>]+>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&')}\n`;
  })).join('\n');
}

async function renderSegment(html: string, timed: Timed[], total: number, from: number, to: number, file: string): Promise<void> {
  const browser = await chromium.launch(process.env.PW_CHROMIUM_PATH ? { executablePath: process.env.PW_CHROMIUM_PATH } : {});
  const page = await browser.newPage({ viewport: { width: W, height: H } });
  await page.setContent(html);
  await page.evaluate(() => document.fonts.ready);
  await page.evaluate(([t, tot]) => (window as any).setup(t, tot), [timed, total] as const);
  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-',
    '-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-pix_fmt', 'yuv420p', '-r', String(FPS), file], { stdio: ['pipe', 'inherit', 'inherit'] });
  const done = new Promise<void>((res, rej) => ff.on('close', c => (c === 0 ? res() : rej(new Error(`ffmpeg exited ${c}`)))));
  for (let f = from; f < to; f++) {
    await page.evaluate(t => (window as any).render(t), f / FPS);
    const jpg = await page.screenshot({ type: 'jpeg', quality: 92 });
    if (!ff.stdin.write(jpg)) await new Promise(r => ff.stdin.once('drain', r));
    if (from === 0 && f % 300 === 0) console.log(`  segment 1: ${Math.round(((f - from) / (to - from)) * 100)}%`);
  }
  ff.stdin.end();
  await done;
  await browser.close();
}

async function main(): Promise<void> {
  const all = process.argv.slice(2);
  const part = all.find(x => x in PARTS) ?? 'part1';
  const args = all.filter(x => x !== part);
  ({ scenes, meta } = await import(PARTS[part]));
  const NAME = meta.name;
  await mkdir(OUT_DIR, { recursive: true });
  // With KOKORO_DIR set (and no --silent) every caption is spoken and the video follows the voice.
  const voiceDir = path.join(OUT_DIR, '.voice', part);
  const voice = process.env.KOKORO_DIR && !args.includes('--silent') ? await makeVoice(voiceDir) : undefined;
  const { timed, total } = timeline(scenes, voice);
  const html = pageHtml(timed);
  console.log(`${scenes.length} scenes, ${timed.reduce((n, s) => n + s.captions.length, 0)} captions, ${Math.floor(total / 60)} min ${Math.round(total % 60)} s`);

  if (args[0] === '--times') { timed.forEach((s, i) => console.log(i, s.section, s.start.toFixed(1), s.capStart.map(c => (s.start + c).toFixed(1)).join(' '))); return; }
  if (args[0] === '--html') { await writeFile(path.join(OUT_DIR, `${NAME}.html`), html); return; }
  if (args[0] === '--preview') {
    const browser = await chromium.launch(process.env.PW_CHROMIUM_PATH ? { executablePath: process.env.PW_CHROMIUM_PATH } : {});
    const page = await browser.newPage({ viewport: { width: W, height: H } });
    await page.setContent(html);
    await page.evaluate(() => document.fonts.ready);
    await page.evaluate(([t, tot]) => (window as any).setup(t, tot), [timed, total] as const);
    const dir = args[2] ?? path.join(OUT_DIR, 'preview');
    await mkdir(dir, { recursive: true });
    const times = args[1] === 'scenes' ? timed.map(s => s.start + s.dur - 0.9) : args[1].split(',').map(Number);
    for (const t of times) {
      await page.evaluate(x => (window as any).render(x), t);
      await page.screenshot({ path: path.join(dir, `t${t.toFixed(1).padStart(6, '0')}.png`) });
    }
    await browser.close();
    console.log(`Wrote ${times.length} stills to ${dir}`);
    return;
  }

  const frames = Math.ceil(total * FPS);
  const workers = Math.max(1, Math.min(4, os.cpus().length));
  const tmp = path.join(OUT_DIR, '.segments');
  await mkdir(tmp, { recursive: true });
  const per = Math.ceil(frames / workers);
  const segs = Array.from({ length: workers }, (_, i) => ({ from: i * per, to: Math.min(frames, (i + 1) * per), file: path.join(tmp, `seg${i}.mp4`) }));
  console.log(`Rendering ${frames} frames with ${workers} workers…`);
  const t0 = Date.now();
  await Promise.all(segs.map(s => renderSegment(html, timed, total, s.from, s.to, s.file)));
  await writeFile(path.join(tmp, 'list.txt'), segs.map(s => `file '${s.file}'`).join('\n'));
  const mp4 = path.join(OUT_DIR, `${NAME}.mp4`);
  let audio = ['-f', 'lavfi', '-i', 'anullsrc=channel_layout=stereo:sample_rate=48000'];
  if (voice) {
    const plan = timed.flatMap((s, si) => s.captions.map((_, k) => ({ file: path.join(voiceDir, `${si}-${k}.wav`), start: s.start + s.capStart[k] + 0.25 })));
    await writeFile(path.join(tmp, 'plan.json'), JSON.stringify(plan));
    const wav = path.join(tmp, 'voice.wav');
    execFileSync('python3', [path.join(__dirname, 'narrate.py'), 'mix', path.join(tmp, 'plan.json'), String(total), wav], { stdio: 'inherit' });
    audio = ['-i', wav];
  }
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', path.join(tmp, 'list.txt'),
    ...audio, '-map', '0:v', '-map', '1:a', '-shortest',
    '-c:v', 'copy', ...(voice ? ['-af', 'loudnorm=I=-16:TP=-1.5:LRA=11'] : []), '-c:a', 'aac', '-b:a', voice ? '160k' : '64k', '-ar', '48000', '-movflags', '+faststart',
    '-metadata', `title=${meta.title}`, mp4]);
  await writeFile(path.join(OUT_DIR, `${NAME}.srt`), srt(timed));
  await rm(tmp, { recursive: true, force: true });
  console.log(`Wrote ${path.relative(process.cwd(), mp4)} in ${Math.round((Date.now() - t0) / 1000)} s`);
}

main().catch(e => { console.error(e); process.exit(1); });
