<p align="center"><img src="assets/icon.png" width="128" alt="Coffee logo: a cup with a terminal prompt inside"></p>
<h1 align="center">Coffee</h1>
<p align="center">A free photo and video editor. Pour one, make something.</p>

## What it is

One desktop app for editing photos and video, written in Rust. Your files stay on your computer. No account, no tracking, no watermark.

## Status

This is an early rewrite of Coffee in Rust, on the `rust` branch. It is not released yet. The released Coffee is still the Electron version 0.2, which you can [download here](https://github.com/atuuuuuuu/Coffee/releases/latest).

## What works

**Photo:** light, colour, curve, colour mixer, split toning, clarity, sharpening, noise reduction, circle and gradient masks, spot healing, crop and straighten, 12 looks, and saving as JPEG, PNG, TIFF or WebP. It is written to open common camera RAW files, and HEIC on a Mac, but neither has been tested on real camera files yet.

**Video:** several tracks, split, trim, snapping, speed with pitch kept, keyframes, 31 transitions, animated titles, .srt and .vtt captions, green screen, blend modes, adjustment layers, effects, fades, MP4 export and crash recovery. Projects from Coffee 0.2 open here.

**Both:** send a video frame to Photo, a photo to Video, or a photo's colours to a clip. The menus are in English and Mongolian.

**Missing compared with 0.2:** .cube LUTs, the guided tour, copy and paste, WebM export, solo buttons, and dragging keyframes. Looks from 0.2 are not carried over. Nothing uses the graphics card for effects yet, so stacked effects can play below full speed.

## Keys

| | |
|---|---|
| `Space` | play |
| `S` | split |
| `Q` `W` | trim start or end to the playhead |
| `T` | add text |
| `M` | marker |
| `Shift` + `Delete` | delete and close the gap |
| arrows | one frame, with `Shift` one second |
| `⌘` or `Ctrl` + scroll | zoom |
| `\` | hold to see the photo before edits |

## Build it yourself

You need stable [Rust](https://rustup.rs) and [ffmpeg](https://ffmpeg.org) on your PATH.

On Ubuntu or Debian you also need these:

```
sudo apt install ffmpeg libasound2-dev libgtk-3-dev libxkbcommon-dev libwayland-dev
```

Then:

```
git clone -b rust https://github.com/atuuuuuuu/Coffee.git
cd Coffee
cargo run --release
```

To make the Mac app on a Mac, run `packaging/ffmpeg.sh`, `cargo build --release` and `packaging/mac/build.sh`. The disk image ends up in `dist/`.

## First launch on macOS

The app is ad-hoc signed, not signed with a paid Apple certificate, so macOS will block it the first time. Try to open it once, then go to System Settings > Privacy & Security and click Open Anyway.

## Thank you

Coffee's Electron version grew out of Vignette, a photo editor by [Robert Bye](https://github.com/madebybye). This rewrite does not use its code.

The list of libraries and fonts is in [THIRD-PARTY.md](THIRD-PARTY.md).

## Licence

[GPL-3.0-or-later](LICENSE).
