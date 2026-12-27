# vortex-practice

The runnable code for the tutorial in `../book/`. See `../book/00-start-here.md` for setup.

```bash
npm ci
npx playwright install chromium
npx playwright test                 # local site at http://localhost:3000 (start it first)
TEST_ENV=live npx playwright test   # the public site
npm run basics                      # Part 1 exercises
npm run test:db                     # Part 8, needs DATABASE_URL
npm run mcp:try                     # Part 12, the MCP server
npm run agent -- --fake             # Part 14, the agent with a scripted model
npm run qa:pipeline -- VQA-101 --replay   # final part: the orchestrated QA pipeline, offline
npm run book                        # rebuild the book from ../src
npm run book:pdf                    # then build playwright-tutorial.pdf (needs python3 + pypdf)
npm run video:part1                 # render the Part 1 (TypeScript) video to ../videos (needs ffmpeg)
npm run video:part2                 # render the Part 2 (Playwright for beginners) video
# voice-over: pip install kokoro-onnx soundfile, download kokoro-v1.0.onnx + voices-v1.0.bin
# (kokoro-onnx GitHub releases, model-files-v1.0), then KOKORO_DIR=<folder> npm run video:part1 (or video:part2)
```
