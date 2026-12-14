// Puts the site's nav and footer on the games hub after a build.
// The link sets here point only at routes this site actually serves (the archive this came
// from listed /rankings/, /news/, /cricket/, /demo/, /submit/ and six tools that do not exist here)., so the hub keeps
// the same chrome as the rest of naukriq.me. Idempotent: it marks what it adds and
// skips the file if the marker is already there, which means swapping public/games/
// for a new batch and rebuilding is all that is needed.
import fs from 'node:fs';
import path from 'node:path';

const file = path.join(process.cwd(), 'out', 'games', 'index.html');
if (!fs.existsSync(file)) {
  console.log('games-chrome: no out/games/index.html, skipped');
  process.exit(0);
}
let html = fs.readFileSync(file, 'utf8');
if (html.includes('nq-chrome')) {
  console.log('games-chrome: already applied');
  process.exit(0);
}

const count = (() => {
  try {
    const j = JSON.parse(fs.readFileSync(path.join(process.cwd(), 'public', 'games', 'games.json'), 'utf8'));
    return j.count || (j.games || []).length || 0;
  } catch {
    return 0;
  }
})();

const css = `
<style id="nq-chrome">
  .nq-nav{position:sticky;top:0;z-index:40;display:flex;align-items:center;gap:22px;padding:14px 24px;border-bottom:1px solid #E3DED2;background:rgba(244,242,236,.92);backdrop-filter:blur(10px);font-family:ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;}
  .nq-nav a{color:#45443C;text-decoration:none;font-size:13px;}
  .nq-nav a:hover{color:#12140F;}
  .nq-nav .nq-brand{display:flex;align-items:center;gap:9px;font-weight:700;font-size:16px;color:#12140F;letter-spacing:-.02em;}
  .nq-nav .nq-brand span{display:grid;place-items:center;width:26px;height:26px;border-radius:8px;background:#12140F;color:#C7EE6E;font-size:13px;}
  .nq-nav .nq-links{display:flex;gap:18px;margin-left:6px;}
  .nq-nav .nq-cta{margin-left:auto;background:#12140F;color:#F7F7F2;padding:8px 14px;border-radius:999px;font-weight:600;font-size:12.5px;}
  .nq-related{margin:48px 24px 0;padding:20px 22px;border:1px solid #E3DED2;border-radius:18px;background:#FAF9F4;font-family:ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;}
  .nq-related h2{margin:0 0 4px;font-size:16px;letter-spacing:-.02em;color:#12140F;}
  .nq-related p{margin:0 0 10px;font-size:12.5px;color:#6E6A5E;}
  .nq-related ul{margin:0;padding-left:18px;font-size:13px;color:#45443C;line-height:1.7;}
  .nq-related a{color:#12140F;}
  .nq-foot{margin-top:56px;border-top:1px solid #E3DED2;padding:24px;font-size:12px;color:#6E6A5E;font-family:ui-sans-serif,system-ui,sans-serif;}
  .nq-foot a{color:#45443C;text-decoration:none;margin-right:14px;}
  .nq-foot a:hover{color:#12140F;}
  .nq-play{margin:20px 24px 0;display:flex;flex-wrap:wrap;align-items:center;gap:14px;padding:16px 20px;border:1px solid #E3DED2;border-radius:18px;background:#12140F;color:#F7F7F2;font-family:ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;}
  .nq-play p{margin:0;font-size:13px;color:#D9D6CB;}
  .nq-play strong{color:#F7F7F2;}
  .nq-play a{margin-left:auto;background:#C7EE6E;color:#12140F;padding:8px 14px;border-radius:999px;font-weight:600;font-size:12.5px;text-decoration:none;}
  @media(max-width:760px){.nq-nav .nq-links{display:none}}
</style>`;

const nav = `
<nav class="nq-nav">
  <a class="nq-brand" href="/"><span>N</span>naukriq.me</a>
  <div class="nq-links">
    <a href="/this-week/">This week</a>
    <a href="/latest/">Latest</a>
    <a href="/games/">Games</a>
    <a href="/play/">Play</a>
    <a href="/category/games/">Gaming</a>
    <a href="/tools/">Tools</a>
    <a href="/apis/">Free APIs</a>
    <a href="/top/">Top</a>
  </div>
  <a class="nq-cta" href="/search/">Search launches</a>
</nav>`;

const playBand = `
<section class="nq-play" aria-label="Full games by NaukriQ">
  <p><strong>Two full games, also built here.</strong> Bigger than the ones below, with their own pages and a fullscreen play button.</p>
  <a href="/play/">Play them</a>
</section>`;

const tools = `
<section class="nq-related" aria-label="Tools on naukriq.me">
  <h2>Tools that go with the games</h2>
  <p>The same site runs small browser tools that need no install. Nothing here uploads your files.</p>
  <ul>
    <li><a href="/tools/calculator/">Calculator</a> - add, subtract, multiply and divide with buttons or the keyboard.</li>
    <li><a href="/tools/image-to-pdf/">Image to PDF</a> - turn one or more images into a single PDF in the tab.</li>
    <li><a href="/tools/qr-code/">QR code</a> - make a QR code from any text or link and download the PNG.</li>
    <li><a href="/tools/password-generator/">Password generator</a> - a strong password without sending anything anywhere.</li>
    <li><a href="/tools/word-counter/">Word counter</a> - words, characters and reading time as you type.</li>
    <li><a href="/tools/unit-converter/">Unit converter</a> - length, weight, temperature and data sizes.</li>
  </ul>
  <p><a href="/tools/">All tools</a></p>
</section>`;

const foot = `
<div class="nq-foot">
  <p style="margin:0">${count} browser games, built to run on a phone with no download, no login and no ads inside the games. Scores stay on your device.</p>
  <p style="margin:10px 0 0"><a href="/">Home</a><a href="/latest/">Latest</a><a href="/this-week/">This week</a><a href="/top/">Top</a><a href="/games/">Games</a><a href="/play/">Play</a><a href="/category/games/">Gaming</a><a href="/tools/">Tools</a><a href="/apis/">Free APIs</a><a href="/about/">About</a></p>
  <p style="margin:10px 0 0;color:#6E6A5E">naukriq.me - a directory of newly launched websites and tools, ranked by launch traction.</p>
</div>`;

html = html.replace('</head>', css + '</head>').replace('<body>', '<body>' + nav + playBand).replace('</body>', tools + foot + '</body>');

// The hub markup carries its logos and links relative to itself ("./slug/logo.svg").
// On the live host that resolves against the page URL, so any nested path or a
// trailing slash variant can break the images. Make every game reference absolute.
let absCount = 0;
html = html.replace(/(src|href)="\.\/([^"]*)"/g, (_m, attr, rest) => {
  absCount += 1;
  return `${attr}="/games/${rest}"`;
});

fs.writeFileSync(file, html);
console.log(`games-chrome: rewrote ${absCount} relative game refs to /games/...`);
console.log(`games-chrome: applied to out/games/index.html (${count} games)`);
