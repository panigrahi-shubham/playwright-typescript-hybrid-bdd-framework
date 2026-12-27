// The scenes of the Part 1 (TypeScript for testers) video. Text follows tutorial/src/01-javascript-typescript.md.
// Each caption is narration; elements appear with the caption number given in a(at, delay, animation).
import { a, out, code, ic, type Scene, type VideoMeta } from './kit';

export const meta: VideoMeta = {
  name: 'part1-typescript', brand: 'Part 1',
  title: 'TypeScript for testers — Part 1 of the Playwright + TypeScript practice book'
};

const card = (at: number, d: number, inner: string, extra = '', kind: 'up' | 'pop' | 'left' | 'right' = 'up') =>
  `<div class="card ${extra}" ${a(at, d, kind)}>${inner}</div>`;

export const scenes: Scene[] = [
  // ───────────────────────────── intro
  {
    section: '', title: 'TypeScript for testers', intro: true,
    captions: [
      'Welcome! This video walks through the TypeScript chapter of the Playwright + TypeScript practice book: Part 1, the second chapter of the book.',
      'Every Playwright test is a TypeScript program. It uses variables, functions, objects, async/await and types, and every page object is a class.',
      'You don’t need to become a software developer. You need to read and write the language fluently. Let’s build that, one idea at a time.'
    ],
    html: `<div class="intro" style="top:-40px">
      <div class="tslogo" ${a(0, 0.1, 'pop', 0.8)}><span>TS</span></div>
      <div class="kicker" style="margin-top:46px" ${a(0, 0.5)}>Playwright + TypeScript practice book · Chapter 2</div>
      <h1 style="margin-top:22px" ${a(0, 0.75)}>TypeScript <span>for testers</span></h1>
      <div class="sub" style="margin-top:26px" ${a(0, 1.1)}>Part 1: everything a Playwright tester needs from the language, with Vortex QA data in every example.</div>
      <div style="display:flex;gap:16px;margin-top:40px;flex-wrap:wrap">
        ${['variables', 'functions', 'objects', 'async / await', 'types', 'classes'].map((t, i) => `<span class="pill" ${a(1, 0.4 + i * 0.35, 'pop')}>${t}</span>`).join('')}
      </div></div>`
  },

  // ───────────────────────────── roadmap
  {
    section: 'Map', title: 'What this chapter covers',
    captions: [
      'Here is the route. First, how TypeScript works. Then variables, types and operators, conditions and loops, and functions.',
      'Then arrays and objects, asynchronous code, classes and generics, narrowing, type tools, errors and modules. Finally, TypeScript inside a real Playwright test.',
      'Every section has a runnable file in <b>vortex-practice/basics</b>. Pause the video, run the file, change something and read the error. That habit teaches more than watching.'
    ],
    html: `<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:18px">
      ${[['1.0', 'How TypeScript works'], ['1.1', 'Variables, types, operators'], ['1.2', 'Conditions and loops'], ['1.3', 'Functions'],
         ['1.4', 'Arrays and objects'], ['1.5', 'Async: promises, await'], ['1.6', 'Interfaces, classes, generics'], ['1.7', 'Unions and narrowing'],
         ['1.8', 'Type tools'], ['1.9', 'Errors and the toolbox'], ['1.10', 'Modules'], ['1.12', 'TypeScript in Playwright']]
        .map(([n, t], i) => `<div class="card" style="padding:18px 22px" ${a(i < 4 ? 0 : 1, (i < 4 ? i : i - 4) * 0.45 + 0.3, 'pop')}>
          <div class="mono info" style="font-size:22px;font-weight:700">${n}</div><div style="font-size:25px;margin-top:6px">${t}</div></div>`).join('')}
    </div>
    <div style="position:absolute;left:0;right:0;bottom:-6px;display:flex;justify-content:center">
      ${code(['$ npm run basics                  # every lesson, in order', '$ npx tsx basics/06-narrowing.ts  # one lesson', '$ npx tsc --noEmit                # type-check, nothing runs'], 2, { lang: 'bash', size: 24, d: 0.6 })}
    </div>`
  },

  // ───────────────────────────── 1.0 how TS works
  {
    section: '1.0', title: 'How TypeScript works',
    captions: [
      'JavaScript is the language browsers and Node.js run. TypeScript is JavaScript plus <b>types</b>: labels that say what kind of value a variable holds.',
      'TypeScript itself never runs. First, your editor and the <b>tsc</b> compiler check the types and show errors while you type.',
      'Then the types are simply removed, by <b>tsx</b> or by Playwright, leaving plain JavaScript. Node.js runs that.',
      'Consequence one: type errors do NOT stop a test run. Playwright strips types without checking them. So run <b>npx tsc --noEmit</b>, and run it in CI.',
      'Consequence two: types don’t exist at run time. To check data coming from an API you need a real check: a type guard or a schema.',
      'The everyday win is autocompletion. Type <b>page.</b> in VS Code and it lists every method with its parameters. That knowledge comes from the types.'
    ],
    html: `
      <div class="card binfo" style="position:absolute;left:0;top:120px;width:300px;text-align:center" ${a(0, 0.3, 'pop')}>
        <div class="label">your test</div><div class="big" style="font-size:32px;margin-top:8px">login.spec.ts</div>
        <div class="muted" style="font-size:20px;margin-top:6px">JavaScript + types</div></div>
      <div style="position:absolute;left:320px;top:150px;transform:rotate(-14deg);transform-origin:left center"><div class="arrow" style="left:0;top:0;width:240px" ${a(1, 0.2, 'grow')}></div></div>
      <div class="card bwarn" style="position:absolute;left:580px;top:20px;width:420px" ${a(1, 0.7, 'pop')}>
        <div class="label warn">step 1 · check</div><div style="font-size:28px;margin-top:6px"><b>tsc</b> / VS Code</div>
        <div class="muted" style="font-size:21px">checks the types, never runs anything</div></div>
      <div class="arrow" style="left:1010px;top:80px;width:120px" ${a(1, 1.3, 'grow')}></div>
      <div class="card bbad" style="position:absolute;left:1150px;top:30px;width:530px" ${a(1, 1.7, 'pop')}>
        <div style="font-size:24px">errors while you type</div>
        <div class="mono bad" style="font-size:22px;margin-top:4px;text-decoration:underline wavy #ff7b72">openById('8')</div></div>
      <div style="position:absolute;left:320px;top:250px;transform:rotate(14deg);transform-origin:left center"><div class="arrow" style="left:0;top:0;width:240px" ${a(2, 0.2, 'grow')}></div></div>
      <div class="card binfo" style="position:absolute;left:580px;top:270px;width:420px" ${a(2, 0.7, 'pop')}>
        <div class="label info">step 2 · strip</div><div style="font-size:28px;margin-top:6px"><b>tsx</b> / Playwright</div>
        <div class="muted" style="font-size:21px">removes the types</div></div>
      <div class="arrow" style="left:1010px;top:330px;width:120px" ${a(2, 1.3, 'grow')}></div>
      <div class="card bgood" style="position:absolute;left:1150px;top:282px;width:530px" ${a(2, 1.7, 'pop')}>
        <div style="font-size:26px">JavaScript <span class="muted">→</span> <b>Node.js runs it</b></div></div>
      <div style="position:absolute;left:0;right:0;top:470px;display:flex;gap:28px">
        ${card(3, 0.3, `<h4><span class="warn">①</span> Type errors don’t stop a test run</h4><p>Run ${ic('npx tsc --noEmit', 'bash')} (our ${ic('npm run typecheck', 'bash')}) locally and in CI.</p>`, 'bwarn" style="flex:1' + `"${out(5)} data-x="`)}
        ${card(4, 0.3, `<h4><span class="info">②</span> Types vanish at run time</h4><p>API data needs a real check: a type guard (1.7) or a schema (Part 7).</p>`, 'binfo" style="flex:1' + `"${out(5)} data-x="`)}
      </div>
      <div style="position:absolute;left:330px;top:440px;width:1020px" ${a(5, 0.3, 'up')}>
        <div class="card" style="padding:0;overflow:hidden">
          <div class="mono" style="font-size:26px;padding:18px 24px;border-bottom:1px solid rgba(111,180,240,.2)"><span class="info">await</span> page.<span style="background:#3178c6;padding:0 2px">▏</span></div>
          <div style="display:grid;grid-template-columns:1fr 1fr;font-size:22px" class="mono">
            ${['goto(url, options?)', 'getByRole(role, options?)', 'getByTestId(testId)', 'getByLabel(text, options?)', 'locator(selector)', 'waitForURL(url)']
              .map((m, i) => `<div style="padding:10px 24px;${i === 0 ? 'background:rgba(49,120,198,.35)' : ''}" ${a(5, 0.6 + i * 0.18, 'fade')}><span style="color:#d2a8ff">◆</span> ${m}</div>`).join('')}
          </div></div></div>`
  },

  // ───────────────────────────── tsconfig
  {
    section: '1.0', title: 'tsconfig.json: how strict TypeScript is',
    captions: [
      '<b>tsconfig.json</b> controls how strict TypeScript is. The most important line is <b>strict: true</b>. Always keep it on.',
      'strict makes you handle <b>undefined</b> and gives every value a known type. <b>noEmit</b> means check only: Playwright and tsx run the .ts files directly.',
      '<b>target</b> picks which JavaScript features you may use. <b>esModuleInterop</b> and <b>resolveJsonModule</b> let you import older packages and JSON files.'
    ],
    html: `<div class="row" style="gap:60px">
      ${code(['{', '  "compilerOptions": {', '    "target": "ES2022",', '    "module": "ESNext",', '    "moduleResolution": "Bundler",', '    "strict": true,',
        '    "esModuleInterop": true,', '    "resolveJsonModule": true,', '    "skipLibCheck": true,', '    "noEmit": true,', '    "types": ["node"]', '  }', '}'], 0,
        { lang: 'json', size: 23, speed: 2.2, title: 'vortex-practice/tsconfig.json', style: 'width:640px',
          marks: [{ line: 5, at: 0, d: 2.6, tone: 'green' }, { line: 9, at: 1, d: 0.3, tone: 'blue' }, { line: 2, at: 2, d: 0.2, tone: 'amber' }, { line: 6, at: 2, d: 0.6, tone: 'amber' }, { line: 7, at: 2, d: 0.8, tone: 'amber' }] })}
      <div class="col" style="flex:1;margin-top:40px">
        ${card(0, 2.8, `<h4 class="good">strict: true</h4><p>Turns on every important check, including <b>strictNullChecks</b> (handle undefined) and <b>noImplicitAny</b> (no unknown types).</p>`, 'bgood')}
        ${card(1, 0.5, `<h4 class="info">noEmit: true</h4><p>Only check. No .js files are written; Playwright and tsx run TypeScript directly.</p>`, 'binfo')}
        ${card(2, 0.5, `<h4 class="warn">target · imports</h4><p><b>ES2022</b> allows modern features like ${ic('??')} and ${ic('?.')}. The interop options make ${ic("import users from './users.json'")} work.</p>`, 'bwarn')}
      </div></div>`
  },

  // ───────────────────────────── reading an error
  {
    section: '1.0', title: 'Reading a compiler error',
    captions: [
      'Compiler errors look scary, but they always have the same parts. First come the file, the line and the column: exactly where the problem is.',
      'Next comes the error code. When you’re stuck, search for it. <b>TS2345</b> is one of the most common.',
      'Then what was given, a <b>string</b>, and what was expected, a <b>number</b>. The squiggle points at the value.',
      'The fix: <b>openById(8)</b>, the number, not the string <b>\'8\'</b>. Read every error this way and most of them explain their own fix.'
    ],
    html: `<div style="position:absolute;left:40px;right:40px;top:110px" class="card">
      <div class="mono" style="font-size:27px;line-height:1.7;white-space:pre"><span style="background:rgba(121,192,255,.18);border-radius:6px" ${a(0, 0.6, 'fade')}>tests/ui/cart.spec.ts:12:27</span> - <span class="bad">error</span> <span style="background:rgba(242,204,96,.2);border-radius:6px" ${a(1, 0.3, 'fade')}>TS2345</span>: Argument of type <span style="background:rgba(255,123,114,.2);border-radius:6px" ${a(2, 0.3, 'fade')}>'string'</span> is not
assignable to parameter of type <span style="background:rgba(95,211,141,.2);border-radius:6px" ${a(2, 0.9, 'fade')}>'number'</span>.
<span class="muted">12</span>   await product.openById(<span class="bad">'8'</span>);
<span class="bad">                           </span><span class="bad" ${a(2, 1.3, 'grow', 0.5)} style="display:inline-block">~~~</span></div></div>
      <div class="note blue" style="left:60px;top:40px" ${a(0, 1.0, 'pop')}>file : line : column</div>
      <div class="note" style="left:560px;top:40px" ${a(1, 0.6, 'pop')}>error code → search it</div>
      <div class="note red" style="left:900px;top:40px" ${a(2, 0.6, 'pop')}>given: string · expected: number</div>
      <div style="position:absolute;left:40px;right:40px;top:420px;display:flex;align-items:center;gap:26px" ${a(3, 0.4)}>
        <span class="check ok">✓</span>
        <div class="big">await product.openById(<span class="good">8</span>);</div>
        <span class="pill good" style="margin-left:auto">a number, as expected</span></div>`
  },

  // ───────────────────────────── 1.1 variables
  {
    section: '1.1', title: 'Variables: const, let and inference',
    captions: [
      'A variable is a named box for a value. Tests keep URLs, usernames, prices and expected messages in variables.',
      'Use <b>const</b> by default: the box can’t be given a new value. Use <b>let</b> only when the value must change. Never use var.',
      'You can write a type after a colon, but TypeScript usually <b>infers</b> it from the value.',
      'qty was inferred as a number, so assigning the string \'two\' is an error, caught before the test ever runs.',
      'Rule of thumb: annotate function parameters, return values and public properties. Let TypeScript infer local variables.'
    ],
    html: `<div class="row" style="gap:50px">
      <div class="col" style="width:950px">
        ${code(["const site = 'Vortex QA';   // can't be reassigned", 'let attempts = 0;           // can change', 'attempts = attempts + 1;'], 0, { d: 0.6, size: 25 })}
        ${code(['const price: number = 38.99;   // annotated', "const name = 'LED Desk Lamp';  // inferred", 'let qty = 1;                   // inferred: number', "qty = 'two';"], 2, { d: 0.3, size: 25,
          marks: [{ line: 3, at: 3, d: 0.1, tone: 'red' }] })}
        <div class="card bbad" style="padding:14px 20px" ${a(3, 0.5, 'pop')}><span class="mono bad" style="font-size:22px">✗ TS2322: Type 'string' is not assignable to type 'number'</span></div>
      </div>
      <div class="col" style="flex:1;gap:28px">
        <div class="card" style="text-align:center" ${a(1, 0.3, 'pop')}><div class="label">const site</div><div class="big" style="margin:10px 0">'Vortex QA'</div><div class="pill good">🔒 fixed</div></div>
        <div class="card" style="text-align:center;position:relative" ${a(1, 1.2, 'pop')}><div class="label">let attempts</div>
          <div class="big" style="margin:10px 0;height:52px;position:relative"><span style="position:absolute;left:0;right:0" ${a(1, 1.2, 'fade')}${out(2)}>0</span><span style="position:absolute;left:0;right:0" class="info" ${a(2, 0, 'pop')}>1</span></div>
          <div class="pill">✎ can change</div></div>
        ${card(4, 0.3, `<h4>Rule of thumb</h4><p>Annotate <b>parameters</b>, <b>return values</b> and <b>public properties</b>. Let locals be inferred.</p>`, 'binfo')}
      </div></div>`
  },

  // ───────────────────────────── 1.1 basic types
  {
    section: '1.1', title: 'The basic types',
    captions: [
      'These are the types you’ll use. <b>string</b> for text, <b>number</b> for all numbers (there is no separate integer type), and <b>boolean</b> for true or false.',
      '<b>null</b> means deliberately empty, like a salePrice of null from an API. <b>undefined</b> means not set, like a missing optional field.',
      'An array holds a list. A <b>tuple</b> has a fixed length and a type per position. An object type lists its properties.',
      'A <b>literal union</b> allows only exact values, like \'GET\' or \'POST\'. It’s perfect for roles, order statuses and HTTP methods.',
      'Avoid <b>any</b>: it switches checking off. Prefer <b>unknown</b>, which forces you to check a value before using it, for example data from JSON.parse.'
    ],
    html: `<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:16px">
      ${[[0, 'string', "'standard_user'", ''], [0, 'number', '38.99 · 422', ''], [0, 'boolean', 'inStock', ''],
         [1, 'null', 'salePrice: null', 'deliberately empty'], [1, 'undefined', 'missing optional field', 'not set'],
         [2, 'string[]', "['smoke', 'cart']", 'a list'], [2, '[string, number]', "['SL-HOM-008', 44]", 'a tuple'], [2, '{ id: number; name: string }', 'a product', 'an object'],
         [3, "'GET' | 'POST'", 'only these values', 'literal union'], [4, 'any', 'checking switched off', 'avoid'], [4, 'unknown', 'check before use', 'JSON.parse data'], [4, 'never · void', 'never returns · nothing useful', '']]
        .map(([at, t, ex, note], i, all) => {
          const before = all.slice(0, i).filter(x => x[0] === at).length;
          const tone = t === 'any' ? 'bbad' : t === 'unknown' ? 'bgood' : at === 3 ? 'bwarn' : '';
          return `<div class="card ${tone}" style="padding:16px 20px;min-height:132px" ${a(at as number, 0.3 + before * 0.5, 'pop')}>
            <div class="mono ${t === 'any' ? 'bad' : t === 'unknown' ? 'good' : 'info'}" style="font-size:24px;font-weight:700">${t}</div>
            <div class="mono" style="font-size:21px;margin-top:8px;color:#a5d6ff">${ex}</div>
            ${note ? `<div class="muted" style="font-size:18px;margin-top:6px">${note}</div>` : ''}</div>`;
        }).join('')}
    </div>`
  },

  // ───────────────────────────── 1.1 operators
  {
    section: '1.1', title: 'Operators that matter in tests',
    captions: [
      'Always compare with triple equals. Double equals converts types, so the string \'1\' equals the number 1. That’s a hidden bug.',
      'Use <b>??</b> for defaults. <b>||</b> replaces every falsy value, so a quantity of 0 becomes 1. <b>??</b> only replaces null and undefined.',
      'Optional chaining <b>?.</b> stops and gives undefined instead of crashing when something is missing. Template strings put values into text.',
      'In an if, these six values are falsy. Everything else is truthy, even \'0\', \'false\' and an empty array. To check a list, test <b>list.length &gt; 0</b>.'
    ],
    html: `
      <div class="fill" style="display:flex;flex-direction:column;gap:30px;padding:30px 120px">
        <div class="card bbad" style="display:flex;align-items:center;gap:30px" ${a(0, 0.3, 'left')}${out(1)}><span class="check no">✗</span><span class="big">'1' == 1</span><span class="big muted">→</span><span class="big bad">true</span><span class="pill bad" style="margin-left:auto">never use</span></div>
        <div class="card bgood" style="display:flex;align-items:center;gap:30px" ${a(0, 1.3, 'left')}${out(1)}><span class="check ok">✓</span><span class="big">'1' === 1</span><span class="big muted">→</span><span class="big good">false</span><span class="pill good" style="margin-left:auto">always use</span></div>
      </div>
      <div class="fill" style="display:flex;flex-direction:column;gap:30px;padding:30px 120px">
        <div class="label" ${a(1, 0.2, 'fade')}${out(2)}>const input = 0   // the user typed 0</div>
        <div class="card bbad" style="display:flex;align-items:center;gap:30px" ${a(1, 0.6, 'left')}${out(2)}><span class="check no">✗</span><span class="big">input || 1</span><span class="big muted">→</span><span class="big bad">1</span><span class="pill bad" style="margin-left:auto">0 is falsy: bug</span></div>
        <div class="card bgood" style="display:flex;align-items:center;gap:30px" ${a(1, 1.6, 'left')}${out(2)}><span class="check ok">✓</span><span class="big">input ?? 1</span><span class="big muted">→</span><span class="big good">0</span><span class="pill good" style="margin-left:auto">only null / undefined</span></div>
      </div>
      <div class="fill" style="display:flex;flex-direction:column;gap:26px;padding:20px 120px">
        ${[['order?.items?.length', 'undefined, not a crash'], ['`/product/${id}`', "'/product/8'"], ["count === 1 ? 'item' : 'items'", "'items'"]]
          .map(([e, r], i) => `<div class="card" style="display:flex;align-items:center;gap:30px" ${a(2, 0.3 + i * 0.8, 'left')}${out(3)}><span class="big" style="font-size:34px">${e}</span><span class="big muted" style="font-size:34px">→</span><span class="big info" style="font-size:34px">${r}</span></div>`).join('')}
      </div>
      <div class="fill" style="padding:10px 60px">
        <div class="label" style="margin-bottom:16px" ${a(3, 0.2, 'fade')}>falsy: these six count as false</div>
        <div style="display:flex;gap:16px;flex-wrap:wrap">${['false', '0', "''", 'null', 'undefined', 'NaN'].map((v, i) => `<span class="chip f" ${a(3, 0.4 + i * 0.25, 'pop')}>${v}</span>`).join('')}</div>
        <div class="label" style="margin:40px 0 16px" ${a(3, 2.2, 'fade')}>truthy: everything else, including</div>
        <div style="display:flex;gap:16px;flex-wrap:wrap">${["'0'", "'false'", '[]', '{}', '-1', "' '"].map((v, i) => `<span class="chip t" ${a(3, 2.4 + i * 0.25, 'pop')}>${v}</span>`).join('')}</div>
      </div>`
  },

  // ───────────────────────────── 1.2 conditions and loops
  {
    section: '1.2', title: 'Conditions and loops',
    captions: [
      'With <b>if / else if / else</b>, the first true condition wins, so test the most specific condition first. <b>switch</b> compares with triple equals.',
      '<b>for...of</b> walks through the values of an array. It’s the loop you’ll use most. Add <b>.entries()</b> when you also need the index.',
      'In tests, loops create data-driven tests, one test per row of data, and check every item on a page.',
      'But never write a while loop that keeps checking the page. Playwright’s web-first assertions already wait and retry for you.'
    ],
    html: `<div class="row" style="gap:44px">
      ${code(["if (status === 200) { … }", "else if (status === 404) { … }", "else { … }", '', "switch (method) {", "  case 'GET': … break;", "  case 'POST':", "  case 'PUT': … break;   // shared", "  default: …", "}", '',
        'for (const product of products) { … }', 'for (const [i, p] of products.entries()) { … }'], 0,
        { size: 23, speed: 1.6, style: 'width:860px', marks: [{ line: 11, at: 1, d: 0.2, tone: 'green' }, { line: 12, at: 1, d: 1.4, tone: 'blue' }] })}
      <div class="col" style="flex:1">
        ${card(2, 0.3, `<h4 class="good">✓ Data-driven tests</h4><p class="mono" style="font-size:20px">for (const c of cases)<br>&nbsp;&nbsp;test(\`login: \${c.title}\`, …)</p>`, 'bgood')}
        ${card(2, 1.4, `<h4 class="good">✓ Check every item</h4><p class="mono" style="font-size:20px">for (const name of await home.productNames())<br>&nbsp;&nbsp;expect(name).toContain('Lamp')</p>`, 'bgood')}
        ${card(3, 0.3, `<h4 class="bad">✗ Not for waiting</h4><p>A <b>while</b> loop polling the page is almost always wrong. Use web-first assertions (Part 4).</p>`, 'bbad')}
      </div></div>`
  },

  // ───────────────────────────── 1.3 functions
  {
    section: '1.3', title: 'Functions',
    captions: [
      'A function is a reusable piece of code with inputs, called <b>parameters</b>, and an output, the <b>return value</b>. Page-object methods, fixtures and test bodies are all functions.',
      'Here is a function signature taken apart: a required parameter, a <b>default</b> used when the caller leaves it out, an <b>optional</b> one, and the return type.',
      'A <b>rest parameter</b> collects any number of arguments into an array. A <b>function type</b> describes the shape of a function, like an interface describes an object.',
      'Functions are values: they can be stored, passed and returned. That’s how a Playwright test works. You pass a function, and Playwright calls it later with fixtures.',
      'A <b>closure</b> remembers the variables of the function that created it. Each call to nextTestId keeps counting. Fixtures rely on exactly this.'
    ],
    html: `
      <div class="fill" ${a(0, 0, 'fade')}${out(1)}>
        ${code(['function add(a: number, b: number): number { return a + b; }   // declaration', 'const add2 = (a: number, b: number): number => a + b;           // arrow function', 'const square = (n: number) => n * n;                           // one expression'], 0, { size: 25, d: 0.5 })}
      </div>
      <div class="fill" ${a(1, 0, 'fade')}${out(2)}>
        <div class="big" style="font-size:32px;margin-top:70px;white-space:nowrap"><span class="hljs-keyword">function</span> <span class="hljs-title">formatPrice</span>(<span style="border-bottom:5px solid #79c0ff">amount: number</span>, <span style="border-bottom:5px solid #5fd38d">currency = 'USD'</span>, <span style="border-bottom:5px solid #f2cc60">showCode?: boolean</span>)<span style="border-bottom:5px solid #d2a8ff">: string</span></div>
        <div class="note blue" style="left:470px;top:170px" ${a(1, 0.6, 'pop')}>required</div>
        <div class="note green" style="left:740px;top:170px" ${a(1, 1.3, 'pop')}>default: used if left out</div>
        <div class="note" style="left:1080px;top:232px" ${a(1, 2.0, 'pop')}>optional: boolean | undefined</div>
        <div class="note" style="left:1440px;top:170px;background:#d2a8ff" ${a(1, 2.7, 'pop')}>return type</div>
        <div class="card" style="position:absolute;left:0;right:0;top:340px;display:flex;gap:40px;font-size:26px" ${a(1, 3.4)}>
          <span class="mono">formatPrice(38.99)</span><span class="muted">→</span><span class="mono info">'$38.99'</span>
          <span class="mono" style="margin-left:60px">formatPrice(38.99, 'INR', true)</span><span class="muted">→</span><span class="mono info">'₹38.99 (INR)'</span></div>
      </div>
      <div class="fill" ${a(2, 0, 'fade')}${out(3)}>
        ${code(['function total(...prices: number[]): number {', '  return prices.reduce((sum, p) => sum + p, 0);', '}', 'total(38.99, 29.5, 64);   // 132.49', '',
          'type Validator = (value: string) => string | null;', "const required: Validator = v => (v.trim() ? null : 'is required');"], 2, { size: 25, d: 0.3, speed: 1.4 })}
      </div>
      <div class="fill" ${a(3, 0, 'fade')}${out(4)}>
        ${code(["test('shopper can log in', async ({ page }) => {", "  await page.goto('/login');", '  // …', '});'], 3, { size: 30, d: 0.3 })}
        <div class="note green" style="left:620px;top:-36px" ${a(3, 1.6, 'pop')}>this whole arrow function is a value</div>
        <div class="note blue" style="left:640px;top:250px" ${a(3, 2.6, 'pop')}>Playwright calls it later and passes the fixtures: { page }</div>
      </div>
      <div class="fill" ${a(4, 0, 'fade')}>
        <div class="row" style="gap:50px">
          ${code(['function makeCounter(prefix: string) {', '  let n = 0;', "  return () => `${prefix}-${String(++n).padStart(3, '0')}`;", '}', "const nextTestId = makeCounter('TC');"], 4, { size: 24, d: 0.3, speed: 1.4, style: 'width:1000px', marks: [{ line: 1, at: 4, d: 2.6, tone: 'amber' }] })}
          <div class="col" style="margin-top:20px">${['TC-001', 'TC-002', 'TC-003'].map((t, i) => `<div class="chip t" style="font-size:30px" ${a(4, 3 + i * 0.6, 'pop')}>nextTestId() → ${t}</div>`).join('')}</div>
        </div>
      </div>`
  },

  // ───────────────────────────── 1.4 arrays and objects
  {
    section: '1.4', title: 'Arrays and objects',
    captions: [
      'Most test data is an array of objects: products, cart lines, users, test cases. These three come from the Vortex catalogue.',
      '<b>filter</b> keeps the items that pass a test, here the products in stock. <b>map</b> turns every item into something else, here its price.',
      '<b>find</b> returns the first match or undefined. <b>reduce</b> combines everything into one value, such as a cart total. None of these change the original array.',
      'Watch out for sort. By default it compares text, so 10 comes before 9. Pass a compare function. And sort changes the array itself, so sort a copy.',
      'Copy, don’t mutate: spread makes a changed copy and leaves shared data alone. And triple equals on objects compares identity, so use toEqual for content.'
    ],
    html: `
      <div style="display:flex;gap:22px">
        ${[['LED Desk Lamp', '38.99', 44, 8], ['Clean Code', '29.50', 0, 3], ['Robot Kit', '64.00', 7, 21]].map(([n, p, s, id], i) => `
          <div class="card ${s === 0 ? 'bbad' : ''}" style="flex:1;padding:16px 22px" ${a(0, 0.4 + i * 0.4, 'pop')}>
            <div class="mono muted" style="font-size:18px">id: ${id}</div><div style="font-size:27px;font-weight:600">${n}</div>
            <div class="mono" style="font-size:22px"><span class="info">$${p}</span> · stock <span class="${s === 0 ? 'bad' : 'good'}">${s}</span></div></div>`).join('')}
      </div>
      <div class="col" style="margin-top:26px;gap:14px">
        ${[[1, 0.3, 'products.filter(p => p.stock > 0)', '[LED Desk Lamp, Robot Kit]'], [1, 1.8, 'products.map(p => p.price)', '[38.99, 29.5, 64]'],
           [2, 0.3, 'products.find(p => p.id === 8)', 'LED Desk Lamp  (or undefined)'], [2, 1.8, 'products.reduce((sum, p) => sum + p.price, 0)', '132.49']]
          .map(([at, d, e, r]) => `<div class="card" style="display:flex;gap:26px;align-items:center;padding:14px 24px" ${a(at as number, d as number, 'left')}${out(3)}>
            <span class="mono" style="font-size:25px">${e}</span><span class="muted" style="font-size:25px">→</span><span class="mono info" style="font-size:25px">${r}</span></div>`).join('')}
      </div>
      <div style="position:absolute;left:0;right:0;top:170px" class="col">
        <div class="card bbad" style="display:flex;gap:26px;align-items:center" ${a(3, 0.3, 'left')}${out(4)}><span class="check no">✗</span><span class="big" style="font-size:32px">[10, 9, 1].sort()</span><span class="muted big">→</span><span class="big bad" style="font-size:32px">[1, 10, 9]</span><span class="pill bad" style="margin-left:auto">compares text</span></div>
        <div class="card bgood" style="display:flex;gap:26px;align-items:center" ${a(3, 1.5, 'left')}${out(4)}><span class="check ok">✓</span><span class="big" style="font-size:32px">[...list].sort((a, b) =&gt; a - b)</span><span class="muted big">→</span><span class="big good" style="font-size:32px">[1, 9, 10]</span><span class="pill good" style="margin-left:auto">numbers, on a copy</span></div>
      </div>
      <div style="position:absolute;left:0;right:0;top:170px" class="col">
        <div class="card" style="display:flex;gap:26px;align-items:center" ${a(4, 0.3, 'left')}><span class="big" style="font-size:30px">const copy = { ...product, price: 35 }</span><span class="pill good" style="margin-left:auto">original unchanged</span></div>
        <div class="card bbad" style="display:flex;gap:26px;align-items:center" ${a(4, 1.6, 'left')}><span class="big" style="font-size:30px">{ a: 1 } === { a: 1 }</span><span class="muted big">→</span><span class="big bad" style="font-size:30px">false</span><span class="pill" style="margin-left:auto">use expect(x).toEqual(y)</span></div>
      </div>`
  },

  // ───────────────────────────── 1.5 async basics
  {
    section: '1.5', title: 'Asynchronous code: promises and await',
    captions: [
      'Opening a page, clicking, calling an API: all of these take time. JavaScript doesn’t stop and wait. A slow operation returns a <b>Promise</b>, an object that will hold the result later.',
      'A promise starts <b>pending</b>. Then it is either <b>fulfilled</b> with a value, or <b>rejected</b> with an error.',
      '<b>await</b> pauses the current async function until the promise settles, then gives you the value or throws the error. Async functions always return a promise.',
      'Almost every Playwright call returns a promise, so almost every test line starts with await. The most common beginner bug is a missing await: the test moves on before the click happens.'
    ],
    html: `
      <div style="position:absolute;left:0;right:0;top:20px;height:260px">
        <div class="card" style="position:absolute;left:80px;top:80px;width:300px;text-align:center" ${a(0, 0.6, 'pop')}><div class="label">promise</div><div class="big warn" style="font-size:34px">⏳ pending</div></div>
        <div style="position:absolute;left:400px;top:110px;transform:rotate(-12deg);transform-origin:left center"><div class="arrow" style="left:0;top:0;width:300px" ${a(1, 0.4, 'grow')}></div></div>
        <div style="position:absolute;left:400px;top:170px;transform:rotate(12deg);transform-origin:left center"><div class="arrow" style="left:0;top:0;width:300px" ${a(1, 1.4, 'grow')}></div></div>
        <div class="card bgood" style="position:absolute;left:730px;top:0;width:430px" ${a(1, 0.9, 'pop')}><div class="big good" style="font-size:32px">✓ fulfilled</div><div class="mono muted" style="font-size:21px">with a value: { id: 8, … }</div></div>
        <div class="card bbad" style="position:absolute;left:730px;top:170px;width:430px" ${a(1, 1.9, 'pop')}><div class="big bad" style="font-size:32px">✗ rejected</div><div class="mono muted" style="font-size:21px">with an error: network down</div></div>
      </div>
      <div style="position:absolute;left:0;right:0;top:330px" class="row">
        ${code(['async function getProduct(id: number): Promise<Product> {', '  const res = await fetch(`/api/products/${id}`);', '  return res.json();', '}'], 2, { size: 24, d: 0.3, style: 'width:920px', marks: [{ line: 1, at: 2, d: 2.4, tone: 'blue' }] })}
        <div class="col" style="flex:1">
          ${card(3, 0.4, `<p class="mono bad" style="font-size:21px">page.getByTestId('login-btn').click();</p><p style="font-size:20px">✗ no await: the test races ahead</p>`, 'bbad')}
          ${card(3, 1.8, `<p class="mono good" style="font-size:21px">await page.getByTestId('login-btn').click();</p><p style="font-size:20px">✓ waits for the click</p>`, 'bgood')}
        </div></div>`
  },

  // ───────────────────────────── 1.5 async deep
  {
    section: '1.5', title: 'Async in depth: sequential vs parallel',
    captions: [
      'await inside a for...of loop runs one call after another. Three calls of 100 milliseconds take about 300 milliseconds.',
      '<b>Promise.all</b> with map starts them all together and waits for all of them: about 100 milliseconds. Use it for independent setup, like creating three products through the API.',
      'Promise.all fails as soon as one promise fails. <b>Promise.allSettled</b> waits for all and reports each outcome. Use it for cleanup, where one failed delete must not stop the others.',
      'And beware of forEach with an async callback: it doesn’t wait. Use for...of with await, or Promise.all with map.'
    ],
    html: `
      <div style="position:absolute;left:0;right:0;top:0">
        <div class="label" ${a(0, 0.2, 'fade')}>sequential · for (const n of list) await call(n)</div>
        <div style="position:relative;height:150px;margin-top:14px">
          ${[0, 1, 2].map(i => `<div style="position:absolute;top:${i * 48}px;left:${i * 420}px;width:400px;height:38px;border-radius:8px;background:linear-gradient(90deg,#f2cc60,#e0a43a)" ${a(0, 0.6 + i * 1.3, 'grow', 1.25)}><span class="mono" style="color:#0b1624;font-weight:700;padding-left:12px;line-height:38px">call ${'abc'[i]}</span></div>`).join('')}
          <div class="big warn" style="position:absolute;left:1300px;top:40px;font-size:40px" ${a(0, 4.6, 'pop')}>≈ 300 ms</div>
        </div>
        <div class="label" style="margin-top:20px" ${a(1, 0.2, 'fade')}>parallel · await Promise.all(list.map(call))</div>
        <div style="position:relative;height:150px;margin-top:14px">
          ${[0, 1, 2].map(i => `<div style="position:absolute;top:${i * 48}px;left:0;width:400px;height:38px;border-radius:8px;background:linear-gradient(90deg,#5fd38d,#2ea86a)" ${a(1, 0.8, 'grow', 1.25)}><span class="mono" style="color:#0b1624;font-weight:700;padding-left:12px;line-height:38px">call ${'abc'[i]}</span></div>`).join('')}
          <div class="big good" style="position:absolute;left:460px;top:40px;font-size:40px" ${a(1, 2.2, 'pop')}>≈ 100 ms</div>
        </div>
      </div>
      <div style="position:absolute;left:0;right:0;top:420px;display:flex;gap:24px">
        ${card(2, 0.3, `<h4>Promise.all</h4><p>Rejects on the <b>first</b> failure. Good for setup that must all succeed.</p>`, '" style="flex:1' + `"${out(3)} data-x="`)}
        ${card(2, 1.4, `<h4>Promise.allSettled</h4><p>Waits for <b>every</b> promise and reports each one. Good for cleanup.</p>`, 'bgood" style="flex:1' + `"${out(3)} data-x="`)}
        ${card(2, 2.5, `<h4>Promise.race</h4><p>The first to settle wins. Add a timer and you get a timeout.</p>`, '" style="flex:1' + `"${out(3)} data-x="`)}
      </div>
      <div style="position:absolute;left:0;right:0;top:420px" class="row">
        ${code(["['p', 'q'].forEach(async n => { done.push(await call(n)); });", "console.log(done);   // [] — forEach didn't wait"], 3, { size: 23, d: 0.3, style: 'width:1000px', marks: [{ line: 1, at: 3, d: 1.6, tone: 'red' }] })}
        <div class="card bgood" style="flex:1" ${a(3, 2.2, 'pop')}><p class="mono" style="font-size:21px">for (const n of list) await call(n);<br>await Promise.all(list.map(call));</p></div>
      </div>`
  },

  // ───────────────────────────── 1.6 interfaces, types
  {
    section: '1.6', title: 'Interfaces and types',
    captions: [
      'An <b>interface</b> describes the shape of an object. The question mark makes salePrice optional, so its type is number or undefined.',
      'A <b>type alias</b> can name a union. Role can only be one of these strings, so passing \'buyer\' is a compile error.',
      'TypeScript uses <b>structural typing</b>: it compares shapes, not names. Any object with the right properties is a Product, even a plain object literal.',
      'Interface or type? Both describe objects. A common convention: interface for object shapes, type for everything else, like unions and tuples.'
    ],
    html: `<div class="row" style="gap:44px">
      <div class="col" style="width:880px">
        ${code(['interface Product {', '  id: number;', '  name: string;', '  price: number;', '  salePrice?: number;      // optional', '}'], 0, { size: 25, d: 0.3, marks: [{ line: 4, at: 0, d: 2.6, tone: 'amber' }] })}
        ${code(["type Role = 'customer' | 'seller' | 'admin' | 'support';", "login('buyer');   // ✗ not assignable to type 'Role'"], 1, { size: 23, d: 0.3, marks: [{ line: 1, at: 1, d: 1.8, tone: 'red' }] })}
      </div>
      <div class="col" style="flex:1">
        <div class="card" ${a(2, 0.3, 'pop')}><div class="label">a plain object</div>
          <div class="mono" style="font-size:23px;margin-top:10px">{ id: 8, name: 'LED Desk Lamp',<br>&nbsp;&nbsp;price: 38.99 }</div></div>
        <div class="center" style="gap:16px" ${a(2, 1.3, 'pop')}><span class="check ok">✓</span><span style="font-size:26px">fits the shape → it <b>is</b> a Product</span></div>
        ${card(3, 0.3, `<h4>Convention</h4><p><b class="info">interface</b> for object shapes<br><b class="warn">type</b> for unions, intersections, tuples</p>`, 'binfo')}
      </div></div>`
  },

  // ───────────────────────────── 1.6 classes and generics
  {
    section: '1.6', title: 'Classes and generics: every page object is a class',
    captions: [
      'A class groups data and behaviour. Every page object is a class. <b>extends</b> inherits from a base class, and <b>super</b> calls its constructor.',
      'Access modifiers: <b>public</b> is visible everywhere, <b>protected</b> only in the class and its subclasses, <b>private</b> only in the class. <b>readonly</b> can be set once, in the constructor.',
      'An <b>abstract</b> class can’t be created with new. BasePage is abstract, so every page must say which URL it opens.',
      'A <b>generic</b> is a type parameter. first of T works for any array and keeps the type: an array of strings gives a string or undefined.'
    ],
    html: `
      <div style="position:absolute;left:0;top:0;width:620px;height:600px">
        <div class="card binfo" style="position:absolute;left:140px;top:0;width:340px;text-align:center" ${a(0, 0.4, 'pop')}><div class="label">abstract</div><div class="big" style="font-size:30px">BasePage</div><div class="mono muted" style="font-size:18px">page · goto() · path</div></div>
        ${['LoginPage', 'HomePage', 'CartPage'].map((n, i) => `
          <div class="varrow" style="left:${100 + i * 210}px;top:150px;height:90px" ${a(0, 1.2 + i * 0.3, 'growy', 0.5)}></div>
          <div class="card" style="position:absolute;left:${i * 210}px;top:260px;width:200px;text-align:center;padding:16px" ${a(0, 1.6 + i * 0.3, 'pop')}><div class="mono" style="font-size:22px">${n}</div></div>`).join('')}
        <div class="pill" style="position:absolute;left:120px;top:400px" ${a(0, 2.8, 'fade')}>class CartPage extends BasePage</div>
        <div class="card bwarn" style="position:absolute;left:0;top:470px;width:620px" ${a(2, 0.3, 'pop')}><p><b class="warn">abstract</b>: no <b>new BasePage()</b>. Subclasses must define <b>path</b>.</p></div>
      </div>
      <div style="position:absolute;left:680px;right:0;top:0" class="col">
        ${code(['export class CartPage extends BasePage {', "  readonly path = '/cart';", "  readonly total = this.page.getByTestId('cart-total');", '  constructor(page: Page) { super(page); }', '  protected format(n: number) { … }', '}'], 1, { size: 22, d: 0.3, speed: 1.5,
          marks: [{ line: 1, at: 1, d: 2.6, tone: 'green' }, { line: 2, at: 1, d: 3, tone: 'green' }, { line: 4, at: 1, d: 3.4, tone: 'amber' }] })}
        ${code(['function first<T>(items: T[]): T | undefined { return items[0]; }', "first(['smoke', 'cart'])   // string | undefined", 'first([38.99, 64])         // number | undefined'], 3, { size: 22, d: 0.3, speed: 1.4 })}
      </div>`
  },

  // ───────────────────────────── 1.7 narrowing
  {
    section: '1.7', title: 'Union types and narrowing',
    captions: [
      'A value with a union type must be <b>narrowed</b> before you use the parts of one member. After <b>if (typeof x === \'string\')</b>, TypeScript knows x is a string.',
      'A <b>discriminated union</b> gives every member a kind property with a different value. A switch on kind narrows to exactly one member in each case.',
      'The <b>never</b> check in default is the safety net. If someone adds a fourth kind and forgets a case, this line stops compiling.',
      'For data from outside, use a <b>type guard</b>: a function returning <b>value is Product</b>. It checks at run time, and TypeScript trusts the result.'
    ],
    html: `<div class="row" style="gap:40px">
      ${code(['type ApiResult =', "  | { kind: 'ok'; status: 200 | 201; body: { id: number } }", "  | { kind: 'validation'; status: 422; fields: Record<string, string> }", "  | { kind: 'error'; status: number; message: string };", '',
        'function explain(r: ApiResult): string {', '  switch (r.kind) {', "    case 'ok':         return `created ${r.body.id}`;", "    case 'validation': return Object.keys(r.fields).join(', ');", "    case 'error':      return r.message;", '    default:', '      const unreachable: never = r;', '      return unreachable;', '  }', '}'], 1,
        { size: 20.5, d: 0.3, speed: 1.8, style: 'width:1080px', marks: [{ line: 6, at: 1, d: 4.5, tone: 'blue' }, { line: 7, at: 1, d: 5.2, tone: 'green' }, { line: 8, at: 1, d: 5.6, tone: 'green' }, { line: 11, at: 2, d: 0.4, tone: 'amber' }] })}
      <div class="col" style="flex:1">
        ${card(0, 0.4, `<p class="mono" style="font-size:21px">if (typeof value === 'string')<br>&nbsp;&nbsp;value.toUpperCase();  <span class="good">// ✓ a string here</span></p>`, `binfo"${out(1)} data-x="`)}
        ${card(2, 0.8, `<h4 class="warn">Add kind: 'timeout'…</h4><p>…and forget the case → <b class="bad">compile error</b> at the never line.</p>`, 'bwarn')}
        ${card(3, 0.4, `<p class="mono" style="font-size:20px">function isProduct(v: unknown):<br>&nbsp;&nbsp;<span class="good">v is Product</span> { … }</p><p style="font-size:20px">For bigger shapes: a schema (Zod, Part 7).</p>`, 'bgood')}
      </div></div>`
  },

  // ───────────────────────────── 1.8 type tools
  {
    section: '1.8', title: 'Type tools: derive, don’t repeat',
    captions: [
      'You rarely write every type by hand. TypeScript can <b>derive</b> new types from existing ones, so when Product changes, everything built from it changes too.',
      '<b>Omit</b> removes properties: the body you POST has no id, because the server creates it. <b>Partial</b> makes everything optional: the body of a PATCH.',
      '<b>Pick</b> keeps a few properties, <b>Readonly</b> protects shared test data, <b>Record</b> types an object of keys and values, and <b>keyof</b> lists property names.',
      '<b>as const</b> keeps exact values and makes them readonly. <b>satisfies</b> checks a value against a type without widening it, so a typo like TEST_CARDS.decline won’t compile.'
    ],
    html: `
      <div class="card binfo" style="position:absolute;left:640px;top:180px;width:400px;text-align:center" ${a(0, 0.4, 'pop')}${out(3)}><div class="label">base type</div><div class="big">Product</div><div class="mono muted" style="font-size:18px">id · name · price · stock</div></div>
      ${[[1, 0.3, 0, 0, "Omit&lt;Product, 'id'&gt;", 'POST body'], [1, 1.5, 1180, 0, 'Partial&lt;Product&gt;', 'PATCH body'],
         [2, 0.3, 0, 400, "Pick&lt;Product, 'price' | 'stock'&gt;", 'just two fields'], [2, 1.2, 1180, 400, 'Readonly&lt;Product&gt;', 'shared test data'],
         [2, 2.1, 0, 200, 'Record&lt;string, number&gt;', 'price list'], [2, 3.0, 1180, 200, 'keyof Product', "'id' | 'name' | 'price' | 'stock'"]]
        .map(([at, d, x, y, t, n]) => `<div class="card" style="position:absolute;left:${x}px;top:${y}px;width:500px;padding:16px 22px" ${a(at as number, d as number, 'pop')}${out(3)}><div class="mono info" style="font-size:23px;font-weight:700">${t}</div><div class="muted" style="font-size:20px;margin-top:4px">${n}</div></div>`).join('')}
      <div style="position:absolute;left:0;right:0;top:20px" class="row">
        ${code(["const ROLES = ['customer', 'seller', 'admin'] as const;", 'type Role = (typeof ROLES)[number];   // the three literals', '',
          "const TEST_CARDS = { success: '4242…', declined: '4000…0002' }", '  satisfies Record<string, string>;', 'TEST_CARDS.decline   // ✗ compile error: a typo, caught'], 3, { size: 23, d: 0.3, speed: 1.4, style: 'width:1100px', marks: [{ line: 5, at: 3, d: 4.4, tone: 'red' }] })}
      </div>`
  },

  // ───────────────────────────── 1.9 errors and toolbox
  {
    section: '1.9', title: 'Errors and the everyday toolbox',
    captions: [
      '<b>try</b> runs code that may fail, <b>catch</b> handles the error, and <b>finally</b> always runs: the place to clean up. In strict TypeScript the caught error is <b>unknown</b>.',
      'A custom error class adds fields like status and code. Handle the errors you expect, and <b>re-throw</b> the rest. A catch that swallows everything gives you a test that passes when it should fail.',
      'Your toolbox: a <b>Set</b> finds duplicates, regex groups pull an order number apart, and dates need an explicit time zone, or the test passes in India and fails on a US CI server.'
    ],
    html: `<div class="row" style="gap:40px">
      ${code(['class ApiError extends Error {', '  constructor(public status: number, message: string) { super(message); }', '}', '', 'try {', '  await createProduct(body);', '} catch (e) {', '  if (e instanceof ApiError && e.status === 422) report(e);', '  else throw e;            // re-throw the unexpected', '} finally {', '  await cleanUp();', '}'], 0,
        { size: 22, d: 0.3, speed: 1.6, style: 'width:980px', marks: [{ line: 8, at: 1, d: 0.6, tone: 'amber' }, { line: 10, at: 0, d: 4.4, tone: 'green' }] })}
      <div class="col" style="flex:1">
        ${card(1, 1.6, `<h4 class="bad">Never swallow errors</h4><p>An empty catch hides real failures: the test goes green when it should be red.</p>`, `bbad"${out(2)} data-x="`)}
        <div class="card" style="padding:16px 22px" ${a(2, 0.3, 'pop')}><p class="mono" style="font-size:20px">new Set(names).size !== names.length</p><p style="font-size:19px" class="muted">→ duplicate products in the grid</p></div>
        <div class="card" style="padding:16px 22px" ${a(2, 1.4, 'pop')}><p class="mono" style="font-size:20px">/ORD-(\\d{8})-(\\d{4})/</p><p style="font-size:19px" class="muted">→ date and sequence as groups</p></div>
        <div class="card bwarn" style="padding:16px 22px" ${a(2, 2.5, 'pop')}><p class="mono" style="font-size:20px">toLocaleDateString('en-US', { timeZone: 'UTC' })</p><p style="font-size:19px" class="muted">→ same text on every machine</p></div>
      </div></div>`
  },

  // ───────────────────────────── 1.10 modules
  {
    section: '1.10', title: 'Modules: import and export',
    captions: [
      'Every file with an import or export is a <b>module</b>. Its variables are private unless exported.',
      'Named exports keep the same name everywhere, and editors can auto-import them. A default export lets the importer choose the name. The <b>type</b> keyword imports only a type.',
      'Paths starting with dot are your own files. Bare names are packages from node_modules, and <b>node:</b> marks Node.js built-ins. This project is CommonJS, so top-level await goes inside a main function.'
    ],
    html: `<div class="row" style="gap:120px;align-items:center">
      ${code(['// utils/TestData.ts', 'export const TestData = { … };', 'export type UserKey = …;', 'export default class Logger { … }'], 0, { size: 24, d: 0.3, style: 'width:620px' })}
      <div class="arrow" style="position:relative;width:0;height:0;display:none"></div>
      ${code(['// tests/ui/login.spec.ts', "import { TestData, type UserKey } from '../../utils/TestData';", "import Logger from '../../utils/Logger';", "import { test, expect } from '@playwright/test';", "import fs from 'node:fs/promises';"], 1, { size: 22, d: 0.3, speed: 1.4, style: 'flex:1',
        marks: [{ line: 1, at: 2, d: 0.4, tone: 'blue' }, { line: 3, at: 2, d: 1.2, tone: 'green' }, { line: 4, at: 2, d: 2.0, tone: 'amber' }] })}
    </div>
    <div class="arrow" style="left:640px;top:110px;width:100px" ${a(1, 0.1, 'grow')}></div>
    <div style="position:absolute;left:0;right:0;top:420px;display:flex;gap:20px">
      <span class="pill" ${a(2, 0.4, 'pop')}>'./' or '../' → your files</span>
      <span class="pill good" ${a(2, 1.2, 'pop')}>'@playwright/test' → a package</span>
      <span class="pill" style="border-color:#f2cc60" ${a(2, 2.0, 'pop')}>'node:fs' → Node.js built-in</span>
      <span class="pill" ${a(2, 2.8, 'pop')}>CommonJS: wrap await in main()</span>
    </div>`
  },

  // ───────────────────────────── 1.11 common errors
  {
    section: '1.11', title: 'Common TypeScript errors and fixes',
    captions: [
      'You will see the same few errors again and again. TS2322 and TS2345: a wrong value or argument type. TS2339: a typo, or a union that isn’t narrowed yet.',
      'TS18048, possibly undefined: find, optional properties and Map.get can all return undefined. Check it, use optional chaining, or give a default with ??.',
      'TS2451 means two script files share a scope: add <b>export {}</b>. TS1378 is top-level await in CommonJS: wrap it in an async main function.'
    ],
    html: `<div class="col" style="gap:12px">
      ${[[0, 'TS2322 / TS2345', 'not assignable to type / parameter', "openById(8), not openById('8')"], [0, 'TS2339', 'property does not exist', 'fix the spelling, or narrow the union first'],
         [1, 'TS18048', "'x' is possibly 'undefined'", 'if (!x) throw …  ·  x?.y  ·  x ?? fallback'], [1, 'TS7006', "parameter implicitly has 'any'", 'add a type: (name: string)'],
         [2, 'TS2451', 'cannot redeclare block-scoped variable', 'add export {} to the file'], [2, 'TS1378', 'top-level await not allowed', 'wrap it in async function main()']]
        .map(([at, c, m, f], i, all) => `<div class="card" style="display:grid;grid-template-columns:270px 560px 1fr;gap:20px;align-items:center;padding:14px 24px" ${a(at as number, 0.3 + all.slice(0, i).filter(x => x[0] === at).length * 1.4, 'left')}>
          <span class="mono warn" style="font-size:24px;font-weight:700">${c}</span><span style="font-size:22px">${m}</span><span class="mono good" style="font-size:21px">✓ ${f}</span></div>`).join('')}
    </div>`
  },

  // ───────────────────────────── 1.12 TS in a Playwright test
  {
    section: '1.12', title: 'TypeScript in a Playwright test',
    captions: [
      'Everything comes together in a real test. It starts with named imports, plus a type import: Page.',
      'Card is a type with a literal union. The data uses <b>as const</b> and <b>satisfies</b>, so every card is checked against Card and keeps its exact values.',
      'pay is a typed helper. It takes a Page and a Card and returns a Promise of void, so callers must await it.',
      'A for...of loop makes one test per card: a data-driven test. The test body is an arrow function that destructures the page fixture.',
      'Every Playwright call is awaited. The ternary narrows on the literal label to pick the locator, and a web-first assertion waits for it to be visible.'
    ],
    html: `${code(["import { test, expect, type Page } from '@playwright/test';", '', "type Card = { number: string; label: 'success' | 'declined' };", 'const CARDS = [', "  { number: '4242 4242 4242 4242', label: 'success' },", "  { number: '4000 0000 0000 0002', label: 'declined' }",
      '] as const satisfies readonly Card[];', '', 'async function pay(page: Page, card: Card): Promise<void> {', "  await page.getByLabel('Card number', { exact: true }).fill(card.number);", '}', '',
      'for (const card of CARDS) {', '  test(`checkout with the ${card.label} card`, async ({ page }) => {', "    await page.goto('/checkout/payment');", '    await pay(page, card);', "    const outcome = card.label === 'success'",
      "      ? page.getByTestId('order-confirmation')", "      : page.getByTestId('payment-error');", '    await expect(outcome).toBeVisible();', '  });', '}'], 0,
      { size: 17.5, d: 0.3, speed: 3.2, style: 'width:1100px', marks: [
        { line: 0, at: 0, d: 2.6, out: 1, tone: 'blue' }, { line: 2, at: 1, d: 0.2, out: 2, tone: 'amber' }, { line: 6, at: 1, d: 1, out: 2, tone: 'amber' },
        { line: 8, at: 2, d: 0.2, out: 3, tone: 'green' }, { line: 12, at: 3, d: 0.2, out: 4, tone: 'blue' }, { line: 13, at: 3, d: 0.9, out: 4, tone: 'blue' },
        { line: 15, at: 4, d: 0.2, tone: 'green' }, { line: 16, at: 4, d: 0.9, tone: 'amber' }, { line: 19, at: 4, d: 1.6, tone: 'green' }] })}
      <div style="position:absolute;left:1150px;right:0;top:0" class="col">
        ${[[0, 'Named imports + type import'], [1, 'Literal union · as const · satisfies'], [2, 'Typed helper → Promise&lt;void&gt;'], [3, 'Data-driven loop · arrow fn · { page }'], [4, 'await everything · narrowing · web-first assertion']]
          .map(([at, t], i) => `<div class="card" style="padding:14px 20px" ${a(at as number, 0.5, 'right')}><span class="mono info" style="font-size:20px">${i + 1}</span> <span style="font-size:22px">${t}</span></div>`).join('')}
      </div>`
  },

  // ───────────────────────────── 1.13 practice
  {
    section: '1.13', title: 'Practice: a tiny test runner',
    captions: [
      'Your assignment: a program that stores test cases, runs them and prints PASS or FAIL. That is what Playwright Test does for you, so building a tiny one shows what a test runner is.',
      'Run it with npx tsx. TC-04 fails on purpose, and the last line says 3 passed, 1 failed. The site must be running, because the cases call its API.',
      'Then extend it: add new cases, a timeout, a discriminated union for results, tags with a command-line filter, and parallel runs with Promise.allSettled.'
    ],
    html: `<div class="row" style="gap:40px">
      <div class="card" style="width:1000px;padding:0;overflow:hidden" ${a(0, 0.4, 'pop')}>
        <div style="padding:12px 18px;background:#13263c;display:flex;gap:8px">${['#ff5f57', '#febc2e', '#28c840'].map(c => `<span style="width:14px;height:14px;border-radius:50%;background:${c}"></span>`).join('')}</div>
        <div class="mono" style="font-size:22px;line-height:1.75;padding:20px 26px;white-space:pre">
<span ${a(1, 0.2, 'type', 1)} style="display:inline-block"><span class="good">$</span> npx tsx basics/04-assignment-runner.ts</span>
<span ${a(1, 1.4, 'fade')} style="display:inline-block"><span class="good">PASS</span>  TC-01  Products API answers 200</span>
<span ${a(1, 1.8, 'fade')} style="display:inline-block"><span class="good">PASS</span>  TC-02  Product 8 is the LED Desk Lamp</span>
<span ${a(1, 2.2, 'fade')} style="display:inline-block"><span class="good">PASS</span>  TC-03  Wrong password is rejected with 401</span>
<span ${a(1, 2.6, 'fade')} style="display:inline-block"><span class="bad">FAIL</span>  TC-04  Deliberately failing case (shows a FAIL)</span>
<span ${a(1, 3.2, 'fade')} style="display:inline-block">3 passed, <span class="bad">1 failed</span></span></div></div>
      <div class="col" style="flex:1;gap:12px">
        ${['TC-05: search “lamp” finds the lamp', 'TC-06: locked_user gets HTTP 423', 'timeoutMs per case', "Result as a discriminated union", "tags + a CLI filter: smoke", 'run in parallel: allSettled']
          .map((t, i) => `<div class="card" style="padding:12px 18px;font-size:21px" ${a(2, 0.4 + i * 0.55, 'right')}><span class="info mono">${i + 1}</span>  ${t}</div>`).join('')}
      </div></div>`
  },

  // ───────────────────────────── recap
  {
    section: 'Recap', title: 'What to remember',
    captions: [
      'Let’s recap. Types are checked by tsc, not by the test run. Prefer const, triple equals and ??. Type parameters and return values.',
      'Arrays of objects with filter, map, find and reduce. Await every Playwright call, and use Promise.all for independent work.',
      'Classes for page objects, unions with narrowing, derived types instead of copies. Never swallow errors.',
      'Now open vortex-practice, run npm run basics, and break something on purpose. Next up, Part 2: Playwright for beginners.'
    ],
    html: `<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:18px">
      ${[[0, 'npx tsc --noEmit in CI'], [0, 'const · === · ??'], [0, 'Type params & returns'], [1, 'filter · map · find · reduce'], [1, 'await every Playwright call'], [1, 'Promise.all for setup'],
         [2, 'Page objects are classes'], [2, 'Narrow unions; never check'], [2, 'Omit · Partial · as const · satisfies']]
        .map(([at, t], i, all) => `<div class="card bgood" style="display:flex;gap:16px;align-items:center;padding:20px 22px" ${a(at as number, 0.4 + all.slice(0, i).filter(x => x[0] === at).length * 0.7, 'pop')}><span class="check ok">✓</span><span style="font-size:25px">${t}</span></div>`).join('')}
    </div>
    <div style="position:absolute;left:0;right:0;top:400px;display:flex;justify-content:center;gap:40px;align-items:center" ${a(3, 0.5, 'up')}>
      <div class="card binfo" style="text-align:center;padding:20px 40px"><div class="label">try it now</div><div class="big" style="font-size:34px;margin-top:6px">npm run basics</div></div>
      <div class="big muted">→</div>
      <div class="card" style="text-align:center;padding:20px 40px"><div class="label">next</div><div style="font-size:32px;font-weight:700;margin-top:6px">Part 2 · Playwright for beginners</div></div>
    </div>`
  }
];
