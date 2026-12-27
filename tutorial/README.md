# Playwright + TypeScript tutorial on Vortex QA

A practice book from first test to MCP servers and AI testing agents. Every example runs against the Vortex QA shop (live at https://vortex-qa.onrender.com, source in `vortex-automation-playground`).

| Read it as | File |
|---|---|
| One web page, works offline, with a clickable contents list and collapsible interview answers | [`playwright-tutorial.html`](playwright-tutorial.html) (download and open in a browser) |
| Print-ready PDF: cover, contents with page numbers, bookmarks, coloured code (A4) | [`playwright-tutorial.pdf`](playwright-tutorial.pdf) |
| Video: Part 1, TypeScript for testers (16 min, 1080p, voice-over and on-screen captions, plus an .srt file) | [`videos/part1-typescript.mp4`](videos/part1-typescript.mp4) |
| Video: Part 2, Playwright for beginners (22½ min, 1080p, voice-over and on-screen captions, plus an .srt file) | [`videos/part2-playwright.mp4`](videos/part2-playwright.mp4) |
| One Markdown file | [`playwright-tutorial.md`](playwright-tutorial.md) |
| One file per part | [`book/`](book/) |

The runnable code is in [`vortex-practice/`](vortex-practice/). Start with [`book/00-start-here.md`](book/00-start-here.md).

## Contents

0. Start here: setup, accounts, commands
1. JavaScript and TypeScript for testers
2. Playwright for beginners
3. Locators and interactions
4. Assertions, waits and synchronisation
5. Advanced browser automation
6. Framework design (POM, fixtures, data, environments)
7. API testing
8. Database testing
9. Advanced QA (parallel, cross-browser, visual, accessibility, traces, reports)
10. CI/CD and DevOps
11. MCP fundamentals and Playwright MCP
12. Build your own MCP server
13. AI and LLM fundamentals
14. Build an AI testing agent
15. Multi-agent architecture
16. Portfolio projects and the 24-week plan
17. Interview question bank
18. Part 17: AI-agent orchestrated QA automation (Jira → test cases → Xray → RTM → Playwright → report)

## Editing the book

The chapters are written in `src/`. Code listings are pulled from `vortex-practice/` when the book is built, so the book always shows the real, tested code. After editing a chapter or a practice file:

```bash
cd vortex-practice
npm run book      # rebuilds book/, playwright-tutorial.md and playwright-tutorial.html
```
