// Builds the book from tutorial/src/*.md:
//   - expands @@include(path) and @@include(path#Lfrom-Lto) with code from vortex-practice/
//   - writes tutorial/book/<chapter>.md, tutorial/playwright-tutorial.md (all chapters) and
//     tutorial/playwright-tutorial.html (one offline page with a table of contents)
// Run from tutorial/vortex-practice: npm run book
import { readdir, readFile, writeFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { marked } from 'marked';

const ROOT = path.resolve(__dirname, '..', '..'); // tutorial/
const SRC = path.join(ROOT, 'src');
const OUT = path.join(ROOT, 'book');
const CODE = path.join(ROOT, 'vortex-practice');

const LANG: Record<string, string> = { '.ts': 'ts', '.json': 'json', '.sql': 'sql', '.yml': 'yaml', '.md': 'md', '.js': 'js' };

async function expand(markdown: string): Promise<string> {
  const pattern = /^@@include\(([^)#]+)(?:#L(\d+)-L(\d+))?\)\s*$/gm;
  let result = markdown;
  for (const m of markdown.matchAll(pattern)) {
    const [line, file, from, to] = m;
    const full = await readFile(path.join(CODE, file), 'utf8').catch(() => { throw new Error(`@@include: ${file} not found`); });
    let lines = full.replace(/\n$/, '').split('\n');
    if (from) lines = lines.slice(Number(from) - 1, Number(to));
    const label = from ? `${file} (lines ${from}–${to})` : file;
    const block = `**\`vortex-practice/${label}\`**\n\n\`\`\`${LANG[path.extname(file)] ?? ''}\n${lines.join('\n')}\n\`\`\``;
    result = result.replace(line, () => block); // a function: code may contain $' or $& patterns
  }
  return result;
}

const slug = (s: string) => s.toLowerCase().replace(/<[^>]+>/g, '').replace(/[^\w\s-]/g, '').trim().replace(/\s+/g, '-');

async function main(): Promise<void> {
  await mkdir(OUT, { recursive: true });
  const files = (await readdir(SRC)).filter(f => f.endsWith('.md')).sort();
  const chapters: { file: string; md: string; title: string }[] = [];
  for (const f of files) {
    const md = await expand(await readFile(path.join(SRC, f), 'utf8'));
    const title = md.match(/^# (.+)$/m)?.[1] ?? f;
    await writeFile(path.join(OUT, f), `<!-- Generated from tutorial/src/${f} by build-book.ts. Edit the source, not this file. -->\n\n${md}`);
    chapters.push({ file: f, md, title });
  }
  await writeFile(path.join(ROOT, 'playwright-tutorial.md'), chapters.map(c => c.md).join('\n\n---\n\n'));

  // HTML: give every heading an id, build a sidebar of chapter titles.
  const renderer = new marked.Renderer();
  const seen = new Map<string, number>();
  renderer.heading = ({ tokens, depth }) => {
    const text = marked.Parser.parseInline(tokens);
    let id = slug(text);
    const n = seen.get(id) ?? 0; seen.set(id, n + 1);
    if (n) id += `-${n}`;
    return `<h${depth} id="${id}">${text}</h${depth}>\n`;
  };
  const body = chapters.map(c => `<section class="chapter">${marked.parse(c.md, { renderer, async: false }) as string}</section>`).join('\n');
  const toc = chapters.map(c => `<li><a href="#${slug(c.title)}">${c.title}</a></li>`).join('\n');
  const html = `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Playwright + TypeScript on Vortex QA — the practice book</title>
<style>
:root { --bg:#fbfaf8; --fg:#1d1d1f; --muted:#5f6368; --line:#e4e1dc; --accent:#2f5d8a; --code:#f3f1ed; }
@media (prefers-color-scheme: dark) { :root { --bg:#17181a; --fg:#e8e6e3; --muted:#a3a3a3; --line:#2e3033; --accent:#8db6e0; --code:#222427; } }
* { box-sizing: border-box; }
body { margin:0; background:var(--bg); color:var(--fg); font:16px/1.65 system-ui,-apple-system,"Segoe UI",sans-serif; }
nav { position:fixed; inset:0 auto 0 0; width:290px; overflow:auto; padding:24px 18px; border-right:1px solid var(--line); font-size:14px; }
nav h2 { font-size:15px; margin:0 0 12px; }
nav ol { padding-left:18px; margin:0; } nav li { margin:4px 0; }
nav a { color:var(--fg); text-decoration:none; } nav a:hover { color:var(--accent); }
main { margin-left:290px; max-width:900px; padding:24px 48px 120px; }
.chapter { border-bottom:1px solid var(--line); padding-bottom:40px; margin-bottom:40px; }
h1 { font-size:30px; line-height:1.25; margin-top:8px; } h2 { margin-top:36px; font-size:22px; } h3 { margin-top:28px; font-size:18px; }
a { color:var(--accent); }
code { font:13.5px/1.5 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace; background:var(--code); padding:1px 5px; border-radius:4px; }
pre { background:var(--code); padding:14px 16px; border-radius:8px; overflow:auto; border:1px solid var(--line); }
pre code { padding:0; background:none; }
table { border-collapse:collapse; width:100%; margin:16px 0; font-size:14.5px; }
th, td { border:1px solid var(--line); padding:6px 10px; text-align:left; vertical-align:top; }
blockquote { margin:16px 0; padding:4px 16px; border-left:4px solid var(--accent); color:var(--muted); }
details { border:1px solid var(--line); border-radius:8px; padding:8px 14px; margin:8px 0; }
details summary { cursor:pointer; font-weight:600; }
details[open] summary { margin-bottom:6px; }
@media (max-width: 900px) { nav { position:static; width:auto; border-right:0; border-bottom:1px solid var(--line); } main { margin-left:0; padding:16px; } }
@media print { nav { display:none; } main { margin:0; } details { border:0; } details > * { display:block; } }
</style></head>
<body><nav><h2>Contents</h2><ol>${toc}</ol></nav><main>${body}</main></body></html>`;
  await writeFile(path.join(ROOT, 'playwright-tutorial.html'), html);
  console.log(`Built ${chapters.length} chapters → book/, playwright-tutorial.md, playwright-tutorial.html`);
}

main().catch(e => { console.error(e); process.exit(1); });
