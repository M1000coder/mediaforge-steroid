# MediaForge

![MediaForge hero](assets/hero.svg)

**Your 6 MB photo, ready for a 500 KB form — resized, converted and cleaned in your browser.**

> Proof: batch PNG/JPEG/WebP conversion, target-size in KB, social presets, before/after slider; metadata is dropped on re-encode. Video trim/resize depends on browser codecs.
> **Try it: open `index.html`, drop one photo, set 500 KB, export.**

## Problem

Your photo is 6 MB and the form only accepts 500 KB. The platform wants exactly 1080×1920, your picture is 4032×3024, and it carries GPS metadata from where you took it. Your video clip needs trimming and shrinking before it will upload. The usual fix is an upload site: hand your files to a stranger's server, wait, download, repeat for every file — or install heavyweight editing software for a two-minute job.

## Result

MediaForge is one self-contained `index.html` that does the whole job locally in your browser. Nothing is uploaded, there is no account, and it keeps working offline after the page loads.

**Photos**

- Drag & drop (or paste) **multiple images** at once, with thumbnails and a before/after compare slider
- Convert between **PNG, JPEG and WebP** — plus **AVIF only when your browser genuinely supports encoding it** (detected live; the option is disabled with an explanation otherwise, never faked)
- Resize by **pixels, percent, or social presets** (Instagram post/portrait, Story/Reel/TikTok 1080×1920, YouTube thumbnail, X post, Facebook cover, LinkedIn, Pinterest, Open Graph, Full HD) — presets cover-crop to the exact size, ready to post
- Centre **crop** to 1:1, 4:5, 3:4, 3:2, 4:3, 16:9, 9:16 or 21:9; **rotate** and **flip**
- **Quality slider** or a **target file size in KB** — quality steps down automatically, then dimensions if needed, until the file fits
- **Enhance**: brightness / contrast / saturation, a real **sharpening convolution**, **denoise-lite** (neighbourhood blend), and a one-click **auto-enhance** preset
- **Batch** processing with individual downloads (or “download all”, sent one by one)
- Every output is freshly re-encoded, so **EXIF metadata (GPS, camera, timestamps) is stripped** — your original stays untouched
- Settings auto-save in the browser and can be **exported/imported as JSON**

**Video**

- Load a clip and see its real metadata (dimensions, duration, size, suggested bitrate)
- **Poster-frame extraction**: pause on any frame, export it as PNG/JPEG/WebP at any width
- **Trim** start/end (seconds or `m:ss`, or “set from current time”) with trim preview
- **Resize and re-encode** via canvas capture + MediaRecorder to **WebM or MP4**, whichever your browser actually supports (detected and shown up front), with **bitrate and fps controls**, an optional enhance filter, progress bar and cancel
- Audio is carried over when the browser exposes it

**Honest limits** (full list in [docs/LIMITS.md](docs/LIMITS.md)): enhancement is filters + sharpening, **not AI upscaling** — it cannot invent detail. Video conversion captures in **real time** and the tab must stay visible. Codec support varies by browser.

## Try it

1. Open `index.html` in any modern browser (double-click the file, or serve the folder with any static host). No install, no build step, no network needed.
2. No photo handy? Click **“Load a sample image”**, then **✨ Auto-enhance**, pick a social preset, and **Process selected** — drag the compare slider to see the difference.
3. For video: drop a clip in the **Video** tab, set a trim, choose a width, and **Convert**. A short clip first is a good test, since conversion runs in real time.

Run the test suite (Node only, no dependencies):

```bash
node tests/test.js
```

The tests extract the pure-logic core from `index.html` and verify resize/crop/rotate maths, the sharpen and denoise pixel operations, target-size quality stepping, trim/time parsing, codec selection, filename handling, and that the app stays a single file with no external resources.

## Project layout

```
index.html          the whole app (UI + image engine + video engine + pure logic)
tests/test.js       Node test suite
docs/LIMITS.md      honest limits and browser-support notes
assets/hero.svg     banner artwork
assets/logo.svg     logo
social-preview.png  1280×640 preview image
```
