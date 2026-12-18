// Copies the open source libraries and fonts the app ships with out of node_modules.
const fs = require('fs'), path = require('path'), R = path.join(__dirname, '..'), N = path.join(R, 'node_modules'), V = path.join(R, 'ui/vendor');
fs.mkdirSync(path.join(V, 'fonts'), { recursive: true });
const cp = (a, b) => fs.copyFileSync(path.join(N, a), path.join(V, b));
cp('mediabunny/dist/bundles/mediabunny.min.mjs', 'mediabunny.min.mjs'); cp('@mediabunny/aac-encoder/dist/bundles/mediabunny-aac-encoder.min.mjs', 'mediabunny-aac-encoder.min.mjs'); cp('mediabunny/LICENSE', 'mediabunny.LICENSE');
let css = '';
for (const [pkg, fam, faces] of [['inter', 'Inter', ['400', '500', '600', '700', '900']], ['playfair-display', 'Playfair Display', ['400', '700', '900', '400-italic']], ['caveat', 'Caveat', ['500', '700']], ['courier-prime', 'Courier Prime', ['400', '700']], ['archivo', 'Archivo', ['400', '800', '900']]]) {
  const d = `@fontsource/${pkg}/files/`; cp(`@fontsource/${pkg}/LICENSE`, `fonts/${pkg}.LICENSE`);
  for (const f of faces) for (const [sub, ur] of [['cyrillic', 'U+0301,U+0400-045F,U+0490-0491,U+04B0-04B1,U+2116'], ['cyrillic-ext', 'U+0460-052F,U+1C80-1C8A,U+20B4,U+2DE0-2DFF,U+A640-A69F,U+FE2E-FE2F'], ['latin-ext', 'U+0100-02BA,U+1E00-1E9F,U+20A0-20C0'], ['latin', 'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212']]) {
    const it = f.endsWith('italic'), n = `${pkg}-${sub}-${it ? f : f + '-normal'}.woff2`; if (!fs.existsSync(path.join(N, d + n))) continue; cp(d + n, 'fonts/' + n);
    css += `@font-face{font-family:"${fam}";font-weight:${f.slice(0, 3)};font-style:${it ? 'italic' : 'normal'};font-display:swap;src:url(fonts/${n}) format("woff2");unicode-range:${ur}}\n`;
  }
}
fs.writeFileSync(path.join(V, 'fonts.css'), css); console.log('vendored');
