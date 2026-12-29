## December 29 • Browsing update

- Explore ranks a separate photo stream. Near the end of the page, new results append automatically. After two unproductive samples the feed offers a manual retry. Refresh by pulling down on the phone. Sliding from the left edge returns to the previous screen. Mobile keeps up to six nested views per tab. Desktop Back and Forward restore recent feeds.
- Tap a tile, then Post. The post view supports internal links, date-limited source lookup, reblog trails and copying links for numeric Tumblr IDs. Sources require surviving public posts and IDs. Links to the current Tumblr site are optional exits. Displayed note totals and avatars may reflect present-day data.
- Appearance under a blog header contains two new layouts. Reblographix and Zen use adapted photo blocks and reconstructed styling. The restricted renderer in src/PeriodThemes.jsx accepts only embedded templates. It does not run archived JavaScript or load external theme styles. Early, classic and later dates apply different styling to the shared interface.
- Explore treats overlapping tag groups and distinct visual vectors separately. Device-local attention data records bounded per-tag scores for sustained views and repeated quick passes. Likes and bookmarks remain explicit signals. Authenticated background indexing prioritizes favorites. Temporary Tumblr metadata and vectors keep the existing 60-hour expiry and daily budget. No media files are stored in D1. Inspect indexing under Account → Advanced settings.
- The previous release is preserved on the [backup branch](https://github.com/AlexSmith1447/TMBLRTM/tree/backup-2026-12-29-b31eea4). It contains the application source and tracked assets only.

Photo templates adapted from [Reblographix](https://github.com/sanographix/tumblr/blob/a35ffd77bdcfc5346806c6585a1d489488d47936/reblographix/reblographix.html) and [Zen](https://github.com/sanographix/tumblr/tree/master/zen) by Showkaku Sano. See [license notice](THEME-LICENSE.md).

## December 2026 • Browsing the 2012 archive

The clock opens a single date slider spanning 2009–2015. Closing it applies the date. Preferences and blog lookup have separate controls. The old culture data remains in the repository.

Explore starts with photos on phones. Use the list icon in the search field to read full posts or open a blog. Tap a photo for the existing full-resolution viewer. A tag search remembers the underlying grid and its scroll position. Desktop Explore can switch between posts and photos. Blog theme choices are stored per browser. Column and Win98 are new interpretations of period blog styles. The desktop [wordmark](https://www.ps-service.cz/archiv/Starestroje/assets.tumblr.com/images/logo_2x24c0.png?58aa3aa2a34b119211793f1604a71356) comes from an archived Tumblr asset. This is an independent reconstruction.

Likes and bookmarks update in place. More appends a separately ranked batch. Reopening a tag or requesting a fresh sample shifts the timestamps within the historical window. A small in-memory pool keeps earlier candidates eligible. Reblogs with equivalent Tumblr image URLs are consolidated in discovery. This cannot detect every crop or separately uploaded copy.

The browser stores recent search terms, tag suggestions, sampling positions, opened topics and up to 1,800 hashed media or post identifiers under `tm-browse-v1`. Recently seen items receive a temporary ranking penalty that fades over time. This history stays on the device. The synced profile and guest library remain separate. Signed-in visual matches require the AI binding and a populated index. Indexing runs in the background under the existing budget and expiration policy. The first page works with public metadata alone.

## Account and image-aware discovery (November 17, 2026)

The site now has one website-only, cloud-synchronized **Wesley1337** owner profile (D1-backed follows, likes, saves, drafts and avatar). The chosen password is set via private Cloudflare secret **TM_ACCOUNT_PASSWORD** and the minimum accepted length is 8 characters. This is not Tumblr OAuth and no real Tumblr interactions are modified.

New personalized Explore uses **Cloudflare Workers AI @cf/google/embeddinggemma-2**, 256-dim image + caption vectors, cosine similarity and MMR diversification, with a Find Similar images action. The temporary D1 similarity cache expires within 60 hours. The previous public Tumblr tag/reblog graph remains the fallback until setup and as a means of discovering fresh historical candidates.

**Owner setup is required** for AI-assisted discovery: TM_DB (Cloudflare D1), TM_ACCOUNT_PASSWORD (encrypted secret), and AI (Workers AI binding). No separate Vectorize index or image API key is necessary for this first release. See [Visual discovery and account setup](docs/VISUAL_DISCOVERY.md).

## Wesley1337 private account and connected discovery (November 2026)

**Account:** A single private pseudo-account, **Wesley1337**, can synchronize followed Tumblr blogs, local likes, saved posts, drafts and an uploaded picture across the iPhone web app and desktop site. It uses a signed secure cookie plus a Cloudflare D1 database. It does not connect to a real Tumblr account.

**Required one-time configuration:** create a Cloudflare D1 database bound to **TM_DB** and add the encrypted Production secret **TM_ACCOUNT_PASSWORD**, then redeploy. The account creates its own minimal database tables when first used. See [Account setup](docs/SYNCED_ACCOUNT.md). Browsing remains available before setup; unsynced guest activity remains local.

**Explore:** recommendations now start with a graph extracted from real surviving Tumblr posts: co-occurring tags, reblog origins, followed blogs and liked/saved items. The old manually written fandom adjacency list is no longer the source for the primary Explore feed. People without a taste history receive rotating broad subjects. Related blogs can be followed through the normal UI. The existing images/photo viewer and 2012 design are preserved.

**Verification:** GitHub Actions runs the public iPhone checks, automated discovery/account tests, and the React build. A successful build does not itself configure D1 or prove cross-device sign-in in live Cloudflare.

---

## Personalized historical discovery (November 2026)

The **Explore** tab on the 2012 iPhone app and the **Explore** navigation on desktop now use the same `LiveArchive` and `discovery.js` ranking logic.

- **Explore** draws from distinct interests, related blogs, co-occurring topics, recent photo opens and rotating unfamiliar topics. Refresh requests a new sample.
- Opening a tag defaults to **Top of this era**: posts are sampled from multiple points over approximately the 12 months preceding the selected Time Machine date, deduplicated, then ranked by their **current** Tumblr note count plus topic relevance, existing likes/saves and diversity across blogs.
- **Most recent** switches to a genuinely chronological tag feed. Tumblr's `/tagged` API does not support offset pagination or an official Top sort; the importer uses `before` timestamps and `featured_timestamp` where provided. Short result batches do not automatically mean the archive has ended.
- **More** samples additional months. The selected cutoff is always respected. Some deleted, private or unindexed posts simply cannot be recovered.
- When signed into **Wesley1337**, likes, saved posts, followed blogs, drafts and avatar are synchronized through Cloudflare D1. **Guest mode** remains local, and old device data can be imported explicitly via the Account screen.
- **Top is not a literal replay of Tumblr's historical trending chart.** Current note counts don't reconstruct the note totals as they existed in 2012; the site ranks the posts that its historical API sampling can actually retrieve. No random posts, fake notes or fabricated historical interactions are introduced.

Live public API measurements in November 2026 showed that `#emo` at a 2012-12-31 cutoff returned just 12 posts from that **single day**, even though more pages were available. `#creepypasta` returned 20 posts from Dec 29–31. This is why sampling several calendar points matters.

### iPhone icon alignment

The `t` monogram in `public/icons/tumblr-touch-180.png` was shifted down about 13 pixels within the original 180×180 design so that the combined letter/dot is centered. Icon references use `?v=2` to help avoid an outdated cache. **Already installed the old Home Screen shortcut? Remove it and add it again in Safari to refresh the icon.** The website still runs at exactly the same Cloudflare Pages address.

Tests: `npm test` validates the ranking and API proxy; `scripts/test-iphone.mjs` uses a headless phone and desktop browser to verify iPhone navigation, multi-month sampling, Top vs Recent, the photo viewer and desktop compatibility.

## 2012 Tumblr iPhone mode (same Cloudflare site)

SceneIndex is a separate project. This website has an **iPhone-specific Tumblr 3.0 interface** based on the real June–November 2012 iOS app, not a resized desktop dashboard.

- The site automatically uses its period-style mobile UI for iPhones and other phone-sized screens, while wide desktop browsers keep the classic 2012 website.
- The iPhone interface has Dashboard, tag search, Account and the black, colorful post-type chooser; it shares the **same real Tumblr archive data**, historical date cutoff, followed blogs, locally liked posts and bookmarks.
- Photos open the existing full-resolution lightbox. Text in the Post chooser saves a **private local draft**; other types browse that type of archived post. There is **no Tumblr login or publication**.
- Tap the small clock in the upper-right corner to choose the historical cutoff.
- The iPhone has a custom `tumblr.` 180px Home Screen icon and `/manifest.webmanifest` with standalone launch settings.
- Supported iPhone and iPad Safari versions let you launch the site from the Home Screen **without a browser address bar**. Browser-based PWAs cannot replace the operating system's real status indicators or install Apple's original discontinued app.

### Install on iPhone

1. Open `https://tmblrtm.pages.dev/` in Safari.
2. Open Safari's **Share** menu (on recent Safari versions, first open the Page Menu).
3. Tap **Add to Home Screen**.
4. Enable **Open as Web App** if this option appears, then tap **Add**.

The icon will launch this same website in its standalone app-style window. If you already installed an older icon, remove that Home Screen shortcut and add it again to pick up the new name/icon.

**Offline note:** The shell is intended for online Tumblr archive browsing. It doesn't claim to download and preserve original media for offline access, and it cannot show deleted posts that Tumblr no longer exposes.

# Tumblr Time Machine

A nostalgic, independent historical Tumblr browser, styled after the 2011–2013 dashboard.

**Live deployment:** https://tmblrtm.pages.dev/

## Features

- Classic navy dashboard, period-style seven post-type toolbar, compact white feed, offset avatars and sidebar.
- Compact date slider in the clock menu.
- Real, public Tumblr posts from a selected historical cutoff using a server-side Pages Function.
- Tumblr blog importer, global tag search, post-type filters, text filtering of loaded results and paginated results.
- Links to original posts, locally saved/liked posts and local personal time-capsule notes.
- Honest demo mode when a Tumblr API key isn't configured.

## Enable real historical Tumblr posts (Cloudflare Pages)

1. At https://www.tumblr.com/oauth/apps, register an application. Set its website to `https://tmblrtm.pages.dev/` when asked. Public post retrieval does **not** require the user's OAuth login.
2. Copy the application's **OAuth Consumer Key** (the `api_key`). **Do not paste it into GitHub or public chat.**
3. In Cloudflare: **Workers & Pages → TMBLRTM → Settings → Variables and Secrets → Add**.
4. Set the name to `TUMBLR_API_KEY`, paste the **OAuth Consumer Key** as the value and choose **Encrypt / Secret**. Save it for **Production** (optionally Preview).
5. **Redeploy** the current Pages deployment or push a new commit so the Function starts with that binding.
6. Visit `https://tmblrtm.pages.dev/api/tumblr?mode=status` to check that `configured` is `true`. Refresh the website; the archive defaults to real public Tumblr posts.

Secrets are read only by `functions/api/tumblr.js` through `context.env`. Never put an API key into a React/Vite environment variable prefixed with `VITE_`, which would publish it to visitors.

## How archive retrieval works

- **By blog**: Uses `GET /v2/blog/{blog}.tumblr.com/posts` with an epoch `before` boundary and `offset` pagination.
- **By tag**: Uses `GET /v2/tagged` with `tag` and a `before` boundary.
- The server normalizes public post types, images, timestamps, notes, tags and original post links into a safe JSON response.
- React renders normalized text as text rather than directly injecting Tumblr's HTML, reducing untrusted-content risk.
- Tumblr's API is neither a complete historical snapshot nor a guarantee that deleted/hidden posts or original media survive. Only accessible results are shown.
- The date cutoff is applied both on the Tumblr request and again to displayed posts; type and text filters act on the **loaded results only**.
- Likes/bookmarks/notes are in localStorage, not synced across devices and not sent to Tumblr.
- Global tag retrieval can be incomplete or restricted by Tumblr; the website does not claim complete search coverage.

## Local development

```sh
npm install
npm run dev
npm test
npm run build
```

For local Pages Functions, use `wrangler pages dev dist` with a **local** secret binding after building; Vite's dev server alone does not run the Functions. Keep local `.dev.vars` untracked.

### Cloudflare settings

- Build command: `npm run build`
- Output directory: `dist`
- Production branch: `main`
- Functions directory: `functions/` at repository root (automatically detected by Pages)

## Non-affiliation

Not affiliated with or endorsed by Tumblr. Posts remain owned by their original authors. Historical culture markers include source references and distinguish exact dates from approximate waves.
