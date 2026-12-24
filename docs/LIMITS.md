# MediaForge — honest limits

MediaForge is a local, single-file tool. What it does, it does for real in your
browser — and where the browser or physics says no, it says so instead of
pretending.

## Images

- **Enhancement is not AI upscaling.** Brightness/contrast/saturation are
  canvas filters; sharpness is a 3×3 convolution kernel; denoise-lite blends
  each pixel toward its neighbourhood average. These can make a good photo
  look crisper, but they cannot invent detail that was never captured, remove
  heavy blur, or reconstruct faces. Enlarging beyond ~150% will look soft,
  because the pixels simply are not there.
- **AVIF depends on your browser.** The app probes real AVIF encoding at
  startup. If unsupported, the option is disabled with an explanation rather
  than silently writing a different format under an `.avif` name. WebP is the
  widely supported modern alternative.
- **Input formats are whatever your browser can decode.** PNG, JPEG, WebP,
  GIF (first frame), BMP and usually AVIF work. HEIC/HEIF works in Safari but
  often not in Chrome/Firefox on desktop — convert to JPEG first there.
  Animated GIF/WebP input becomes a still image.
- **Metadata is stripped, not edited.** Re-encoding through a canvas drops
  EXIF (GPS, camera model, timestamps) and colour profiles. That is a privacy
  win, but it also means wide-gamut colour may shift slightly, and there is no
  way to keep or edit metadata in this tool. Your original file is untouched.
- **Target-KB mode is best-effort.** Quality steps down, then dimensions, for
  up to 10 attempts. Extremely small targets on detailed photos may still land
  above the target; the result list always shows the true final size. PNG is
  lossless, so target mode shrinks PNG by dimensions only — choose WebP/JPEG
  for aggressive size targets.
- **Very large images** (tens of megapixels) are bounded by browser canvas
  limits and memory, especially with sharpen/denoise pixel passes on phones.
  Resize down first if a huge image stalls.
- **Downloads are individual files.** There is deliberately no archive bundle;
  “Download all” sends files one by one, and your browser may ask permission
  for multiple downloads.

## Video

- **Conversion runs in real time.** The video is captured as it plays
  (canvas `captureStream` + `MediaRecorder`), so a 3-minute clip takes about
  3 minutes, the tab must stay visible, and the sound plays while converting.
  This is a browser-platform constraint, not a setting.
- **Codec support varies.** WebM recording works in most Chromium/Firefox
  browsers; MP4 recording depends on the browser/OS. The app detects and
  displays what your browser can actually record before you start, and falls
  back honestly. Output is whatever the browser's encoder produces — no
  two-pass encoding, no x264-style tuning.
- **Input must be playable by your browser.** H.264 MP4 and WebM are safe.
  Some HEVC/MOV files will not play (and therefore cannot be converted) in
  some browsers.
- **Audio** is carried over only when the browser exposes an audio track from
  the playing video; in some browsers the result may be silent. Check the
  output before deleting your original.
- **Trimming is re-encoding, not stream copy.** Every output frame is redrawn,
  so quality is governed by the bitrate you choose; set it generously for
  detailed footage. Frame accuracy is approximate (capture timing), not
  frame-exact editing.
- **Enhance filters** (auto/vivid/mono) are colour filters applied during
  capture — again, not AI upscaling or stabilisation.

## Privacy & platform

- Everything is local: no uploads, no analytics, no external requests. The
  only storage is your settings in `localStorage` (exportable/importable as
  JSON, deletable by clearing site data).
- Because there is no server, there is also no queue, no background rendering
  while the tab is closed, and no sync between devices.
