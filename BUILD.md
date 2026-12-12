# NaukriQ build bundle

Everything needed to build naukriq.me inside the repo, so the site rebuilds itself
on every push instead of relying on a hand-made zip.

## What is in here

```
gen_static.py          the generator (runs from this folder, writes naukriq/)
vercel.json            build + output + 301 redirects + noindex headers
site/data.json         every launch the pipeline collected (184 KB)
site/manual.json       entries posted from /admin, starts empty
naukriq-build/         the built app bundle the generator reads: main.js, main.css, assets/
admin/index.html       the admin dashboard at /admin
api/admin/*.js         login, logout, list, save, delete (Node, no dependencies)
```

Nothing in the generator uses an absolute path. It resolves everything relative
to its own folder, and can be overridden with `NQ_SRC`, `NQ_OUT`, `NQ_DATA`,
`NQ_MANUAL` if you ever need to.

The build writes `naukriq/`: 435 HTML pages, sitemap.xml (436 URLs), robots.txt,
ads.txt (with `google.com, pub-7254854401305630, DIRECT, f08c47fec0942fa0`),
feed.xml, the IndexNow key file, `vercel.json` with the 301 redirects, and copies
`admin/` and `api/` in. Verified from a clean copy of this folder: the build ran
with no local paths and produced all of the above.

## Commit these files to the repo

Commit the whole bundle at the repo root, so the repo looks like:

```
gen_static.py
vercel.json
package.json          (optional, engines node 20)
site/data.json
site/manual.json
naukriq-build/...
admin/index.html
api/admin/*.js
```

Do not commit the generated `naukriq/` folder if you use the Vercel build below:
it is build output. (If you keep the current setup where `naukriq/` is committed,
use the GitHub Action route instead, at the end of this file.)

## Vercel settings (chosen route)

- Framework preset: **Other**
- Root Directory: **repository root** (not `naukriq`)
- Build Command: `python3 gen_static.py` (already in vercel.json)
- Output Directory: `naukriq` (already in vercel.json)
- Install Command: none needed (already in vercel.json)

Vercel's build image includes Python 3, so no other setup is required. If the
project currently has Root Directory set to `naukriq`, change it to the repo root,
otherwise the root `vercel.json` is ignored.

Environment variables to add in Vercel (Project → Settings → Environment Variables):

| Name | Value |
| --- | --- |
| `ADMIN_PASSWORD_HASH` | output of the hash command below |
| `SESSION_SECRET` | 64 random hex characters |
| `GH_TOKEN` | fine-grained GitHub token, Contents read and write on this repo only |
| `GH_REPO` | `RaviYadav761/naukariq` |
| `GH_PATH` | `content/manual.json` |
| `GH_BRANCH` | `main` |

Make the password hash (run it on your own machine, never paste the password into a chat):

```bash
node -e "const c=require('crypto');const p=process.argv[1];const s=c.randomBytes(16);const h=c.scryptSync(p,s,32,{N:16384,r:8,p:1});console.log(['scrypt',16384,8,1,s.toString('base64'),h.toString('base64')].join('$'))" 'THE-PASSWORD'
```

Make the session secret:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

## How the daily refresh fits in

The data pipeline writes `site/data.json` and commits it. That push triggers the
same Vercel build, so the site regenerates with fresh data without any zip.
`site/manual.json` is only written by the admin dashboard, through the API.

## How the admin dashboard works after this

1. `naukriq.me/admin`, enter the password.
2. Fill the form, tap Publish. The API commits `site/manual.json` through the
   GitHub API with the server-side token, which triggers the build.
3. About a minute later the launch has its own page and is listed in the
   directory, its category, the month page, `/this-week/`, `/latest/` and the sitemap.
4. Edit and Delete are on the cards under the form.

Security: password stored only as a scrypt hash, session cookie is HttpOnly +
Secure + SameSite=Strict and HMAC signed for 12 hours, every write needs the
cookie and an `x-admin` header, rate limits are 6 login attempts per 10 minutes
and 30 writes per hour per IP, request bodies cap at 20 KB, and URLs and fields
are validated server side. `/admin` and `/api` are noindex, not in the sitemap,
and not linked from the site. The GitHub token never reaches the browser.

## Alternative: GitHub Action instead of the Vercel build

Use this only if you want to keep committing the generated `naukriq/` folder and
leave the Vercel project as a plain static site. Add
`.github/workflows/build.yml`:

```yaml
name: build site
on:
  push:
    paths:
      - 'site/data.json'
      - 'site/manual.json'
      - 'gen_static.py'
jobs:
  build:
    runs-on: ubuntu-latest
    permissions:
      contents: write
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-python@v5
        with:
          python-version: '3.12'
      - run: python3 gen_static.py
      - name: commit generated site
        run: |
          git config user.name "naukriq-build"
          git config user.email "build@users.noreply.github.com"
          git add naukriq
          git diff --staged --quiet || git commit -m "build: regenerate site"
          git push
```

The Action commits once per data change, so it will not spam the repo. Pick one
route, not both.
