/* MediaForge tests — run: node tests/test.js
   Extracts the pure-logic <script id="mf-core"> block from index.html and
   tests it directly, plus structural checks on the single-file app. */
'use strict';
const fs = require('fs');
const path = require('path');
const assert = require('assert');

const root = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');

const m = html.match(/<script id="mf-core">([\s\S]*?)<\/script>/);
assert(m, 'mf-core script block must exist in index.html');
const mod = { exports: {} };
new Function('module', 'exports', 'globalThis', m[1])(mod, mod.exports, {});
const MF = mod.exports;
assert(MF && typeof MF.computeResize === 'function', 'core exports loaded');

let passed = 0;
function check(name, fn) { fn(); passed++; console.log('ok -', name); }

/* --- resize --- */
check('percent resize', () => assert.deepStrictEqual(
  MF.computeResize(2000, 1000, { mode: 'percent', percent: 50 }), { w: 1000, h: 500 }));
check('percent clamped', () => assert.deepStrictEqual(
  MF.computeResize(100, 100, { mode: 'percent', percent: 9999 }), { w: 400, h: 400 }));
check('px resize keeps aspect from width', () => assert.deepStrictEqual(
  MF.computeResize(1600, 900, { mode: 'px', width: 800, lockAspect: true }), { w: 800, h: 450 }));
check('px resize exact when unlocked', () => assert.deepStrictEqual(
  MF.computeResize(1600, 900, { mode: 'px', width: 800, height: 800, lockAspect: false }), { w: 800, h: 800 }));
check('preset resize exact social size', () => assert.deepStrictEqual(
  MF.computeResize(4000, 3000, { mode: 'preset', presetId: 'story' }), { w: 1080, h: 1920 }));
check('unknown preset falls back to original', () => assert.deepStrictEqual(
  MF.computeResize(640, 480, { mode: 'preset', presetId: 'nope' }), { w: 640, h: 480 }));
check('original resize', () => assert.deepStrictEqual(
  MF.computeResize(640, 480, { mode: 'original' }), { w: 640, h: 480 }));
check('10 social presets, all positive', () => {
  assert.strictEqual(MF.SOCIAL_PRESETS.length, 10);
  MF.SOCIAL_PRESETS.forEach(p => { assert(p.w > 0 && p.h > 0 && p.label); });
});

/* --- crop / rotate --- */
check('centre crop 16:9 from square', () => {
  const r = MF.cropRect(1000, 1000, 16, 9);
  assert.strictEqual(r.w, 1000); assert.strictEqual(r.h, 563); assert.strictEqual(r.x, 0);
});
check('centre crop 1:1 from wide', () => {
  const r = MF.cropRect(1920, 1080, 1, 1);
  assert.deepStrictEqual(r, { x: 420, y: 0, w: 1080, h: 1080 });
});
check('no crop returns full frame', () =>
  assert.deepStrictEqual(MF.cropRect(800, 600, 0, 0), { x: 0, y: 0, w: 800, h: 600 }));
check('parseAspect', () => {
  assert.deepStrictEqual(MF.parseAspect('9:16'), { w: 9, h: 16 });
  assert.strictEqual(MF.parseAspect(''), null);
  assert.strictEqual(MF.parseAspect('wide'), null);
});
check('rotatedSize swaps on 90/270 only', () => {
  assert.deepStrictEqual(MF.rotatedSize(800, 600, 90), { w: 600, h: 800 });
  assert.deepStrictEqual(MF.rotatedSize(800, 600, 180), { w: 800, h: 600 });
  assert.deepStrictEqual(MF.rotatedSize(800, 600, -90), { w: 600, h: 800 });
});

/* --- enhance --- */
check('filterString', () =>
  assert.strictEqual(MF.filterString({ brightness: 110, contrast: 90, saturation: 120 }),
    'brightness(1.10) contrast(0.90) saturate(1.20)'));
check('filterString defaults are neutral', () =>
  assert.strictEqual(MF.filterString({}), 'brightness(1.00) contrast(1.00) saturate(1.00)'));
check('auto-enhance preset shape', () => {
  const p = MF.autoEnhancePreset();
  ['brightness', 'contrast', 'saturation', 'sharpness', 'denoise'].forEach(k => assert(k in p, k));
});
check('sharpen kernel sums to 1', () => {
  const k = MF.sharpenKernel(0.5);
  assert(Math.abs(k.reduce((a, b) => a + b, 0) - 1) < 1e-9);
  assert.strictEqual(k[4], 3);
});
check('sharpen increases centre contrast', () => {
  // 3x3 grey field with a bright centre
  const d = new Uint8ClampedArray(3 * 3 * 4).fill(100);
  for (let i = 0; i < 9; i++) d[i * 4 + 3] = 255;
  d[(1 * 3 + 1) * 4] = d[(1 * 3 + 1) * 4 + 1] = d[(1 * 3 + 1) * 4 + 2] = 150;
  const out = MF.sharpenPixels(d, 3, 3, 0.5);
  assert(out[(1 * 3 + 1) * 4] > 150, 'centre should get brighter, got ' + out[16]);
});
check('sharpen amount 0 is identity', () => {
  const d = new Uint8ClampedArray([10, 20, 30, 255, 40, 50, 60, 255, 70, 80, 90, 255,
    1, 2, 3, 255, 4, 5, 6, 255, 7, 8, 9, 255, 11, 12, 13, 255, 14, 15, 16, 255, 17, 18, 19, 255]);
  assert.deepStrictEqual([...MF.sharpenPixels(d, 3, 3, 0)], [...d]);
});
check('denoise pulls outlier toward neighbourhood', () => {
  const d = new Uint8ClampedArray(3 * 3 * 4).fill(100);
  for (let i = 0; i < 9; i++) d[i * 4 + 3] = 255;
  d[16] = 255; // centre red spike
  const out = MF.denoisePixels(d, 3, 3, 0.8);
  assert(out[16] < 255 && out[16] > 100, 'spike softened, got ' + out[16]);
});
check('videoFilter presets', () => {
  assert.strictEqual(MF.videoFilter('none'), 'none');
  assert(MF.videoFilter('mono').includes('grayscale'));
  assert(MF.videoFilter('auto').includes('saturate(1.18)'));
});

/* --- quality / target size --- */
check('nextQuality lowers when over target', () => {
  const q = MF.nextQuality(90, 400000, 100000);
  assert(q < 90 && q >= 10, 'got ' + q);
});
check('nextQuality null when already under target', () =>
  assert.strictEqual(MF.nextQuality(90, 50000, 100000), null));
check('nextQuality floor: null at low quality so caller shrinks dimensions', () => {
  assert.strictEqual(MF.nextQuality(12, 9999999, 1000), null);
  const q = MF.nextQuality(50, 9999999, 1000);
  assert(q >= 10 && q < 50, 'got ' + q);
});

/* --- time / trim --- */
check('parseTime seconds and m:ss and h:mm:ss', () => {
  assert.strictEqual(MF.parseTime('90'), 90);
  assert.strictEqual(MF.parseTime('1:30'), 90);
  assert.strictEqual(MF.parseTime('1:02:03'), 3723);
  assert.strictEqual(MF.parseTime(''), null);
  assert.strictEqual(MF.parseTime('abc'), null);
});
check('formatTime', () => {
  assert.strictEqual(MF.formatTime(90), '1:30.0');
  assert.strictEqual(MF.formatTime(5), '0:05.0');
});
check('validateTrim ok / bad / clamped', () => {
  assert.strictEqual(MF.validateTrim(2, 8, 10).ok, true);
  assert.strictEqual(MF.validateTrim(8, 2, 10).ok, false);
  assert.strictEqual(MF.validateTrim(0, null, 10).end, 10);
  assert.strictEqual(MF.validateTrim(-5, 99, 10).end, 10);
});
check('progressPercent', () => {
  assert.strictEqual(MF.progressPercent(5, 0, 10), 50);
  assert.strictEqual(MF.progressPercent(99, 0, 10), 100);
});

/* --- codecs / filenames / misc --- */
check('chooseVideoMime honours preference + support', () => {
  const onlyWebm = m2 => m2.startsWith('video/webm');
  assert(MF.chooseVideoMime('mp4', onlyWebm).startsWith('video/webm'), 'falls back to webm');
  assert(MF.chooseVideoMime('auto', () => true).startsWith('video/mp4'), 'auto prefers mp4 when supported');
  assert.strictEqual(MF.chooseVideoMime('auto', () => false), '');
});
check('extForMime', () => {
  assert.strictEqual(MF.extForMime('image/jpeg'), 'jpg');
  assert.strictEqual(MF.extForMime('video/webm;codecs=vp9,opus'), 'webm');
  assert.strictEqual(MF.extForMime('application/x'), 'bin');
});
check('outputFilename sanitises', () => {
  assert.strictEqual(MF.outputFilename('My Photo!.HEIC', 'forge', 'image/webp'), 'My-Photo-forge.webp');
  assert.strictEqual(MF.outputFilename('', '', 'image/png'), 'media.png');
});
check('formatBytes', () => {
  assert.strictEqual(MF.formatBytes(512), '512 B');
  assert.strictEqual(MF.formatBytes(2048), '2.0 KB');
  assert.strictEqual(MF.formatBytes(5 * 1048576), '5.00 MB');
});
check('file type detection', () => {
  assert(MF.isImageFile({ type: 'image/png', name: 'a.png' }));
  assert(MF.isImageFile({ type: '', name: 'a.JPG' }));
  assert(!MF.isImageFile({ type: 'video/mp4', name: 'a.mp4' }));
  assert(MF.isVideoFile({ type: '', name: 'clip.mov' }));
});
check('suggestedBitrate + savings', () => {
  assert(MF.suggestedBitrateKbps(1920, 1080, 30) > MF.suggestedBitrateKbps(640, 360, 30));
  assert.strictEqual(MF.savingsPercent(1000, 250), 75);
  assert.strictEqual(MF.savingsPercent(0, 10), 0);
});

/* --- structural checks on the app --- */
check('single file, no CDN / external resources', () => {
  assert(!/src=["']https?:/i.test(html), 'no external script/img src');
  assert(!/href=["']https?:/i.test(html), 'no external href');
  assert(!/<link[^>]+stylesheet/i.test(html), 'no external stylesheet');
});
check('real engines wired: canvas encode, captureStream, MediaRecorder', () => {
  ['toBlob', 'captureStream', 'MediaRecorder', 'getImageData', 'localStorage',
   'image/avif', 'image/webp', 'drag', 'poster'].forEach(s =>
    assert(html.toLowerCase().includes(s.toLowerCase()), 'missing ' + s));
});
check('accessibility basics present', () => {
  assert(html.includes('Skip to the tool'));
  assert(html.includes('aria-selected'));
  assert(html.includes('lang="en"'));
  assert((html.match(/<label/g) || []).length >= 15, 'labelled controls');
});
check('honest limits stated in UI', () => {
  assert(/not.*AI upscaling/i.test(html));
  assert(/real time/i.test(html));
  assert(/strips EXIF|metadata stripped/i.test(html));
});
check('companion files exist', () => {
  ['README.md', 'LICENSE', path.join('docs', 'LIMITS.md'),
   path.join('assets', 'hero.svg'), path.join('assets', 'logo.svg'),
   'social-preview.png'].forEach(f =>
    assert(fs.existsSync(path.join(root, f)), 'missing ' + f));
});

console.log('\n' + passed + ' checks passed.');
