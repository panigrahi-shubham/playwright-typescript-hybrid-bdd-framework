// Small helpers for writing video scenes as HTML.
// Every animated element carries data-a (animation), data-at (the caption it starts with) and data-d
// (seconds after that caption starts). data-out makes it leave when another caption starts.
import hljs from 'highlight.js';

export interface Scene {
  section: string;           // e.g. "1.3"
  title: string;             // shown in the scene header
  captions: string[];        // the narration, one caption at a time
  html: string;              // the scene body
  intro?: boolean;           // no header (title and closing scenes)
}

/** What a scenes file says about its video. */
export interface VideoMeta {
  name: string;              // output file name without extension, e.g. "part2-playwright"
  brand: string;             // shown top right after "Playwright + TypeScript ·"
  title: string;             // MP4 title metadata
}

export type Anim = 'up' | 'fade' | 'left' | 'right' | 'pop' | 'type' | 'grow' | 'growy' | 'draw';

/** Attributes for an element that appears with caption `at`, `d` seconds in. */
export const a = (at: number, d = 0, kind: Anim = 'up', len?: number) =>
  `data-a="${kind}" data-at="${at}" data-d="${d}"${len ? ` data-len="${len}"` : ''}`;
/** Attributes that make an element leave when caption `k` starts. */
export const out = (k: number, d = 0) => ` data-out="${k}" data-od="${d}"`;

export const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** Inline code with syntax colours. */
export const ic = (src: string, lang = 'typescript') => `<code class="ic">${hljs.highlight(src, { language: lang, ignoreIllegals: true }).value}</code>`;

interface CodeOptions {
  d?: number;                 // delay of the first line
  speed?: number;             // typing speed factor (1 = normal, 2 = twice as fast)
  lang?: string;
  size?: number;              // font size in px
  cls?: string;               // extra classes for the block
  style?: string;
  title?: string;             // file name shown above the code
  marks?: { line: number; at: number; d?: number; out?: number; tone?: 'blue' | 'red' | 'green' | 'amber' }[];
}

/** A code block whose lines are typed in one after another, starting with caption `at`. */
export function code(lines: string[], at: number, o: CodeOptions = {}): string {
  const lang = o.lang ?? 'typescript';
  let t = o.d ?? 0.2;
  const speed = o.speed ?? 1;
  const rows = lines.map((line, i) => {
    const len = Math.min(1.1, Math.max(0.22, line.length * 0.026)) / speed;
    const html = line.trim() === '' ? '&nbsp;' : lang === 'text' ? esc(line) : hljs.highlight(line, { language: lang, ignoreIllegals: true }).value;
    const marks = (o.marks ?? []).filter(m => m.line === i)
      .map(m => `<span class="mark ${m.tone ?? 'blue'}" ${a(m.at, m.d ?? 0, 'fade', 0.35)}${m.out !== undefined ? out(m.out) : ''}></span>`).join('');
    const row = `<div class="ln">${marks}<span class="lt" ${a(at, Number(t.toFixed(2)), 'type', Number(len.toFixed(2)))}>${html}</span></div>`;
    t += line.trim() === '' ? 0.08 : len * 0.9 + 0.06;
    return row;
  });
  const title = o.title ? `<div class="file" ${a(at, Math.max(0, (o.d ?? 0.2) - 0.15), 'fade')}>${esc(o.title)}</div>` : '';
  const show = a(at, Math.max(0, (o.d ?? 0.2) - 0.3), 'fade', 0.35);
  return `<div class="codewrap ${o.cls ?? ''}" style="${o.style ?? ''}" ${show}>${title}<pre class="code" style="font-size:${o.size ?? 26}px">${rows.join('')}</pre></div>`;
}
