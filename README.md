# Deck

Launch, share and discover new tech — AI models, AI tools, Claude skills, developer tools, mobile
apps, websites and hardware. Every launch joins a daily leaderboard the community votes, comments
and reviews.

Deck is **two repositories**:

| | |
| --- | --- |
| [`Deck-Frontend`](https://github.com/walixo/Deck-Frontend) | This one. React + Vite + TypeScript SPA with Tailwind CSS, React Router and TanStack Query — and the design system: `design/`, `scripts/`, `docs/`. |
| [`Deck-Backend`](https://github.com/walixo/Deck-Backend) | Express + TypeScript REST API on MongoDB (Mongoose). Deployment is documented there, in its `DEPLOY.md`. |

**Clone them side by side.** Nothing breaks if you don't — this repo builds and
runs on its own — but `npm run tokens` writes one generated file into the
backend, and it can only do that if the backend is a sibling directory. It says
so and carries on when it isn't.

```
your-projects/
  Deck-Frontend/   <- you are here
  Deck-Backend/
```

## Requirements

- Node.js 20+ (developed on 22)
- A running MongoDB instance (local `mongod` is fine) — for the API

## Getting started

Two terminals. API first, since the frontend proxies to it.

**1. API** — in the `Deck-Backend` checkout

```bash
npm install && cp .env.example .env && npm run seed && npm run dev
```

Serves `http://localhost:4200`. `npm run seed` wipes the database and loads 7 demo makers and 30
demo launches spread across the last twelve days, so the daily leaderboard has real history to page
through. It also stocks 8 merch products (one deliberately sold out) and makes `ada@deck.dev` staff,
so the catalogue can be managed straight away.

**2. Client** — here

```bash
npm install && npm run dev
```

Serves `http://localhost:3000`. Vite proxies `/api` to port 4200, so the browser stays on one
origin and never hits CORS in development.

### Signing in to the demo data

Every seeded account uses the password `deck1234`:

| Email | Username |
| --- | --- |
| `ada@deck.dev` | ada |
| `mateo@deck.dev` | mateo |
| `priya@deck.dev` | priya |
| `jonas@deck.dev` | jonas |
| `lin@deck.dev` | lin |
| `sofia@deck.dev` | sofia |
| `noah@deck.dev` | noah |

Registering a new account works the same way — no email confirmation step.

## Environment

The API's `.env`, in the `Deck-Backend` checkout (see its `.env.example`):

| Variable | Default | Notes |
| --- | --- | --- |
| `PORT` | `4200` | Change it here and in this repo's `vite.config.ts` proxy target |
| `NODE_ENV` | `development` | `production` hides error details and disables request logging |
| `MONGODB_URI` | `mongodb://127.0.0.1:27017/deck` | |
| `JWT_SECRET` | — | Replace before deploying anywhere real |
| `JWT_EXPIRES_IN` | `7d` | |
| `CLIENT_ORIGIN` | `http://localhost:3000` | Comma-separated allowlist for CORS |
| `UPLOAD_DIR` | `uploads` | Where uploads are written when Cloudinary is not configured, relative to the API's root |
| `BACHS_SECRET_KEY` | — | Server-only. Blank runs the shop without payments |
| `BACHS_WEBHOOK_SECRET` | — | Signing secret for the Bachs webhook endpoint |
| `PAYMENT_RETURN_URL` | `http://localhost:3000/orders/callback` | Where checkout returns the customer. Must be public in production |
| `PAYOUT_HOLD_DAYS` | `14` | Days a sale is held before it can be transferred to the seller |
| `CURRENCY` | `NGN` | Must be enabled on your Bachs account |
| `SHIPPING_FLAT_MINOR` | `250000` | ₦2,500, in minor units of `CURRENCY` |
| `FREE_SHIPPING_THRESHOLD_MINOR` | `5000000` | Free over ₦50,000 |

The frontend needs no environment variables; it always talks to `/api` on its own origin.

## Scripts

Both packages expose the same shape:

| Script | Backend | Frontend |
| --- | --- | --- |
| `npm run dev` | `tsx watch` on `src/server.ts` | Vite dev server |
| `npm run build` | `tsc` to `dist/` | `tsc --noEmit && vite build` |
| `npm start` | Runs `dist/server.js` | — (`npm run preview` serves the build) |
| `npm run seed` | Resets and reloads demo data | — |
| `npm run typecheck` | ✓ | ✓ |
| `npm run lint` | ESLint | ESLint |
| `npm run format` | Prettier | Prettier |

## Architecture

### Data model

| Collection | Purpose |
| --- | --- |
| `users` | Account, profile and bcrypt password hash (`select: false`) |
| `items` | A launch. Owns denormalised `voteCount`, `commentCount`, `reviewCount` and `ratingAvg` |
| `votes` | One document per (item, user), with a unique compound index enforcing one vote each |
| `comments` | Comments and reviews. A `rating` of 1–5 makes a comment a review; `parent` makes it a reply |
| `merchproducts` | A shop product. Integer `priceMinor`, plus per-size/colour `variants` carrying their own `sku` and `stock` |
| `orders` | A placed order. Lines snapshot the name and price at purchase, so later catalogue edits never rewrite history |

Two deliberate choices worth knowing about:

- **`launchDateKey`** — every item stores its launch day as a `YYYY-MM-DD` UTC string alongside the
  timestamp. Daily leaderboards are then a plain indexed lookup rather than a date-range
  aggregation, and days can never straddle a boundary differently for different viewers.
- **Denormalised counters** — vote and rating totals live on the item so listings need one query.
  Comment counters are recomputed from the `comments` collection on every write, so they cannot
  drift; vote counts are adjusted transactionally alongside the vote document.

### Ranking

- **Daily leaderboard** — items with today's `launchDateKey`, ordered by votes, then comments, then
  earliest launch.
- **Trending** — recency-weighted: `(votes + 2 × comments + 1) / (ageHours + 4) ^ 1.2`, computed in
  an aggregation so a fresh launch can outrank an older favourite.
- **Top / discussed / newest** — straightforward indexed sorts.

### Frontend

- **Server state** lives entirely in TanStack Query; there is no client-side store mirroring it.
- **URL as state** — Discover reads every filter, sort and page from the query string, so any view
  is linkable and the back button behaves.
- **Optimistic voting** — the same item appears in many caches at once (listings, spotlight,
  leaderboard, profile, related). `useToggleVote` walks the active caches and patches every copy, so
  the count moves instantly and consistently, then reconciles with the server's response.
- **Images are optional everywhere** — a launch can carry a logo, a cover and up to six gallery
  shots, uploaded from the submit form or added later from the product page by its owner
  (`components/ui/ImageUpload.tsx`, `components/items/ManageImages.tsx`). Anything without artwork
  falls back to a deterministic flat-colour monogram keyed to its slug or username (`colourFor` in
  `lib/utils.ts`), so nothing looks broken offline.

### The launch wall

The full-bleed band under the hero (`components/home/LaunchWall.tsx`) is two rows of launch
previews drifting in opposite directions, clipped at both edges so it reads as a slice of something
larger. Worth knowing if you touch it:

- **Seamless loop** — each row holds two identical copies of its cards. Every copy carries a
  trailing gutter equal to the internal gap, so translating exactly `-50%` lands copy two where copy
  one began. Without that trailing gutter the loop lands mid-gap and visibly jumps.
- **The duplicate copy is scenery** — it is `aria-hidden` and `inert`, so all 48 rendered cards are
  announced and tab-reachable exactly 24 times.
- **Pauses on hover *and* focus-within**, so a keyboard user's target stops moving when they reach
  it. Under `prefers-reduced-motion` the rows simply render static.
- **Cards prefer real artwork** — a launch with a `coverUrl` shows the image; everything else gets a
  flat colour panel carrying its own tagline in display type, keyed to its slug. Seeded data has no
  cover art, which is what the fallback is designed for.

## The shop

Deck sells its own merch. The catalogue, cart and checkout run on the same stack — no separate
storefront, no extra services.

### Money

Every price is an **integer in minor units** (kobo for NGN, cents for USD) from the database to the
API to the browser. Floats cannot represent 0.1 exactly, so a cart of three 19,999 tees would drift.
`formatMoney` in `lib/utils.ts` is the single boundary where a price becomes a decimal, and its
output never feeds back into arithmetic. Bachs takes decimal strings, so `services/bachs.ts` converts
at that one boundary, both ways, and rejects anything that does not parse exactly.

### What the client is trusted with

Nothing that touches money. The checkout payload carries **SKUs and quantities only** — no prices.
The server looks up every line, prices it, checks stock, computes shipping and totals, and charges
that. A tampered cart can change *what* is ordered but never what it costs.

Other guards worth knowing about:

- **Stock is reserved with a conditional update per line** (`updateOne` filtered on
  `stock: { $gte: quantity }`), so two people buying the last tee at once cannot both win. If any
  line loses the race, the lines already taken are handed back.
- **Duplicate SKUs are merged and then re-checked** against the per-line cap. Zod enforces the limit
  per line, which on its own is bypassable by sending the same SKU twice.
- **Failed checkouts unwind completely** — released stock *and* the order row. Leaving the row would
  put an unpayable `awaiting_payment` order in the customer's history with no way to return to it.
- **Catalogue writes are admin-only**; the seed makes `ada@deck.dev` staff.
- Retiring a product **soft-deletes** it (`active: false`) so existing orders keep their references.

### Payments — Bachs

| Variable | Purpose |
| --- | --- |
| `BACHS_SECRET_KEY` | Server-only. Never sent to the browser. `sk_sandbox_…` or `sk_live_…`. |
| `BACHS_WEBHOOK_SECRET` | Verifies webhook signatures. |
| `PAYMENT_RETURN_URL` | Where checkout returns the customer — the frontend's `/orders/callback`. |
| `PAYOUT_HOLD_DAYS` | Days each sale is held before it is transferable. Default 14. |
| `CURRENCY` | Must be a currency your Bachs account is enabled for. |
| `SHIPPING_FLAT_MINOR` / `FREE_SHIPPING_THRESHOLD_MINOR` | Shipping rule, in minor units of `CURRENCY`. |

The flow: placing an order reserves stock, creates the order `awaiting_payment`, and opens a
Bachs checkout session carrying the order reference. The browser is handed only the hosted
checkout URL to redirect to. Contributions and ad campaigns use the same flow and the same return
page, which asks the server what kind of payment the reference is and routes accordingly.

**An order is never marked paid because the browser came back.** The customer controls that
redirect. Payment is confirmed only by asking Bachs directly (`POST /api/orders/:reference/verify`)
or by a webhook, and both paths re-verify against the provider and check that the amount and
currency match the order before settling it.

The webhook (`POST /api/payments/bachs/webhook`) validates an HMAC SHA-256 of
`"{timestamp}.{raw body}"` from the `X-Bachs-Signature-V2` header, and refuses anything more than five
minutes old. It is mounted ahead of `express.json()` in `app.ts` — once that has parsed and discarded the
buffer the signature can never be recomputed, so moving that line breaks webhook verification.
Handling is idempotent: each event id is recorded once, and the return page and the webhook routinely
both arrive for the same payment.

**Getting paid.** Sellers and launchers connect a Bachs sub-account from `/sell` (hosted onboarding;
bank and identity details never touch Deck). Earnings are derived from paid orders and contributions,
held for `PAYOUT_HOLD_DAYS`, then sent by an hourly in-process transfer run. Each transfer is written as
a pending payout row *before* Bachs is called, and that row's id is the idempotency key — so a crash
mid-run can never send the same money twice.

With no `BACHS_SECRET_KEY` set the shop still works end to end — orders are created
`awaiting_payment` with no redirect — so the demo runs without keys.

## API

All responses are wrapped: `{ "success": true, "data": … }`, with pagination or leaderboard context
in an optional `meta`. Errors return `{ "success": false, "error": { "message", "details? } }`,
where `details` is a list of `{ field, message }` for validation failures.

Authenticated routes expect `Authorization: Bearer <token>`.

### Auth

| Method | Route | Auth | Purpose |
| --- | --- | --- | --- |
| POST | `/api/auth/register` | — | Create an account, returns a token |
| POST | `/api/auth/login` | — | Sign in, returns a token |
| GET | `/api/auth/me` | ✓ | Current user |
| PATCH | `/api/auth/me` | ✓ | Update name, bio, headline, avatar, website |

### Items

| Method | Route | Auth | Purpose |
| --- | --- | --- | --- |
| GET | `/api/items` | optional | List with `category`, `pricing`, `tag`, `search`, `sort`, `page`, `limit` |
| GET | `/api/items/spotlight` | optional | Featured launches for the slider |
| GET | `/api/items/:slug` | optional | One launch, plus three related items |
| POST | `/api/items` | ✓ | Create a launch (slug generated, deduplicated) |
| PATCH | `/api/items/:id` | ✓ owner | Update |
| DELETE | `/api/items/:id` | ✓ owner | Delete, along with its votes and comments |
| POST | `/api/items/:id/vote` | ✓ | Toggle your upvote |

Passing a token to the optional routes is what populates `hasVoted` on each item.

### Image uploads

| Method | Route | Auth | Purpose |
| --- | --- | --- | --- |
| POST | `/api/uploads` | ✓ | Multipart `images` field, up to 6 files. Returns `[{ url }]` |
| GET | `/uploads/<file>` | — | Serves a stored image |

Set the images on an item by passing the returned paths as `logoUrl`, `coverUrl` and `gallery`
when creating or updating it.

**How uploads are validated.** Files arrive in memory so every one can be checked before it
reaches disk, and each is matched against a magic-byte signature — the filename and the
client-declared mimetype are never trusted on their own. A `.png` that is really HTML is rejected,
which matters because these files are then served back from our own origin. SVG is not accepted: it
can carry script and has no binary signature to verify. Filenames are generated server-side as
UUIDs, so path traversal and collisions are both ruled out. Limits are 5MB per file and 6 files per
request; if any file in a batch fails, the ones already written are removed rather than left
orphaned.

Stored images are served with `X-Content-Type-Options: nosniff` and a restrictive
`Content-Security-Policy`, so a browser cannot second-guess the type we set. The item validator
accepts either an absolute URL or a strict `/uploads/<uuid>.<ext>` path — a looser "starts with /"
check would let a client store an arbitrary path.

In development Vite proxies `/uploads` to the API alongside `/api`, so images resolve as
same-origin paths in the browser.

### Comments and reviews

| Method | Route | Auth | Purpose |
| --- | --- | --- | --- |
| GET | `/api/items/:slug/comments` | — | Comments and reviews, newest first |
| POST | `/api/items/:slug/comments` | ✓ | Post a comment; add `rating` (1–5) to make it a review, or `parent` to reply |
| DELETE | `/api/comments/:commentId` | ✓ author | Delete a comment and its replies |

Replies never carry a rating — a rating applies to the product, not to another comment.

### Leaderboard, users and metadata

| Method | Route | Purpose |
| --- | --- | --- |
| GET | `/api/leaderboard?date=YYYY-MM-DD` | Ranked launches for one UTC day, with prev/next day in `meta` |
| GET | `/api/leaderboard/period?period=week\|month\|year\|all` | Top launches over a rolling window |
| GET | `/api/leaderboard/dates` | Last 14 days that have launches, for the date switcher |
| GET | `/api/users/top` | Makers ranked by votes received |
| GET | `/api/users/:username` | Profile, their launches, and their stats |
| GET | `/api/categories` | Categories with live counts |
| GET | `/api/tags` | Most-used tags |
| GET | `/api/stats` | Totals for the landing page |

### Shop

| Method | Route | Auth | Purpose |
| --- | --- | --- | --- |
| GET | `/api/merch` | — | Catalogue with `category`, `sort`, `search`, `page`, `limit` |
| GET | `/api/merch/categories` | — | Categories with live counts |
| GET | `/api/merch/:slug` | — | One product, plus three related |
| POST | `/api/merch` | ✓ admin | Create a product |
| PATCH | `/api/merch/:id` | ✓ admin | Update |
| DELETE | `/api/merch/:id` | ✓ admin | Retire (soft delete) |
| GET | `/api/orders/shipping-quote` | — | Shipping for a subtotal, so the cart never guesses |
| POST | `/api/orders` | ✓ | Place an order — SKUs and quantities only, server prices it |
| GET | `/api/orders` | ✓ | Your orders |
| GET | `/api/orders/:reference` | ✓ owner | One order |
| POST | `/api/orders/:reference/verify` | ✓ owner | Confirm any payment with Bachs; answers with its `kind` |
| POST | `/api/payments/bachs/webhook` | signature | Bachs webhook (raw body) |
| GET | `/api/sellers/payout-account` | ✓ | Sub-account status: `none`, `pending`, `active` |
| POST | `/api/sellers/payout-account/onboarding` | ✓ | Hosted onboarding link |
| POST | `/api/sellers/payout-account/refresh` | ✓ | Re-read status after onboarding |
| GET | `/api/payouts/owed` | staff | Everyone owed, cleared vs held, account status |
| POST | `/api/payouts/run` | staff | Run the transfer job now |
| POST | `/api/games/:slug/session` | ✓ | Deck Games: a 15-minute session token for the SDK |
| POST | `/api/games/:slug/purchases` | ✓ | Deck Games: start an in-game purchase (test mode settles instantly) |
| GET | `/api/games/purchases/:reference` | ✓ | Deck Games: one purchase, for the buyer, its developer or staff |
| GET/PATCH | `/api/games/:slug/developer` | ✓ owner | Developer view and settings (orientation, test build, webhook) |
| POST | `/api/games/:slug/keys` | ✓ owner | Mint a `dk_test_`/`dk_live_` key, shown once |
| POST | `/api/games/:slug/products` | ✓ owner | Add an in-game product |
| — | `/api/games/v1/*` | API key | Server API for developers: verify sessions, read and deliver purchases |
| GET/PATCH | `/api/gameid/me` | ✓ | Your GameID: handle (changeable monthly) and permanent code |
| GET/POST | `/api/gameid/authorize` | — / ✓ | The consent step: describe the request, then allow or deny |
| GET/DELETE | `/api/gameid/connections` | ✓ | Apps you have signed in to; disconnecting revokes their tokens |
| CRUD | `/api/gameid/apps` | ✓ owner | Register OAuth apps; confidential secrets shown once |
| POST | `/api/gameid/oauth/token` | client | OAuth 2.0 token endpoint (authorization_code + PKCE, refresh_token) |
| GET | `/api/gameid/oauth/userinfo` | Bearer | OIDC userinfo |
| GET | `/.well-known/openid-configuration` | — | OIDC discovery (rewritten to the API) |
| GET | `/api/tv/now` | — | Deck TV: what is on air, how far in, and when to ask again |
| GET | `/api/tv/guide?from&to` | — | Deck TV: airings in a window (up to eight days) |
| CRUD | `/api/tv/admin/*` | staff | Deck TV: shows, episodes (Stream upload, import or link), weekly grid, one-off airings |
| POST | `/api/tv/stream/webhook` | signature | Cloudflare Stream webhook (raw body) |
| GET | `/api/health` | Liveness check |

## Design system

**Glass.** Deck uses the same visual style as Match everywhere: full-round pills, a translucent
veil over blur instead of an opaque fill, hairline edges, a catch-light along the top of a panel,
and a coloured glow where a shadow would go. Things float rather than slam. The rules a palette
must meet before anyone edits a component are in [`design/CONTRACT.md`](design/CONTRACT.md).
Read that first.

- **One source of colour.** [`design/tokens.json`](design/tokens.json) is the only file that holds
  a hex. `npm run tokens` regenerates everything that reads it: Tailwind's theme
  (`src/styles/tokens.generated.css`), the share card, the embeddable badge (written into the
  backend as `palette.generated.ts`) and the handbook's print styles. `npm run check:contrast`
  checks every pair against both canvases and fails the run on a miss.
- **Named by role, never by hue.** `pop` is the bright accent, `deep` the dark block, `on-pop` and
  `on-deep` their text, `accent` the themed mark for links and focus. The active palette is
  **Morph Indigo**: `pop` `#4F5FF0`, `deep` `#11142E`, taken from the blue end of the MorphShape
  sweep. Other palettes stay in the file, and `/styleguide` can swap between them live.
- **Neutral content, coloured chrome.** Anything a product's logo sits on or beside (launch cards,
  merch cards, monograms, wall panels) is greyscale. Accents go only on buttons, active states,
  the vote control, focus rings and eyebrows, and one accent per screen marks the action to press.
  Selected filters and tabs are ink pills, not accent pills.
- **Status has three colours.** `success` `#2F9E44`, `danger` `#C92A2A` and `warning` `#FCC419`
  only ever mean a state, always come with a word, and are never used as decoration. Errors are a
  soft red edge plus a line of red text, not an inverted block.
- **Themed surfaces.** `--canvas`, `--surface`, `--surface-2`, `--edge`, `--line`, `--body-ink`
  and `--muted-ink` are redefined under `.dark` and exposed to Tailwind as `--color-*`, so a
  component writes `border-line` once and it flips on its own. Light is near-black ink on white;
  dark is `#0A0A0A` with warm off-white ink.
- **Buttons live in three utilities** in `src/index.css`: `glass-primary` (the accent pill with a
  `--pop` glow, for the one action to press), `glass-secondary` (the quiet translucent pill) and
  `glass-ink` (the strong neutral). Every veil, edge and sheen is `color-mix`ed from `--body-ink`
  or `--canvas` rather than hardcoded white, so the same rule reads on paper and on ink. Changing
  the site's look is a change to these three rules, not to every button.
- **Type** is Geist for headings (tight tracking, mixed case) and body copy, and Geist Mono for
  labels, buttons, chips, counts and metadata: anything that reads as a machine value.
  Headings resolve through `--font-display`, so `/styleguide` can preview another face by setting
  one attribute on `<html>`.
- **Shadows** are soft: a hairline of contact and a long, faint falloff. The token names
  (`shadow-hard-sm/hard/lg/xl`) are kept from the old brutalist style, so every component asking
  for "a shadow" changed together. The primary action gets a coloured glow instead.
- **Motion floats.** A button rises 2px under the pointer while its glow spreads, then settles and
  shrinks slightly on press. `--ease-snap` and `--ease-kick` are the same glide curve now.
  Headlines rise word by word out of their own clipped box. Everything holds still under
  `prefers-reduced-motion`.
- **Retired:** the halftone, grid-line and stripe textures. `bg-halftone`, `bg-gridlines` and
  `bg-stripes` still exist but render nothing, so old call sites go quiet without being hunted
  down.
- **Illustrations** are CSS 3D rather than flat vector: `GlassPanes.tsx` is three frosted panes
  at different depths that lean toward the pointer. `CategoryIcon.tsx` holds one line icon per
  category.
- **Match** is the one product with its own palette: dark only, with a pink-to-violet "love"
  gradient for its primary action (`src/match/styles.ts`). The rest of Deck borrowed its shape
  language from Match, not its colours.

Dark mode is class-based (`.dark` on `<html>`), set before first paint by an inline script in
`index.html` so there is no light flash. It follows the OS until the visitor picks a side, then
their choice sticks in `localStorage`. Every component is written for both themes.

## Accessibility

Skip link, labelled landmarks, and a single consistent keyboard-only focus ring. The spotlight
carousel is a labelled region with arrow-key navigation and tab-style dots, and it pauses on hover,
focus and tab-blur. The star rating input uses radio semantics; toggles use `aria-pressed` or
`switch`. Decorative gradients and glyphs are all `aria-hidden`.

## Notes

- `npm audit` is clean in `Deck-Backend`. Here it reports one advisory against React Router's
  RSC mode, which this SPA does not use — the suggested downgrade would reintroduce an open-redirect
  in `<Link>`/`useNavigate` that *does* apply here, so staying on the current version is the safer
  choice.
- All seeded product names are fictional. The vote counts, ratings and comments are generated, so
  nothing in the demo data should be read as information about a real product.
