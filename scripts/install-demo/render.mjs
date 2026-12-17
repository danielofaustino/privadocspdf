// Draws scene.html frame by frame with Chrome and writes app/img/install-<device>-<lang>.gif
// plus a still .png of the last step, for people who prefer less motion. It needs ffmpeg and
// playwright-core, which the site does not use, so run it only when the scene changes:
//   NODE_PATH=<folder with playwright-core> node scripts/install-demo/render.mjs [chrome]
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
const { chromium } = createRequire(import.meta.url)('playwright-core');
const FPS = 15, out = fileURLToPath(new URL('../../app/img/', import.meta.url));
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ executablePath: process.argv[2] || '/usr/bin/google-chrome' });
const page = await browser.newPage({ viewport: { width: 360, height: 630 }, deviceScaleFactor: 1.5 });
for (const device of ['iphone', 'android']) for (const lang of ['pt', 'en', 'es']) {
  const tmp = mkdtempSync(tmpdir() + '/install-demo-'), name = `${out}install-${device}-${lang}`;
  await page.goto(`${new URL('scene.html', import.meta.url)}?still&device=${device}&lang=${lang}`);
  const frames = Math.round(await page.evaluate('DURATION') * FPS);
  for (let i = 0; i < frames; i++) {
    await page.evaluate((t) => seek(t), i / FPS);
    await page.screenshot({ path: `${tmp}/${String(i).padStart(4, '0')}.png` });
  }
  // Repeated frames are dropped: the one before simply stays longer.
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-framerate', String(FPS), '-i', `${tmp}/%04d.png`, '-vf', 'mpdecimate=hi=1:lo=1:frac=0,split[a][b];[a]palettegen=max_colors=96:stats_mode=full[p];[b][p]paletteuse=dither=none:diff_mode=rectangle', '-fps_mode', 'vfr', '-loop', '0', '-final_delay', '250', name + '.gif']);
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', `${tmp}/${String(frames - 1).padStart(4, '0')}.png`, '-vf', 'split[a][b];[a]palettegen=max_colors=96[p];[b][p]paletteuse=dither=none', name + '.png']);
  rmSync(tmp, { recursive: true });
  console.log(name.split('/').pop(), frames, 'frames', Math.round(statSync(name + '.gif').size / 1024), 'KB');
}
await browser.close();
