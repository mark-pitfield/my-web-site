# Plan: personal website on Cloudflare, versioned in GitHub

Built on the personal brand system (Swiss editorial minimal: Paper ground, Ink text, one
Signal Red accent, Inter / Inter Tight). The step-by-step build is in
[training-guide.md](training-guide.md).

## 1. Architecture

| Layer | Choice | Why |
|---|---|---|
| Source | GitHub repo `my-web-site` (public), `main` protected | History, PR review, CI gates. Branch protection is free on public repos. |
| Build | **Eleventy (11ty)**, which outputs plain HTML | Shared templates without a framework; no client JS by default |
| Styling | Hand-written modern CSS, no framework | Full control over semantics and accessibility |
| Hosting | **Cloudflare Workers (static assets)** connected to GitHub | Builds on every push, a preview URL per branch, room to add an edge function later. Cloudflare Pages also works and is slightly simpler, but Cloudflare is putting new work into Workers. |
| DNS/TLS | Cloudflare DNS, automatic HTTPS | Already in the same place |
| Analytics | Cloudflare Web Analytics | No cookies, so no consent banner |

**Repo layout:**

```
src/
  _includes/layouts/base.njk   # <html lang>, skip link, header/nav/main/footer
  _data/site.json              # name, nav, social links
  css/  main.css  reset.css  tokens.css  base.css  layout.css  components.css  utilities.css
  index.md  about.md  projects.md  accessibility.md  writing/  404.md
  _headers                     # security headers
tests/a11y.spec.js
.github/workflows/ci.yml
eleventy.config.js
wrangler.jsonc
```

Fonts (Inter, Inter Tight, JetBrains Mono) are installed from npm via Fontsource and
copied to `/fonts/` at build time.

## 2. Semantic HTML standards

- One `<h1>` per page and no skipped heading levels. `lang="en"` on `<html>`.
- Landmarks: `<header>`, `<nav aria-label="Primary">`, `<main id="main">`, `<footer>`.
  The first focusable element is a skip link to `#main`.
- Posts use `<article>` with `<time datetime>`. Figures use `<figure>`/`<figcaption>`.
  Code uses `<pre><code>`.
- Navigation is a `<ul>` of links, with `aria-current="page"` on the current one.
- Native elements before ARIA (`<button>`, `<details>`, `<dialog>`). ARIA only fills gaps.
- Every image gets meaningful `alt` text, or `alt=""` if decorative. Set `width`/`height`
  to prevent layout shift.
- Meta description, Open Graph tags, canonical URL, Atom feed, `sitemap.xml`, `robots.txt`.

## 3. Modern CSS approach

- **Cascade layers:** `@layer reset, tokens, base, layout, components, utilities;`
- **Tokens as custom properties:** brand colours (raw and semantic), the 8px spacing
  scale, and the 1.25 type scale, all in `tokens.css`.
- **Fluid type and spacing** with `clamp()`, in `rem` so text zoom works.
- **Layout:** CSS Grid (with `subgrid` where useful) for the 12/8/4-column brand grid;
  **container queries** for components.
- **Logical properties** (`margin-inline`, `padding-block`, `inline-size`).
- **Native nesting**, `:has()`, `:focus-visible`, media query range syntax.
- **Typography:** `text-wrap: balance` on headings, `pretty` on body text,
  `max-inline-size: 70ch`, `font-variant-numeric: tabular-nums` in tables.
- **Dark mode:** `color-scheme: light dark` plus `light-dark()`. On dark grounds,
  accent text switches to `#F2705C`.
- **Cross-document view transitions** (`@view-transition { navigation: auto; }`), only
  under `prefers-reduced-motion: no-preference`.
- **Fonts:** self-hosted, Latin-subset variable woff2, `font-display: swap`, body face
  preloaded. No third-party font requests.
- Lint with stylelint (`stylelint-config-standard`); check support against Baseline.

## 4. WCAG 2.2 AA

**New in 2.2 and relevant here:**

- **2.4.11 Focus Not Obscured:** a sticky header must never cover the focused element.
  Use `scroll-padding-block-start`, or don't make the header sticky.
- **2.5.8 Target Size:** interactive targets at least 24×24px.
- **3.2.6 Consistent Help:** contact links in the same place on every page (the footer).
- **2.5.7 Dragging, 3.3.7 Redundant Entry, 3.3.8 Accessible Authentication:** only apply
  with forms or sliders. Contact stays a `mailto:` link at first.

**Brand palette checks:**

- Body text Ink 900 on Paper is 16.9:1. Signal Red links on Paper are 4.64:1 — passes
  AA, just.
- Links keep an underline, so they aren't distinguished by colour alone (1.4.1).
- **Ink 300 can't be used for form-field borders.** At 2.15:1 it fails non-text contrast
  (1.4.11, needs 3:1). Use Ink 500 for anything interactive.
- Focus ring: `outline: 2px solid` Signal Red, `2px` offset, never removed.

**Also covered:** reflow at 320px / 400% zoom (1.4.10), text spacing (1.4.12),
`prefers-reduced-motion`, no hover-only content, descriptive link text, an
accessibility statement page.

## 5. GitHub workflow

1. Protect `main` with a ruleset: PR required, status checks required, no force pushes.
2. Feature branches only. Each PR gets a Cloudflare preview URL.
3. **CI (GitHub Actions) on every PR:**
   - `html-validate` on the built HTML
   - `stylelint`
   - **axe-core via Playwright** on every built page, light and dark, desktop and mobile
   - a keyboard test for the skip link
   - **Lighthouse CI** budgets: accessibility = 100, performance ≥ 95
   - internal link check (`lychee`)
4. Dependabot for npm and Actions updates.
5. Merging to `main` deploys to production automatically.

## 6. Cloudflare setup

1. Start on the free address `my-web-site.<account-subdomain>.workers.dev`. The account
   subdomain is chosen once, so pick it carefully.
2. Create the Worker by importing the GitHub repo (Workers Builds), with access limited to
   that one repo. Build command `npm run build`, assets directory `_site`.
3. `_headers` with a strict CSP (`default-src 'self'` plus Cloudflare's analytics
   domains), HSTS, `Referrer-Policy`, `Permissions-Policy`, `X-Content-Type-Options`, and
   long cache headers for fonts.
4. Web Analytics on.
5. Custom 404 page via `not_found_handling: "404-page"`.
6. Later: register a custom domain through Cloudflare Registrar (at cost, roughly
   US$10–11 a year for a `.com`), attach it to the Worker, redirect `www` to the bare
   domain.

## 7. Phases

| Phase | Deliverable | Done when |
|---|---|---|
| 1. Foundation | Repo, Eleventy, base layout, tokens, CI | Blank styled page passes CI and deploys to a preview URL |
| 2. Design system | Type scale, grid, links, focus states, dark mode, components | One reference page shows every element and passes axe |
| 3. Content | Home, About, Projects, Writing, 404, accessibility statement | Real copy in place, feed and sitemap generated |
| 4. Launch | Headers, analytics, OG images, (optional) custom domain | Production live, Lighthouse accessibility 100 |
| 5. Manual audit | Keyboard-only, VoiceOver (macOS/iOS), 400% zoom, forced colours | Issues fixed or logged as GitHub Issues |

Automated tools catch roughly a third of accessibility problems, so phase 5 can't be
skipped.

## Open decisions

- **Domain:** stay on `workers.dev` for now, or register one?
- **Sections:** Home, About, Projects, Writing — or add a CV or talks?
- **Contact:** is `mailto:` enough? A form would need a Worker plus Turnstile and brings
  in the form-related 2.2 criteria.
