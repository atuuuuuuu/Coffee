<p align="center"><img src="build/icon.png" width="128" alt="Coffee logo: a cup with a terminal prompt inside"></p>
<h1 align="center">Coffee</h1>
<p align="center">A free photo and video editor. Pour one, make something.</p>
<p align="center"><a href="https://github.com/atuuuuuuu/Coffee/releases/latest"><b>Download for Mac, Windows or Linux</b></a></p>

![The video editor with two clips, a title and a music track](docs/video.png)

## `> photo`

RAW files, curves, masks, healing, film looks, crop, batch export.

## `> video`

Drop clips in, cut, add text, export. The main track closes its own gaps. There are one-click transitions, looks and effects, plus keyframes, green screen, captions and LUTs when you want them.

## `> both`

Send a video frame to Photo, or use a photo's colours as a video look.

Your files stay on your computer. No account, no tracking, no watermark. Exports use your graphics card when it has a video encoder.

## Keys

| | |
|---|---|
| `Space` | play |
| `S` | split |
| `Q` `W` | trim start or end to the playhead |
| `T` | add text |
| `Ctrl` or `⌘` + scroll | zoom the timeline |

## Build it yourself

You need [Node](https://nodejs.org) 22.12 or newer.

```
git clone https://github.com/atuuuuuuu/Coffee.git
cd Coffee
npm install
npm start
```

`npm run dist` makes an installer for the computer you're on.

## Good to know

Coffee is early. It can't do motion tracking, multicam, audio effects or HDR yet, and it doesn't open HEIC or AVI files. Downloads aren't signed with a paid certificate, so your system will warn you about them. Found a bug? [Open an issue](https://github.com/atuuuuuuu/Coffee/issues).

## Thank you

To the Claude developer who made **Vignette**, the photo editor that Coffee grew out of. The photo side of this app is your work first. Thank you for making it.

Thanks also to the people behind [Electron](https://github.com/electron/electron), [Mediabunny](https://github.com/Vanilagy/mediabunny), FlashRaw and the bundled fonts. The full list is in [THIRD-PARTY.md](THIRD-PARTY.md).

## Licence

Coffee's own code is [GPL-3.0-or-later](LICENSE). The photo editor in `ui/photo` comes from Vignette and stays its author's work. No licence for it is claimed here.
