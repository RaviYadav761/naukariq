// Puts the site's nav and footer on the games hub after a build, so the hub keeps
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
    <a href="/latest/">Latest</a>
    <a href="/rankings/">Rankings</a>
    <a href="/tools/">Tools</a>
    <a href="/games/">Games</a>
    <a href="/play/">Play</a>
    <a href="/news/">News</a>
    <a href="/cricket/">Cricket</a>
    <a href="/demo/">Demo</a>
    <a href="/apis/">Free APIs</a>
  </div>
  <a class="nq-cta" href="/submit/">Submit a launch</a>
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
    <li><a href="/tools/video-maker/">Video maker</a> - trim, crop and export a clip in the tab.</li>
    <li><a href="/tools/image-generator/">Image generator</a> - 512 px images from a prompt, with 16:9, 9:16, 1:1 and 4:5 crops.</li>
    <li><a href="/tools/screen-recorder/">Screen recorder</a> - record a tab, window or screen to a file.</li>
    <li><a href="/tools/text-to-speech/">Text to speech</a> - listen to any text in the browser voice.</li>
    <li><a href="/tools/pdf-compress/">PDF compress</a> - shrink a PDF without sending it anywhere.</li>
    <li><a href="/tools/notes/">Notes</a> - a scratchpad that stays in this browser.</li>
  </ul>
  <p><a href="/tools/">All tools</a></p>
</section>`;

const foot = `
<div class="nq-foot">
  <p style="margin:0">${count} browser games, built to run on a phone with no download, no login and no ads inside the games. Scores stay on your device.</p>
  <p style="margin:10px 0 0"><a href="/">Home</a> <a href="/latest/">Latest</a> <a href="/rankings/">Rankings</a> <a href="/news/">News</a> <a href="/play/">Play</a> <a href="/cricket/">Cricket</a> <a href="/demo/">Demo</a> <a href="/tools/">Tools</a> <a href="/sitemap/">Sitemap</a> <a href="/about/">About</a></p>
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
