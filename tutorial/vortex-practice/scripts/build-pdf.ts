// Builds tutorial/playwright-tutorial.pdf from tutorial/playwright-tutorial.html (run `npm run book` first).
//
//   npm run book:pdf
//
// Chromium prints the book twice: the first pass finds the page of every chapter and section
// (from the PDF outline), the second pass prints the contents pages with those numbers. A cover
// page is printed on its own, without the page footer, and joined to the front.
// Needs python3 with pypdf (pip install pypdf) for page numbers and joining; without it you get
// the book without a cover and with a contents list that has no page numbers.
import { chromium, type Page } from '@playwright/test';
import { execFileSync } from 'node:child_process';
import { readFile, rm } from 'node:fs/promises';
import path from 'node:path';
import hljs from 'highlight.js';

const ROOT = path.resolve(__dirname, '..', '..');
const HTML = path.join(ROOT, 'playwright-tutorial.html');
const OUT = path.join(ROOT, 'playwright-tutorial.pdf');
const BODY = path.join(ROOT, '.book-body.pdf');
const COVER = path.join(ROOT, '.book-cover.pdf');
const TITLE = 'Playwright + TypeScript on Vortex QA';

const LANGS: Record<string, string> = { ts: 'typescript', jsonc: 'json', md: 'markdown', yml: 'yaml', sh: 'bash' };

const PRINT_CSS = `
@page { size: A4; margin: 17mm 16mm 19mm; }
:root { --fg:#1c1e21; --muted:#5b6168; --line:#dfe2e6; --accent:#1f5f99; --accent-soft:#e8f0f8; --code:#f6f8fa; }
html, body { background:#fff !important; color:var(--fg) !important; }
body { font: 10pt/1.55 Inter, "DejaVu Sans", "Noto Color Emoji", sans-serif; -webkit-print-color-adjust: exact; print-color-adjust: exact; hyphens: auto; }
nav { display:none !important; }
main { margin:0 !important; padding:0 !important; max-width:none !important; }
.chapter { border:0 !important; margin:0 !important; padding:0 !important; break-before: page; }
p, li { orphans: 3; widows: 3; }
h1, h2, h3, h4 { hyphens: manual; font-family: "Inter Display", Inter, sans-serif; break-after: avoid; break-inside: avoid; color:#111; }
h1 { font-size: 25pt; line-height:1.15; font-weight:700; letter-spacing:-0.01em; margin: 6mm 0 7mm; padding: 5mm 0 4mm;
     border-top: 3pt solid var(--accent); border-bottom: 0.6pt solid var(--line); }
h2 { font-size: 14pt; font-weight:650; color: var(--accent); margin: 8mm 0 2.5mm; padding-bottom: 1mm; border-bottom: 0.5pt solid var(--line); }
h3 { font-size: 11.5pt; font-weight:650; margin: 5.5mm 0 1.5mm; }
h4 { font-size: 10.5pt; margin: 4mm 0 1mm; }
h2 + *, h3 + *, h4 + * { break-before: avoid; }
p { margin: 0 0 2.6mm; }
ul, ol { margin: 0 0 2.8mm; padding-left: 6mm; } li { margin: 0.6mm 0; }
a { color: var(--accent) !important; text-decoration: none; }
strong { font-weight: 650; }
code, pre { hyphens: none !important; font-variant-ligatures: none; font-feature-settings: "liga" 0, "calt" 0; }
code { font: 8.4pt/1.45 "JetBrains Mono", "DejaVu Sans Mono", monospace !important; background: var(--code) !important;
       padding: 0.2mm 1.2mm !important; border-radius: 3px; border: 0.4pt solid #e6e9ed; }
pre { background: var(--code) !important; border: 0.5pt solid var(--line) !important; border-left: 2.5pt solid var(--accent) !important;
      border-radius: 4px !important; padding: 2.8mm 3.5mm !important; margin: 2mm 0 3.5mm !important; overflow: visible !important;
      white-space: pre-wrap; overflow-wrap: anywhere; }
pre code { font-size: 7.7pt !important; line-height: 1.5 !important; background: none !important; border: 0 !important; padding: 0 !important; white-space: pre-wrap; }
pre.short { break-inside: avoid; }
pre { font: 7.7pt/1.5 "JetBrains Mono", "DejaVu Sans Mono", monospace !important; }
code, pre, code *, pre * { font-variant-ligatures: none !important; font-feature-settings: "liga" 0, "calt" 0, "dlig" 0 !important; }
pre:has(> code.language-text), pre code.language-text { line-height: 1.2 !important; }
table { width: 100%; border-collapse: collapse; margin: 2.5mm 0 4mm !important; font-size: 8.6pt !important; line-height:1.45; }
thead { display: table-header-group; }
tr { break-inside: avoid; }
th { background: var(--accent-soft) !important; color: #0f3b63; font-weight: 650; }
th, td { border: 0.5pt solid #d4d9df !important; padding: 1.4mm 2.2mm !important; text-align:left; vertical-align: top; }
tbody tr:nth-child(even) td { background: #fafbfc; }
td code, th code { font-size: 7.8pt !important; }
blockquote { border-left: 2.5pt solid var(--accent) !important; background: var(--accent-soft); color: #23384d !important;
             margin: 3mm 0 !important; padding: 2mm 4mm !important; border-radius: 0 4px 4px 0; break-inside: avoid; }
blockquote p:last-child { margin-bottom: 0; }
hr { border: 0; border-top: 0.5pt solid var(--line); margin: 5mm 0; }
.qa { border: 0.5pt solid var(--line); border-radius: 5px; margin: 2.2mm 0 3mm; break-inside: auto; }
.qa .q { background: #f3f6f9; padding: 2mm 3.5mm; font-weight: 650; border-bottom: 0.5pt solid var(--line); border-radius: 5px 5px 0 0; break-after: avoid; }
.qa .q::before { content: "Q"; display:inline-block; background: var(--accent); color:#fff; font-size: 7.5pt; font-weight:700;
                 border-radius: 3px; padding: 0 1.4mm; margin-right: 2mm; position: relative; top: -0.3mm; }
.qa .a { padding: 2mm 3.5mm 0.5mm; }
/* contents */
.toc { break-after: page; }
.toc-title { font: 700 25pt/1.15 "Inter Display", Inter, sans-serif; margin: 6mm 0 6mm; padding-top: 5mm; border-top: 3pt solid var(--accent); }
.toc a { color: var(--fg) !important; display: flex; align-items: baseline; gap: 2mm; }
.toc .fill { flex: 1; border-bottom: 0.6pt dotted #9aa3ad; transform: translateY(-1mm); }
.toc .pg { font-variant-numeric: tabular-nums; min-width: 7mm; text-align: right; color: var(--muted); }
.toc .c { font-weight: 650; font-size: 10.5pt; margin: 3.2mm 0 0.8mm; break-after: avoid; }
.toc .c .pg { color: var(--fg); }
.toc .s { font-size: 8.8pt; margin: 0.35mm 0 0.35mm 6mm; color: #3a4047; }
/* syntax colours (light, GitHub-like) */
.hljs-keyword, .hljs-meta .hljs-keyword, .hljs-doctag, .hljs-template-tag, .hljs-type { color: #cf222e; }
.hljs-title, .hljs-title.function_, .hljs-title.class_ { color: #6639ba; }
.hljs-attr, .hljs-attribute, .hljs-literal, .hljs-meta, .hljs-number, .hljs-operator, .hljs-variable, .hljs-selector-attr, .hljs-selector-class, .hljs-selector-id { color: #0550ae; }
.hljs-regexp, .hljs-string, .hljs-meta .hljs-string { color: #0a3069; }
.hljs-built_in, .hljs-symbol { color: #953800; }
.hljs-comment, .hljs-code, .hljs-formula { color: #6e7781; font-style: italic; }
.hljs-name, .hljs-quote, .hljs-selector-tag, .hljs-selector-pseudo { color: #116329; }
.hljs-section { color: #0550ae; font-weight: 700; }
.hljs-bullet { color: #953800; }
.hljs-addition { color: #116329; background: #dafbe1; } .hljs-deletion { color: #82071e; background: #ffebe9; }
`;

const coverHtml = (chapters: number, sections: number) => `<!DOCTYPE html><html><head><meta charset="utf-8"><style>
@page { size: A4; margin: 0; }
html, body { margin:0; height:100%; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
body { font-family: Inter, sans-serif; background: #0f2236; color: #fff; }
.page { height: 297mm; box-sizing: border-box; padding: 26mm 22mm 20mm; display:flex; flex-direction:column; position:relative; overflow:hidden; }
.grid { position:absolute; inset:0; background-image: linear-gradient(rgba(255,255,255,.045) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.045) 1px, transparent 1px); background-size: 9mm 9mm; }
.glow { position:absolute; width:170mm; height:170mm; right:-60mm; top:-40mm; border-radius:50%; background: radial-gradient(circle, rgba(74,155,230,.45), rgba(74,155,230,0) 65%); }
.z { position:relative; }
.kicker { font-size: 10pt; letter-spacing: .28em; text-transform: uppercase; color: #8fc3f2; font-weight: 600; }
h1 { font-family: "Inter Display", Inter, sans-serif; font-size: 46pt; line-height: 1.04; margin: 9mm 0 6mm; font-weight: 800; letter-spacing: -0.02em; }
h1 span { color: #6fb4f0; }
.sub { font-size: 15pt; line-height: 1.45; color: #d4e3f1; max-width: 140mm; font-weight: 400; }
.bar { width: 26mm; height: 2.2mm; background: #4a9be6; border-radius: 2mm; margin: 12mm 0 10mm; }
.chips { display:flex; flex-wrap:wrap; gap: 2.6mm; max-width: 160mm; }
.chips span { border: 0.6pt solid rgba(143,195,242,.55); color: #e3effa; border-radius: 20mm; padding: 1.6mm 4mm; font-size: 9.5pt; }
.code { font-variant-ligatures: none; font-feature-settings: "liga" 0, "calt" 0; margin-top: 14mm; font: 9.5pt/1.6 "JetBrains Mono", monospace; background: rgba(0,0,0,.28); border: 0.6pt solid rgba(143,195,242,.3);
        border-radius: 3mm; padding: 5mm 6mm; color: #cfe3f5; max-width: 150mm; }
.code .k { color: #ff9e8a; } .code .s { color: #a5d6ff; } .code .f { color: #d2a8ff; } .code .c { color: #7d8fa3; }
.foot { margin-top: auto; display:flex; justify-content: space-between; align-items: flex-end; font-size: 9.5pt; color: #a9c2da; border-top: 0.6pt solid rgba(143,195,242,.3); padding-top: 5mm; }
.foot b { color:#fff; font-weight:600; font-size: 11pt; display:block; margin-bottom: 1mm; }
</style></head><body><div class="page"><div class="grid"></div><div class="glow"></div>
<div class="z kicker">The hands-on practice book</div>
<h1 class="z">Playwright<br><span>+ TypeScript</span></h1>
<div class="z sub">From your first test to an AI-agent pipeline that turns a Jira story into Xray test cases, Playwright automation and a traceability report — all practised on the Vortex QA web shop.</div>
<div class="z bar"></div>
<div class="z chips">${['TypeScript for testers', 'Locators & assertions', 'Page objects & fixtures', 'API testing', 'Database testing',
  'Visual & accessibility', 'CI/CD: GitHub Actions & Azure DevOps', 'Playwright MCP', 'Your own MCP server', 'AI testing agents',
  'Multi-agent QA pipeline', 'Interview questions'].map(t => `<span>${t}</span>`).join('')}</div>
<div class="z code"><span class="k">test</span>(<span class="s">'shopper finds the desk lamp'</span>, <span class="k">async</span> ({ homePage }) =&gt; {<br>
&nbsp;&nbsp;<span class="k">await</span> homePage.<span class="f">searchFor</span>(<span class="s">'lamp'</span>);<br>
&nbsp;&nbsp;<span class="k">await</span> <span class="f">expect</span>(homePage.<span class="f">card</span>(<span class="s">'LED Desk Lamp'</span>)).<span class="f">toBeVisible</span>();<br>});</div>
<div class="z foot"><div><b>${chapters} chapters · ${sections} sections</b>Runnable code in tutorial/vortex-practice · interview questions with answers in every part</div>
<div style="text-align:right">Practice site<br><b style="margin:1mm 0 0">vortex-qa.onrender.com</b></div></div>
</div></body></html>`;

const footer = `<div style="width:100%; font: 7.5pt Inter, sans-serif; color:#8a9199; padding: 0 16mm; display:flex; justify-content:space-between;">
<span>${TITLE}</span><span><span class="pageNumber"></span></span></div>`;

/** Turns the web page into a print page: contents list, open Q&A blocks, coloured code. */
async function prepare(page: Page, pages: number[] | null): Promise<{ chapters: number; sections: number }> {
  const blocks = await page.evaluate(() => {
    document.querySelector('nav')?.remove();
    // Interview answers: <details> → always-open Q&A boxes.
    for (const d of Array.from(document.querySelectorAll('details'))) {
      const box = document.createElement('div'); box.className = 'qa';
      const q = document.createElement('div'); q.className = 'q';
      const a = document.createElement('div'); a.className = 'a';
      const summary = d.querySelector(':scope > summary');
      q.innerHTML = summary?.innerHTML ?? '';
      summary?.remove();
      a.innerHTML = d.innerHTML;
      box.append(q, a); d.replaceWith(box);
    }
    // Short code blocks are kept on one page; long ones may break.
    document.querySelectorAll('pre').forEach(p => { if ((p.textContent ?? '').split('\n').length <= 22) p.classList.add('short'); });
    return Array.from(document.querySelectorAll('pre > code')).map((c, i) => {
      c.setAttribute('data-i', String(i));
      return { i, lang: (c.className.match(/language-(\w+)/) ?? [])[1] ?? '', text: c.textContent ?? '' };
    });
  });
  const coloured = blocks.map(b => {
    const lang = LANGS[b.lang] ?? b.lang;
    if (!lang || lang === 'text' || !hljs.getLanguage(lang)) return null;
    return { i: b.i, html: hljs.highlight(b.text, { language: lang, ignoreIllegals: true }).value };
  }).filter(Boolean);
  return page.evaluate(({ coloured, pages, css }) => {
    for (const c of coloured as { i: number; html: string }[]) {
      const el = document.querySelector(`code[data-i="${c.i}"]`); if (el) el.innerHTML = c.html;
    }
    const style = document.createElement('style'); style.textContent = css; document.head.append(style);
    // Contents: every chapter title (h1) and section (h2), with page numbers when known.
    const heads = Array.from(document.querySelectorAll('main h1, main h2')) as HTMLElement[];
    const toc = document.createElement('div'); toc.className = 'toc';
    toc.innerHTML = '<div class="toc-title">Contents</div>';
    heads.forEach((h, n) => {
      const row = document.createElement('div'); row.className = h.tagName === 'H1' ? 'c' : 's';
      const pg = pages ? String(pages[n] ?? '') : '000';
      row.innerHTML = `<a href="#${h.id}"><span>${h.innerHTML}</span><span class="fill"></span><span class="pg">${pg}</span></a>`;
      toc.append(row);
    });
    document.querySelector('main')!.prepend(toc);
    return { chapters: heads.filter(h => h.tagName === 'H1').length, sections: heads.filter(h => h.tagName === 'H2').length };
  }, { coloured, pages, css: PRINT_CSS });
}

async function headingTitles(page: Page): Promise<string[]> {
  return page.evaluate(() => Array.from(document.querySelectorAll('main section h1, main section h2')).map(h => (h.textContent ?? '').replace(/\s+/g, ' ').trim()));
}

/** Reads the PDF outline (made by Chromium from the headings) and returns the page of each title, in order. */
function pageNumbers(pdf: string, titles: string[]): number[] | null {
  const py = `
import json, sys
from pypdf import PdfReader
r = PdfReader(sys.argv[1]); out = []
def walk(items):
    for it in items:
        if isinstance(it, list): walk(it)
        else: out.append(["".join(str(it.title).replace("\u00ad", "").replace("-", "").split()), r.get_destination_page_number(it) + 1])
walk(r.outline)
print(json.dumps(out))`;
  try {
    const outline: [string, number][] = JSON.parse(execFileSync('python3', ['-c', py, pdf], { encoding: 'utf8', maxBuffer: 1 << 26 }));
    const result: number[] = []; let k = 0;
    for (const t0 of titles) {
      const t = t0.replace(/[\s\u00ad-]/g, '');
      while (k < outline.length && outline[k][0] !== t) k++;
      result.push(k < outline.length ? outline[k++][1] : NaN);
    }
    const missing = result.filter(Number.isNaN).length;
    if (missing) console.warn(`Contents: ${missing} headings not found in the outline`);
    return result.map(n => (Number.isNaN(n) ? 0 : n));
  } catch (e) {
    console.warn('python3 with pypdf not available: building without page numbers and cover.', (e as Error).message.split('\n')[0]);
    return null;
  }
}

async function main(): Promise<void> {
  await readFile(HTML).catch(() => { throw new Error('playwright-tutorial.html not found: run npm run book first'); });
  const browser = await chromium.launch(process.env.PW_CHROMIUM_PATH ? { executablePath: process.env.PW_CHROMIUM_PATH } : {});
  const pdfOptions = { format: 'A4', printBackground: true, outline: true, tagged: true, displayHeaderFooter: true,
    headerTemplate: '<span></span>', footerTemplate: footer, margin: { top: '17mm', bottom: '19mm', left: '16mm', right: '16mm' } } as const;
  const render = async (pages: number[] | null, file: string) => {
    const page = await browser.newPage();
    await page.emulateMedia({ media: 'print', colorScheme: 'light' });
    await page.goto('file://' + HTML);
    const stats = await prepare(page, pages);
    const titles = await headingTitles(page);
    await page.evaluate(() => document.fonts.ready);
    await page.pdf({ path: file, ...pdfOptions });
    await page.close();
    return { stats, titles };
  };

  // Pass 1: find the pages. The contents list has the same length in both passes, so numbers stay right.
  const first = await render(null, BODY);
  const pages = pageNumbers(BODY, first.titles);
  if (!pages) { await render(null, OUT); await browser.close(); await rm(BODY, { force: true }); return; }
  await render(pages, BODY);

  const cover = await browser.newPage();
  await cover.setContent(coverHtml(first.stats.chapters, first.stats.sections));
  await cover.evaluate(() => document.fonts.ready);
  await cover.pdf({ path: COVER, format: 'A4', printBackground: true, margin: { top: '0', bottom: '0', left: '0', right: '0' } });
  await browser.close();

  execFileSync('python3', ['-c', `
import sys
from pypdf import PdfWriter
w = PdfWriter()
w.append(sys.argv[1], import_outline=False)
w.append(sys.argv[2])
w.add_metadata({"/Title": sys.argv[4], "/Subject": "Playwright and TypeScript test automation, practised on the Vortex QA web shop"})
w.page_mode = "/UseOutlines"
w.set_page_label(0, 0, prefix="Cover")
w.set_page_label(1, len(w.pages) - 1, style="/D", start=1)
w.write(sys.argv[3])`, COVER, BODY, OUT, `${TITLE} — the practice book`]);
  await rm(BODY, { force: true }); await rm(COVER, { force: true });
  console.log(`Built playwright-tutorial.pdf: cover + ${first.stats.chapters} chapters, ${first.stats.sections} sections`);
}

main().catch(e => { console.error(e); process.exit(1); });
