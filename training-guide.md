# Building a personal site: a training guide

A step-by-step build of a personal website using semantic HTML, modern CSS, and
WCAG 2.2 AA, versioned on GitHub and hosted on Cloudflare. Every step says what to do,
why it's done that way, and how to check it worked.

## How to use this guide

Each step has three parts:

- **Do** — the commands or code.
- **Why** — the reasoning. This is the part worth learning; the commands change over time,
  the reasons mostly don't.
- **Check** — how to confirm it worked before moving on.

Work through the parts in order. Each one leaves you with something that works. At the
end of each part, commit, then write two lines in the [learning log](#learning-log): what
you did, and what surprised you or broke.

Commands are for macOS with zsh. Code blocks marked `bash` are run in a terminal from the
project folder unless stated otherwise.

**A note on accuracy.** Tool versions and dashboard labels drift. Where a screen or flag
doesn't match what's written here, the official docs (linked at the end) win. Record the
difference in your log — noticing drift is part of the skill.

## Contents

0. [Concepts first](#part-0--concepts-first)
1. [Tools on your machine](#part-1--tools-on-your-machine)
2. [Project skeleton](#part-2--project-skeleton)
3. [Version control and GitHub](#part-3--version-control-and-github)
4. [The semantic HTML layout](#part-4--the-semantic-html-layout)
5. [Modern CSS and design tokens](#part-5--modern-css-and-design-tokens)
6. [Content: pages, writing, feed, sitemap](#part-6--content-pages-writing-feed-sitemap)
7. [Automated quality checks](#part-7--automated-quality-checks)
8. [Deploying on Cloudflare](#part-8--deploying-on-cloudflare)
9. [Security headers and analytics](#part-9--security-headers-and-analytics)
10. [Manual accessibility audit](#part-10--manual-accessibility-audit)
11. [Adding a custom domain](#part-11--adding-a-custom-domain)
12. [The everyday workflow](#part-12--the-everyday-workflow)

After Part 12: the [build record](#build-record) of what was actually done, the
[learning log](#learning-log), a glossary, and further reading.

---

## Part 0 — Concepts first

Five ideas that explain every decision below.

**Static site.** The site is a folder of finished HTML, CSS, and font files. No server
builds pages per request, so there's nothing to patch, nothing to crash, and pages load
fast. The trade-off: anything dynamic (a contact form, comments) needs a separate piece
added later.

**Build step.** Writing every page as a full HTML file means copying the header and footer
into each one. A static site generator — here, Eleventy — takes templates plus Markdown
content and writes out the finished HTML. Unlike React-based tools, it ships **zero
JavaScript** to the browser unless you add some.

**Edge hosting.** Cloudflare copies your files to data centres around the world and serves
each visitor from the nearest one. You push to GitHub; Cloudflare notices, runs the build,
and publishes.

**Continuous integration (CI).** Every proposed change runs through automated checks —
valid HTML, linted CSS, accessibility tests — before it can reach the live site. Mistakes
get caught by a robot instead of a visitor.

**Semantics before styling.** HTML describes *what* things are (a heading, a navigation
region, an article). CSS describes how they look. Screen readers, search engines, and
reader modes all rely on the first. Get the structure right and much of accessibility comes
free.

---

## Part 1 — Tools on your machine

### 1.1 Install Homebrew, Git, the GitHub CLI, and a Node version manager

**Do**

If Homebrew isn't installed, follow the one-line installer at <https://brew.sh>. Then:

```bash
brew install git gh fnm
```

Add fnm to your shell so it switches Node versions automatically per project:

```bash
echo 'eval "$(fnm env --use-on-cd --shell zsh)"' >> ~/.zshrc
```

Open a new terminal tab, then install the current long-term-support Node release:

```bash
fnm install --lts
```

**Why**

- **Git** records every change so you can see history and undo mistakes.
- **gh** lets you create repos and pull requests from the terminal.
- **fnm** (Fast Node Manager) installs Node per project. Installing Node globally through
  Homebrew works until two projects need different versions; a version manager avoids that.
- **LTS** (long-term support) releases get security fixes for about three years. Odd-numbered
  "current" releases don't.

**Check**

```bash
git --version
```

```bash
node --version
```

Both print a version number.

### 1.2 Sign in to GitHub from the terminal

**Do**

```bash
gh auth login
```

Choose GitHub.com, HTTPS, and log in with a web browser.

```bash
git config --global user.name "Mark Pitfield"
```

```bash
git config --global init.defaultBranch main
```

Set your commit email too. GitHub offers a private `noreply` address under
**Settings → Emails** — use that if you don't want your real address in public history.

```bash
git config --global user.email "YOUR-ID+username@users.noreply.github.com"
```

**Why**

Every commit is stamped with a name and email, and in a public repo anyone can read them.
The `noreply` address keeps your inbox out of it. `init.defaultBranch main` matches GitHub's
default so local and remote agree.

**Check**

```bash
gh auth status
```

It says you're logged in.

---

## Part 2 — Project skeleton

### 2.1 Create the project and pin the Node version

**Do**

The project lives in `~/src/my-web-site`, which already holds this guide and `plan.md`
and is already a Git repository (`git init` has been run).

```bash
cd ~/src/my-web-site
```

```bash
node --version | sed 's/^v//' | cut -d. -f1 > .nvmrc
```

```bash
npm init -y
```

Then set the module type, mark the package private, and remove the placeholder fields
`npm init` adds:

```bash
npm pkg set type=module private=true --json
```

```bash
npm pkg delete main license keywords description scripts.test
```

**Why**

`.nvmrc` records the Node major version this project uses. fnm reads it when you `cd` in,
and GitHub Actions will read it later, so your laptop and CI run the same version.
`"type": "module"` tells Node to use modern `import`/`export` syntax everywhere.
`"private": true` stops npm from ever publishing the site as a package by accident.

**Check** — `cat .nvmrc` prints a single number. In this build it was `26`.

### 2.2 Install Eleventy and write its config

**Do**

```bash
npm install --save-dev @11ty/eleventy
```

Create `eleventy.config.js`:

```js
export default function (eleventyConfig) {
  // Copy these files to the output untouched
  eleventyConfig.addPassthroughCopy("src/css");
  eleventyConfig.addPassthroughCopy({ "src/_headers": "_headers" });

  // Every page uses the base layout unless it says otherwise
  eleventyConfig.addGlobalData("layout", "layouts/base.njk");

  // Date helpers for <time> elements
  eleventyConfig.addFilter("isoDate", (d) => d.toISOString().slice(0, 10));
  eleventyConfig.addFilter("readableDate", (d) =>
    d.toLocaleDateString("en-CA", {
      year: "numeric",
      month: "long",
      day: "numeric",
      timeZone: "UTC",
    })
  );

  return {
    dir: { input: "src", output: "_site" },
  };
}
```

Add scripts to `package.json`:

```json
"scripts": {
  "start": "eleventy --serve",
  "build": "eleventy"
}
```

**Why**

- Keeping source in `src/` and output in `_site/` means you never confuse what you wrote with
  what was generated.
- *Passthrough copy* exists because CSS doesn't need processing; Eleventy just copies it.
- `timeZone: "UTC"` on dates stops a post dated 1 March displaying as 28 February for
  visitors west of Greenwich — a classic bug.

### 2.3 Ignore generated files

**Do** — create `.gitignore`:

```gitignore
node_modules/
_site/
.wrangler/
.lighthouseci/
test-results/
playwright-report/
.DS_Store
```

**Why**

Commit what you *wrote*, never what a tool can regenerate. `node_modules` is rebuilt from
`package-lock.json`; `_site` is rebuilt by Eleventy. Committing them bloats the repo and
causes conflicts.

### 2.4 First page

**Do** — create `src/index.md`:

```markdown
---
title: Home
---

# Mark Pitfield

A placeholder until the real content arrives.
```

Run the dev server:

```bash
npm start
```

**Check** — open <http://localhost:8080>. Eleventy will complain that the layout doesn't
exist yet. That's expected; you'll write it in Part 4. Stop the server with `Ctrl+C`.

---

## Part 3 — Version control and GitHub

### 3.1 First commit

**Do**

```bash
git add .
```

```bash
git commit -m "chore: scaffold Eleventy project"
```

**Why**

Small commits with clear messages make history readable. The `chore:`/`feat:`/`fix:`
prefixes follow the Conventional Commits style. It's optional, but it makes `git log` easy
to scan and it's widely used.

### 3.2 Create the GitHub repository

**Do**

```bash
gh repo create my-web-site --public --source=. --remote=origin --push
```

**Why public?** Branch protection rules — which stop broken code reaching the live site —
are free on public repositories but need a paid GitHub plan on private ones. A personal
site's source being public is normal and doubles as a portfolio piece. The trade-off:
never commit secrets (API keys, passwords) — and this project doesn't need any.

**Check** — `gh repo view --web` opens the repo in your browser.

### 3.3 Protect the main branch

**Do** — on GitHub: **Settings → Rules → Rulesets → New branch ruleset**.

- Name: `protect-main`
- Enforcement: Active
- Target branches: Include default branch
- Turn on: **Restrict deletions**, **Block force pushes**, **Require a pull request before
  merging** (required approvals: 0, since it's just you)

Then **Settings → General → Pull Requests**: allow **squash merging** only, and turn on
**Automatically delete head branches**.

You'll come back in Part 7 to add required status checks.

**In this build** the ruleset was created through the GitHub API (`gh api … /rulesets`)
instead of the web page. The result is identical and visible under **Settings → Rules**.

**Why**

From now on, every change goes through a branch and a pull request (PR). That sounds like
ceremony for a one-person project, but it gives you:

- a preview of each change on a real URL before it goes live (Part 8)
- automated checks that must pass before merging (Part 7)
- a readable record of *why* each change happened

Use 0 required approvals, because GitHub won't let you approve your own PR.

Squash-only merging gives `main` one commit per PR, so its history reads as a list of
finished changes rather than every work-in-progress commit.

**Check** — try a direct push. It should be refused:

```bash
git commit --allow-empty -m "test: direct push" && git push
```

GitHub replies "Changes must be made through a pull request". Undo the test commit with
`git reset --hard origin/main`.

### 3.4 The branch habit

From here on, every part starts like this:

```bash
git switch main && git pull
```

```bash
git switch -c part-4-layout
```

…and ends like this:

```bash
git push -u origin HEAD
```

```bash
gh pr create --fill
```

Review it on GitHub, then merge — either **Squash and merge** on the website, or:

```bash
gh pr merge --squash
```

Then bring `main` up to date and remove the local branch:

```bash
git switch main && git pull --prune && git branch -D part-4-layout
```

**Why `-D` and not `-d`?** A squash merge creates a *new* commit on `main`. Git can't see
that your branch's commits are inside it, so `-d` refuses ("not fully merged"). `-D` deletes
anyway — safe here, because the PR shows the work landed.

**Note:** when you run `gh pr merge` from the branch itself, it sometimes does the switch,
pull, and delete for you. If `git branch -D` says "branch not found", that's why.

---

## Part 4 — The semantic HTML layout

### 4.1 Site data

**Do** — create `src/_data/site.json`:

```json
{
  "name": "Mark Pitfield",
  "url": "https://my-web-site.example.workers.dev",
  "description": "Notes, projects, and writing by Mark Pitfield.",
  "nav": [
    { "label": "About", "url": "/about/" },
    { "label": "Projects", "url": "/projects/" },
    { "label": "Writing", "url": "/writing/" }
  ]
}
```

**Why**

Anything that appears on many pages — your name, the nav — lives in one place. Change it
once, every page updates. Update `url` once you know your real address (Part 8).

### 4.2 The base layout

**Do** — create `src/_includes/layouts/base.njk`:

```html
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>{% if title and title != "Home" %}{{ title }} — {% endif %}{{ site.name }}</title>
  <meta name="description" content="{{ description or site.description }}">
  <meta name="color-scheme" content="light dark">
  <link rel="canonical" href="{{ site.url }}{{ page.url }}">
  <link rel="alternate" type="application/atom+xml" href="/feed.xml" title="{{ site.name }}">
  <link rel="preload" href="/fonts/inter.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="stylesheet" href="/css/main.css">
</head>
<body>
  <a class="skip-link" href="#main">Skip to main content</a>

  <header class="site-header">
    <a class="wordmark" href="/"{% if page.url == "/" %} aria-current="page"{% endif %}>Mark Pitfield</a>
    <nav aria-label="Primary">
      <ul role="list">
        {%- for item in site.nav %}
        <li><a href="{{ item.url }}"{% if page.url == item.url %} aria-current="page"{% elif page.url.startsWith(item.url) %} aria-current="true"{% endif %}>{{ item.label }}</a></li>
        {%- endfor %}
      </ul>
    </nav>
  </header>

  <main id="main">
    {{ content | safe }}
  </main>

  <footer class="site-footer">
    <ul role="list">
      <li><a href="mailto:you@example.com">Email</a></li>
      <li><a href="https://github.com/mark-pitfield">GitHub</a></li>
      <li><a href="/accessibility/">Accessibility</a></li>
    </ul>
  </footer>
</body>
</html>
```

**Why — line by line**

| Element | Reason |
|---|---|
| `lang="en"` | Screen readers choose a voice and pronunciation from it. WCAG 3.1.1. |
| `viewport` meta | Without it, phones render a shrunken desktop page. Never add `maximum-scale` or `user-scalable=no` — that blocks pinch-zoom and fails WCAG 1.4.4. |
| Unique `<title>` | The first thing a screen reader announces and what appears in tabs and search results. WCAG 2.4.2. |
| `color-scheme` meta | Tells the browser before CSS loads that the page supports dark mode, avoiding a white flash. |
| `canonical` | Tells search engines which URL is the real one if the page is reachable at several. |
| Font `preload` | Starts the body font downloading immediately instead of after the CSS is parsed. `crossorigin` is required for fonts even on your own domain — a quirk worth remembering. |
| Skip link | Keyboard users would otherwise tab through the whole nav on every page. WCAG 2.4.1. It must be the first focusable element. |
| `<header>`, `<nav>`, `<main>`, `<footer>` | Landmarks. Screen reader users jump between them like chapters. |
| `aria-label="Primary"` | Distinguishes this nav if you add another later (e.g. a table of contents). Don't include the word "navigation" — screen readers already say it. |
| `<ul>` for nav links | Screen readers announce "list, 3 items", which tells users how much there is. |
| `role="list"` | Safari with VoiceOver can drop list semantics when CSS removes the bullets. This puts them back. |
| `aria-current` | `"page"` announces "current page" — the accessible version of a highlighted nav item. On a post inside Writing, the Writing link gets `"true"` instead: you're *in* that section but not *on* that page. |
| Wordmark in normal case | CSS will make it uppercase. If you type `MARK PITFIELD` in the HTML, some screen readers spell it letter by letter. |
| Contact links in the footer | Same place on every page — WCAG 2.2's new **3.2.6 Consistent Help**. |

### 4.3 Page structure rules for content

Apply these to every page you write:

- **One `<h1>` per page**, then `<h2>`, `<h3>` in order. Never skip a level to get a smaller
  font — that's CSS's job. Screen reader users navigate by heading level.
- **Link text describes the destination.** "Read the case study", not "click here". Screen
  reader users often pull up a list of links out of context. WCAG 2.4.4.
- **Images:** describe what the image *conveys*, not what it is. Use `alt=""` for purely
  decorative images, so they're skipped. Always set `width` and `height` to prevent layout
  jumps.
- Use `<button>` for actions and `<a>` for navigation. Never use a `<div>` with a click
  handler — it can't be focused or activated by keyboard.

**Check** — run `npm start`. The page renders as unstyled but readable HTML. That's the
point — it should make sense *before* CSS. Commit and open a PR.

---

## Part 5 — Modern CSS and design tokens

### 5.1 Self-hosted fonts

**Do**

```bash
npm install @fontsource-variable/inter @fontsource-variable/inter-tight @fontsource-variable/jetbrains-mono
```

Find the Latin variable files:

```bash
ls node_modules/@fontsource-variable/*/files | grep latin-wght-normal
```

Add to `eleventy.config.js`, adjusting the file names to match what `ls` printed:

```js
eleventyConfig.addPassthroughCopy({
  "node_modules/@fontsource-variable/inter/files/inter-latin-wght-normal.woff2": "fonts/inter.woff2",
  "node_modules/@fontsource-variable/inter-tight/files/inter-tight-latin-wght-normal.woff2": "fonts/inter-tight.woff2",
  "node_modules/@fontsource-variable/jetbrains-mono/files/jetbrains-mono-latin-wght-normal.woff2": "fonts/jetbrains-mono.woff2",
});
```

**Why**

- **Self-hosting** instead of linking to Google Fonts: no third-party request (faster, and
  visitors' IP addresses aren't sent to Google), and it keeps the security policy in Part 9
  simple.
- **Variable fonts** hold every weight in one file. One download replaces four.
- **Latin subset** only: the full files include Cyrillic, Greek, and Vietnamese glyphs you
  don't need.
- Installing via npm means Dependabot (Part 7) tells you when fonts update.
- All three are under the SIL Open Font License, which permits self-hosting.

### 5.2 The CSS architecture: cascade layers

**Do** — create `src/css/main.css`:

```css
/* Layer order: later layers win, regardless of selector specificity */
@layer reset, tokens, base, layout, components, utilities;

@import url("reset.css") layer(reset);
@import url("tokens.css") layer(tokens);
@import url("base.css") layer(base);
@import url("layout.css") layer(layout);
@import url("components.css") layer(components);
@import url("utilities.css") layer(utilities);

/* Smooth cross-page transitions, only for people who haven't asked for less motion */
@media (prefers-reduced-motion: no-preference) {
  @view-transition {
    navigation: auto;
  }
}
```

**Why**

The oldest CSS headache is specificity wars: a style doesn't apply because some other
selector is "stronger", so you add `!important`, and it spirals. **Cascade layers** fix this
by declaring precedence up front. A one-class rule in `utilities` beats a complicated
selector in `base`, every time.

The trade-off: `@import` makes the browser fetch files one after another. On a small site
over HTTP/2 the cost is a few milliseconds. If it ever matters, a bundler can merge the
files — the layers still work.

**Cross-document view transitions** fade between pages like a single-page app, with no
JavaScript. Browsers that don't support them ignore the rule, which is progressive
enhancement in one line.

### 5.3 Reset

**Do** — `src/css/reset.css`:

```css
*,
*::before,
*::after {
  box-sizing: border-box;
}

body,
h1,
h2,
h3,
h4,
p,
figure,
blockquote {
  margin: 0;
}

img,
svg,
video {
  display: block;
  max-inline-size: 100%;
  block-size: auto;
}

input,
button,
textarea,
select {
  font: inherit;
}

@media (prefers-reduced-motion: reduce) {
  *,
  *::before,
  *::after {
    animation-duration: 0.01ms !important;
    transition-duration: 0.01ms !important;
    scroll-behavior: auto !important;
  }
}
```

**Why**

- `box-sizing: border-box` makes `width` include padding, so arithmetic is predictable.
- `max-inline-size: 100%` stops images overflowing on narrow screens (WCAG 1.4.10 Reflow).
- `font: inherit` — form controls don't inherit fonts by default.
- The reduced-motion block respects the OS setting people with vestibular disorders turn on.
  It's the one acceptable `!important`.

**Logical properties** (`inline-size` instead of `width`, `block-size` instead of `height`)
describe direction relative to text flow, so layouts work in right-to-left languages too.
Use them by habit.

### 5.4 Design tokens

**Do** — `src/css/tokens.css`:

```css
@font-face {
  font-family: Inter;
  src: url("/fonts/inter.woff2") format("woff2");
  font-weight: 100 900;
  font-display: swap;
}

@font-face {
  font-family: "Inter Tight";
  src: url("/fonts/inter-tight.woff2") format("woff2");
  font-weight: 100 900;
  font-display: swap;
}

@font-face {
  font-family: "JetBrains Mono";
  src: url("/fonts/jetbrains-mono.woff2") format("woff2");
  font-weight: 100 800;
  font-display: swap;
}

:root {
  color-scheme: light dark;

  /* Brand palette — raw values, never used directly in components */
  --ink-900: #16181b;
  --ink-700: #3a3e45;
  --ink-500: #6b7076;
  --ink-300: #a8adb3;
  --ink-100: #dcdee0;
  --paper: #faf9f7;
  --white: #fff;
  --signal: #d6301f;
  --signal-deep: #b02416;
  --signal-on-dark: #f2705c;

  /* Semantic colours — what components use. light-dark(light value, dark value) */
  --color-bg: light-dark(var(--paper), var(--ink-900));
  --color-surface: light-dark(var(--white), #1f2226);
  --color-text: light-dark(var(--ink-900), var(--paper));
  --color-text-muted: light-dark(var(--ink-700), var(--ink-100));
  --color-caption: light-dark(var(--ink-500), var(--ink-300));
  --color-link: light-dark(var(--signal), var(--signal-on-dark));
  --color-link-hover: light-dark(var(--signal-deep), var(--paper));
  --color-focus: light-dark(var(--signal), var(--signal-on-dark));
  --color-rule: light-dark(var(--ink-100), var(--ink-700));
  --color-control-border: light-dark(var(--ink-500), var(--ink-300));

  /* Spacing — 8px base */
  --space-1: 0.25rem;
  --space-2: 0.5rem;
  --space-3: 1rem;
  --space-4: 1.5rem;
  --space-5: 2rem;
  --space-6: 3rem;
  --space-7: 4rem;
  --space-8: 6rem;
  --space-9: 8rem;

  /* Type scale — 1.25 ratio, fluid at the large end */
  --step-small: 0.875rem;
  --step-0: 1rem;
  --step-1: 1.25rem;
  --step-2: 1.5625rem;
  --step-3: clamp(1.5625rem, 1.2rem + 1.2vw, 1.9375rem);
  --step-4: clamp(1.9375rem, 1.4rem + 1.8vw, 2.4375rem);
  --step-5: clamp(2.4375rem, 1.6rem + 3vw, 3.8125rem);

  --font-body: Inter, "Helvetica Neue", Arial, sans-serif;
  --font-display: "Inter Tight", "Helvetica Neue", Arial, sans-serif;
  --font-mono: "JetBrains Mono", ui-monospace, monospace;

  --measure: 70ch;
  --header-height: 4.5rem;
}
```

**Why**

- **Two tiers of tokens.** Raw brand values (`--ink-900`) describe *what a colour is*.
  Semantic tokens (`--color-text`) describe *what it's for*. Components only use semantic
  tokens, so dark mode is just a second set of values. Nothing else changes.
- **`light-dark()`** picks a value based on the visitor's OS theme. It only works when
  `color-scheme` is set, which is why that line comes first.
- **Contrast is designed in, not checked afterwards.** Every pairing above meets WCAG AA
  (4.5:1 for body text, 3:1 for large text and UI). Note `--color-control-border` uses
  Ink 500, not Ink 300: borders on inputs must hit 3:1 against the background (WCAG 1.4.11),
  and Ink 300 on Paper is only 2.15:1. On dark grounds the accent switches to `#F2705C`,
  because brand red on near-black is only 3.64:1.
- **`rem` units everywhere.** If someone sets a larger default font size in their browser,
  everything scales with it. `px` would ignore their choice.
- **`clamp(min, preferred, max)`** makes headings grow smoothly with the viewport, with no
  breakpoints. The `rem` part of the middle value keeps it responsive to browser zoom;
  pure `vw` units don't zoom, which fails WCAG 1.4.4.
- **`font-display: swap`** shows text in a fallback font immediately instead of invisible
  text while the web font loads.

### 5.5 Base styles

**Do** — `src/css/base.css`:

```css
html {
  font-family: var(--font-body);
  font-size: 100%;
  line-height: 1.625;
  background-color: var(--color-bg);
  color: var(--color-text);
  scroll-padding-block-start: calc(var(--header-height) + var(--space-3));
}

h1,
h2,
h3,
h4 {
  font-family: var(--font-display);
  font-weight: 600;
  text-wrap: balance;
}

h1 {
  font-size: var(--step-5);
  line-height: 1.05;
  letter-spacing: -0.03em;
}

h2 {
  font-size: var(--step-4);
  line-height: 1.2;
  letter-spacing: -0.015em;
}

h3 {
  font-size: var(--step-3);
  line-height: 1.25;
  letter-spacing: -0.01em;
}

p,
li,
dd {
  max-inline-size: var(--measure);
  text-wrap: pretty;
}

* + :is(p, ul, ol, h2, h3, figure, pre) {
  margin-block-start: var(--space-3);
}

* + :is(h2, h3) {
  margin-block-start: var(--space-6);
}

a {
  color: var(--color-link);
  text-decoration-thickness: 1px;
  text-underline-offset: 0.2em;

  &:hover {
    color: var(--color-link-hover);
    text-decoration-thickness: 2px;
  }
}

:focus-visible {
  outline: 2px solid var(--color-focus);
  outline-offset: 2px;
}

code,
pre {
  font-family: var(--font-mono);
  font-size: 0.9em;
}

table {
  inline-size: 100%;
  margin-block-start: var(--space-4);
  font-variant-numeric: tabular-nums;
  border-collapse: collapse;
}

th,
td {
  padding-block: var(--space-2);
  padding-inline: 0 var(--space-3);
  border-block-end: 1px solid var(--color-rule);
  text-align: start;
  vertical-align: top;

  @media (width < 30rem) {
    &:not(:first-child) {
      overflow-wrap: anywhere;
    }
  }
}

th {
  font-weight: 600;
  border-block-end-color: var(--color-text);
}

hr {
  border: 0;
  border-block-start: 1px solid var(--color-rule);
}
```

**Why**

- **`scroll-padding-block-start`** stops a sticky header covering whatever you jump or tab to.
  That's WCAG 2.2's new **2.4.11 Focus Not Obscured**.
- **Links keep their underline.** Colour alone can't be the only way to spot a link
  (WCAG 1.4.1) — some people can't distinguish red from black.
- **`:focus-visible`** shows the focus ring for keyboard users but not on mouse clicks.
  Never write `outline: none` without a replacement; it's one of the most common
  accessibility failures on the web.
- **`text-wrap: balance`** evens out heading line lengths; **`pretty`** avoids a single
  orphaned word on a paragraph's last line.
- **Max measure of 70 characters** — longer lines are measurably harder to read.
- **Native nesting** (`&:hover`) is now built into CSS. No Sass needed.
- **Tables** are flush left, with hairlines between rows and a darker rule under the header.
  There are no boxes. These rules were added in Part 12, when the first article included a
  table. Before that, headers were centred and cells had no padding.
  - **Narrow screens:** with padding, the table came out 9px wider than a 320px screen.
    `overflow-wrap: anywhere` lets long words break, but applied everywhere it also lets
    the browser squeeze columns on wide screens ("Stylin / g"). So it applies only below
    30rem, and never to the first column, which holds short labels.
  - **Lesson:** a fix can move the problem somewhere else. Check every width again
    after the change.
- **`* + :is(...)`** (the "lobotomised owl") adds space *between* elements, never before
  the first one, so containers don't need padding hacks.

### 5.6 Layout

**Do** — `src/css/layout.css`:

```css
body {
  display: grid;
  grid-template-rows: auto 1fr auto;
  min-block-size: 100dvb;
}

/* Gutters are margins, not padding, so the header and footer rules
   stop exactly where the text does: one alignment line */
.site-header,
main,
.site-footer {
  --gutter: var(--space-4);

  inline-size: calc(min(100%, 80rem) - 2 * var(--gutter));
  margin-inline: auto;

  @media (width >= 48rem) {
    --gutter: var(--space-6);
  }

  @media (width >= 80rem) {
    --gutter: var(--space-8);
  }
}

.site-header {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
  min-block-size: var(--header-height);
  border-block-end: 1px solid var(--color-rule);

  & ul {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-1) var(--space-3);
    padding: 0;
    list-style: none;
  }

  & a {
    display: inline-block;
    min-block-size: 24px;
    padding-block: var(--space-1);
    color: var(--color-text);
    text-decoration: none;

    &:hover,
    &[aria-current] {
      text-decoration: underline;
      text-decoration-color: var(--color-link);
      text-decoration-thickness: 2px;
    }
  }
}

main {
  padding-block: var(--space-7);
}

.site-footer {
  padding-block: var(--space-5);
  border-block-start: 1px solid var(--color-rule);
  font-size: var(--step-small);

  & ul {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-3);
    padding: 0;
    list-style: none;
  }

  & a {
    display: inline-block;
    min-block-size: 24px;
    padding-block: var(--space-1);
  }
}
```

**Why**

- **`grid-template-rows: auto 1fr auto`** keeps the footer at the bottom of short pages.
- **Gutters as margins.** The first version used `padding-inline` for the side gutters.
  Borders are drawn *outside* padding, so the header and footer rules ran wider than the
  text and broke the single alignment line. Narrowing each region with a margin fixes it.
  The `--gutter` custom property changes at each breakpoint, and `calc(min(...))` keeps the
  80rem maximum. **Lesson:** when a line must align with text, make the space a margin.
- **`100dvb`** (dynamic viewport block size) accounts for mobile browser toolbars appearing
  and disappearing. `100vh` doesn't, which causes jumpy layouts on phones.
- **Media query range syntax** (`width >= 48rem`) reads like maths and replaces the
  confusing `min-width`/`max-width`. Breakpoints in `rem` respond to browser zoom.
- **`min-block-size: 24px`** on links meets WCAG 2.2's new **2.5.8 Target Size (Minimum)**:
  every target must be at least 24×24 CSS pixels, or have enough space around it.
- **`flex-wrap: wrap`** lets the nav reflow at 320px wide (or 400% zoom) instead of
  scrolling sideways. WCAG 1.4.10.
- The `aria-current` link is styled from the same attribute that tells screen readers
  "current page". When one source of truth drives both, they can't drift apart.
- No sticky header. That makes 2.4.11 trivial to pass. If you add one later, the
  `scroll-padding` from 5.5 is already in place.

### 5.7 Components and utilities

**Do** — `src/css/components.css`:

```css
.skip-link {
  position: absolute;
  inset-block-start: var(--space-2);
  inset-inline-start: var(--space-2);
  z-index: 10;
  padding: var(--space-2) var(--space-3);
  background-color: var(--color-text);
  color: var(--color-bg);
  translate: 0 -200%;

  &:focus {
    translate: 0 0;
  }
}

.wordmark {
  font-family: var(--font-display);
  font-weight: 600;
  letter-spacing: 0.04em;
  text-transform: uppercase;
}

.lead {
  font-size: var(--step-1);
  line-height: 1.6;
  color: var(--color-text-muted);
}

.caption {
  font-size: 0.8125rem;
  color: var(--color-caption);
}

/* A list of items that becomes two columns when its container is wide enough */
.item-list {
  container-type: inline-size;
  padding: 0;
  list-style: none;

  & > li {
    padding-block: var(--space-4);
    border-block-start: 1px solid var(--color-rule);
    max-inline-size: none;
  }

  /* Item titles sit below the page heading in the hierarchy, and stay in
     text colour so the list doesn't become a wall of accent */
  & h2 {
    font-size: var(--step-2);
    line-height: 1.3;
    letter-spacing: -0.01em;
  }

  & h2 a {
    color: var(--color-text);
    text-decoration-color: var(--color-link);

    &:hover {
      color: var(--color-link-hover);
    }
  }

  & p {
    margin-block-start: var(--space-2);
  }

  @container (inline-size >= 40rem) {
    & > li {
      display: grid;
      grid-template-columns: 12rem 1fr;
      gap: var(--space-4);
    }
  }
}
```

`src/css/utilities.css`:

```css
.visually-hidden:not(:focus, :active) {
  position: absolute;
  inline-size: 1px;
  block-size: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}
```

**Why**

- **The skip link** is off-screen until focused, then slides into view. It's moved with
  `translate` rather than `display: none`, because hidden elements can't receive focus.
- **Container queries** (`@container`) let a component respond to the space *it* has, not
  the whole window. The same list can sit in a wide main column or a narrow sidebar and lay
  itself out correctly. This is the biggest change in CSS layout in a decade.
- **List titles are smaller and in text colour.** They're `<h2>` for structure, but at full
  `h2` size in link red they competed with the page heading and broke the brand's one-accent
  rule. Red stays on the underline and the hover state. **Lesson:** the heading *level* is
  about structure; its *size* is a separate design decision.
- **`.visually-hidden`** hides text visually but keeps it for screen readers — useful for
  context like "(opens in new tab)". `display: none` would hide it from everyone.

**Check**

```bash
npm start
```

- Press `Tab` once: the skip link appears at top left.
- Switch macOS to dark mode (System Settings → Appearance): the page flips.
- Drag the browser window narrow: the nav wraps, nothing scrolls sideways.

Commit and open a PR.

---

## Part 6 — Content: pages, writing, feed, sitemap

### 6.1 Static pages

**Do** — create `src/about.md`, `src/projects.md`, and `src/accessibility.md`, each with
front matter:

```markdown
---
title: About
description: Who I am and what I work on.
permalink: /about/
---

# About

…
```

The accessibility statement should say: the standard targeted (WCAG 2.2 AA), how it was
tested, any known gaps, and how to report a problem.

**In this build** About is placeholder copy for you to write. Projects lists this site
as its first entry using the `.item-list` component. The accessibility statement asks for
problem reports through GitHub Issues, so no email address needs to be published.

**Why**

`permalink: /about/` produces `/about/index.html`, served as the clean URL `/about/`.
Clean URLs survive a change of technology. An accessibility statement is good practice
and shows you take it seriously. If you find a gap later, an honest statement is worth
more than a perfect-sounding one.

### 6.2 A 404 page

**Do** — `src/404.md`:

```markdown
---
title: Page not found
permalink: /404.html
eleventyExcludeFromCollections: true
---

# Page not found

That address doesn't match a page on this site. Try the [home page](/) or the
[writing archive](/writing/).
```

**Why**

A default server error page has no navigation, so visitors are stranded. Yours keeps the
header, footer, and a way forward. Cloudflare will serve this file for any missing URL
(configured in Part 8).

### 6.3 Writing: a collection of posts

**Do** — `src/writing/writing.json` (a *directory data file* — it applies to every file in
the folder):

```json
{
  "tags": "posts",
  "layout": "layouts/post.njk",
  "permalink": "/writing/{{ page.fileSlug }}/"
}
```

A post layout, `src/_includes/layouts/post.njk`. It wraps each post and then hands the
result to the base layout — *layout chaining*:

```html
---
layout: layouts/base.njk
---
<article>
  <header>
    <h1>{{ title }}</h1>
    <p class="caption"><time datetime="{{ page.date | isoDate }}">{{ page.date | readableDate }}</time></p>
  </header>
  {{ content | safe }}
</article>
```

A post, `src/writing/placeholder.md`. It has no `<h1>` and no date line — the layout
supplies both from the front matter:

```markdown
---
title: Placeholder post
description: A stand-in so the writing archive, feed, and nav have something to show.
date: 2026-12-05
---

Replace this file with your first real post, or delete it when you publish one.
```

The index, `src/writing.njk`:

```html
---
title: Writing
permalink: /writing/
---
<h1>Writing</h1>

<ol class="item-list" role="list" reversed>
  {%- for post in collections.posts | reverse %}
  <li>
    <time datetime="{{ post.date | isoDate }}" class="caption">{{ post.date | readableDate }}</time>
    <div>
      <h2><a href="{{ post.url }}">{{ post.data.title }}</a></h2>
      <p>{{ post.data.description }}</p>
    </div>
  </li>
  {%- endfor %}
</ol>
```

**Why**

- **A post layout** means every post gets the same `<article>`, heading, and date markup
  from one template. Writing dates by hand in each file is how they drift out of sync.
- **Tags create collections.** Every file in `writing/` gets tagged `posts`, so
  `collections.posts` lists them all automatically.
- **`<ol reversed>`** — it's an ordered list (newest first), and the semantics say so.
- **`<time datetime>`** gives machines an unambiguous date while humans read a friendly one.
- Each post title is an `<h2>`, so screen reader users can jump post to post by heading.

### 6.4 Feed and sitemap

**Do**

```bash
npm install --save-dev @11ty/eleventy-plugin-rss
```

In `eleventy.config.js`, add the import at the top and the plugin inside the function:

```js
import { feedPlugin } from "@11ty/eleventy-plugin-rss";

// inside the exported function:
eleventyConfig.addPlugin(feedPlugin, {
  type: "atom",
  outputPath: "/feed.xml",
  collection: { name: "posts", limit: 20 },
  metadata: {
    language: "en",
    title: "Mark Pitfield",
    subtitle: "Notes, projects, and writing.",
    base: "https://my-web-site.example.workers.dev/",
    author: { name: "Mark Pitfield" },
  },
});
```

`src/sitemap.njk`:

```xml
---
permalink: /sitemap.xml
layout: false
eleventyExcludeFromCollections: true
---
<?xml version="1.0" encoding="utf-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
{%- for item in collections.all %}
{%- if not item.url.endsWith(".xml") %}
  <url><loc>{{ site.url }}{{ item.url }}</loc></url>
{%- endif %}
{%- endfor %}
</urlset>
```

`src/robots.txt` (add `eleventyConfig.addPassthroughCopy("src/robots.txt");`):

```text
User-agent: *
Allow: /
Sitemap: https://my-web-site.example.workers.dev/sitemap.xml
```

**Why**

A feed lets people follow your writing in a reader without social media. The sitemap tells
search engines every page that exists. `layout: false` stops the HTML layout wrapping the
XML.

The `endsWith(".xml")` filter was added after the first build: the feed plugin's
`feed.xml` is itself a template, so it appeared in `collections.all` and the sitemap
listed it as a page. Sitemaps are for pages. **Lesson:** read the generated output, not
just the template.

**Check**

```bash
npm run build && ls -R _site
```

You should see `index.html`, `about/`, `projects/`, `accessibility/`,
`writing/placeholder/`, `feed.xml`, `sitemap.xml`, `robots.txt`, `404.html`, `css/`, and
`fonts/`.

On a post page, the Writing nav link should have `aria-current="true"`; on `/writing/`
itself, `aria-current="page"`.

---

## Part 7 — Automated quality checks

### 7.1 HTML validation and CSS linting

**Do**

```bash
npm install --save-dev html-validate stylelint stylelint-config-standard
```

`.htmlvalidate.json`:

```json
{
  "extends": ["html-validate:recommended"],
  "rules": {
    "no-redundant-role": "off"
  }
}
```

`.stylelintrc.json`:

```json
{
  "extends": ["stylelint-config-standard"],
  "rules": {
    "value-keyword-case": [
      "lower",
      {
        "ignoreProperties": ["/^--font-/"]
      }
    ]
  }
}
```

Add scripts:

```json
"lint": "npm run lint:html && npm run lint:css",
"lint:html": "html-validate \"_site/**/*.html\"",
"lint:css": "stylelint \"src/css/**/*.css\""
```

**Why**

- Browsers silently "fix" broken HTML, each in their own way. Assistive technology often
  doesn't. A validator catches unclosed tags, duplicate IDs, and invalid nesting.
- **Linting the built output**, not the templates, checks what visitors actually receive.
- `no-redundant-role` is switched off because it flags the deliberate `role="list"` from
  Part 4. **When tools disagree, decide, and write down why** — the config file is the
  right place.
- If stylelint flags a recent feature (such as `@view-transition`) as unknown, update it
  first. If it still complains, add that at-rule to `ignoreAtRules` with a comment.

**In this build** the first stylelint run reported five errors, all in `tokens.css`:

- `value-keyword-case` wanted `Inter` and `Arial` lowercased inside the `--font-*` tokens.
  Browsers would accept lowercase, but font names read better as written, so the rule now
  ignores `--font-*` properties. Same principle: decide, and record it in the config.
- `custom-property-empty-line-before` objected to blank lines between groups of custom
  properties. A blank line is allowed after a comment, so each group got a label
  (`/* Font stacks */`, `/* Layout */`). The rule ended up improving the file.

**Check** — `npm run build && npm run lint` passes. Break something on purpose (delete a
closing `</li>`) to see the error, then fix it.

If the validator flags trailing whitespace in the built HTML, it's coming from template
tags. Nunjucks' `{%-` and `-%}` trim whitespace before and after a tag — fix it in the
template, not by switching the rule off.

### 7.2 Accessibility tests with axe and Playwright

**Do**

```bash
npm install --save-dev @playwright/test @axe-core/playwright
```

```bash
npx playwright install chromium
```

`playwright.config.js`:

```js
import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "tests",
  use: { baseURL: "http://localhost:8080" },
  webServer: {
    command: "npm start",
    url: "http://localhost:8080",
    reuseExistingServer: !process.env.CI,
  },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
    { name: "mobile", use: { ...devices["Pixel 7"] } },
  ],
});
```

`tests/a11y.spec.js`:

```js
import { readdirSync } from "node:fs";
import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

// Every built HTML page is tested automatically, including new ones
const pages = readdirSync("_site", { recursive: true })
  .filter((file) => file.endsWith(".html"))
  .map((file) => "/" + file.replace(/index\.html$/, ""));

for (const path of pages) {
  for (const colorScheme of ["light", "dark"]) {
    test(`${path} (${colorScheme}) has no detectable WCAG violations`, async ({ page }) => {
      await page.emulateMedia({ colorScheme });
      await page.goto(path);
      const results = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
        .analyze();
      expect(results.violations).toEqual([]);
    });
  }
}

test("skip link is the first stop and is visible when focused", async ({ page }) => {
  await page.goto("/");
  await page.keyboard.press("Tab");
  const skip = page.getByRole("link", { name: "Skip to main content" });
  await expect(skip).toBeFocused();
  await expect(skip).toBeInViewport();
});
```

Add the script: `"test:a11y": "playwright test"`.

**Why**

- **axe** is the industry-standard accessibility rules engine. The tags restrict it to WCAG
  A and AA, including 2.2's target-size rule.
- **Both colour schemes** — dark mode is effectively a second design, and contrast bugs hide
  there.
- **Desktop and mobile** — different layouts can produce different failures.
- **Pages are discovered from `_site`**, so a new page can't skip testing because you forgot
  to add it to a list.
- **The skip-link test** checks behaviour that axe can't: what happens when you press keys.
- **Limits:** automated tools find roughly a third of accessibility problems. They can't
  judge whether alt text is meaningful or whether reading order makes sense. That's why
  Part 10 exists.

**Check**

```bash
npm run build && npm run test:a11y
```

Then try breaking it: change `--color-caption` to `var(--ink-300)` and watch the contrast
test fail. Revert.

**In this build** all 30 tests passed. The break-it exercise failed exactly 6: light mode
only, on the three pages with captions, at both sizes. Dark mode passed, because Ink 300
is readable on Ink 900. The tests judge what's rendered, not what the code says.

### 7.3 Performance budget with Lighthouse CI (optional)

**Do**

```bash
npm install --save-dev @lhci/cli
```

`lighthouserc.json`:

```json
{
  "ci": {
    "collect": { "staticDistDir": "./_site" },
    "assert": {
      "assertions": {
        "categories:accessibility": ["error", { "minScore": 1 }],
        "categories:performance": ["warn", { "minScore": 0.95 }],
        "categories:best-practices": ["warn", { "minScore": 0.95 }],
        "categories:seo": ["warn", { "minScore": 0.95 }]
      }
    },
    "upload": { "target": "filesystem", "outputDir": ".lighthouseci" }
  }
}
```

**Why**

A budget stops the site getting slowly heavier over time without anyone noticing.
Performance is a warning rather than an error because scores vary between runs on shared CI
machines. The upload target is `filesystem` deliberately: the "temporary public storage"
option in many tutorials publishes your reports to a public URL.

**In this build** best practices scored 96. The cause: no favicon. Browsers request
`/favicon.ico` by default, got a 404, and logged a console error. The fix is a brand
favicon, an `MP` monogram on Ink 900, rendered by `scripts/make-icons.js`:

- It uses Playwright to render the real Inter Tight font into PNGs at 32px and 180px. The
  brand rule is that the mark is type, never a drawing, so it's rendered text, not traced
  shapes.
- `src/icons/` is copied to the site root (`addPassthroughCopy({ "src/icons": "/" })`), and
  `base.njk` links both files with `rel="icon"` and `rel="apple-touch-icon"`.
- Re-run `node scripts/make-icons.js` only if the monogram changes.

After that, every audited page scored 100 in all four categories.

**Limits:**

- With `staticDistDir`, Lighthouse CI audits only the first few pages it finds. In this
  build that excluded the Writing pages. The axe tests in 7.2 cover every page.
- `npm audit` reports moderate warnings inside Lighthouse CI's own dependencies
  (`chrome-launcher` → `rimraf` → `glob`). They run only during testing and never reach
  the site. `npm audit fix --force` would downgrade Lighthouse CI, so leave them for
  Dependabot.

### 7.4 The CI workflow

**Do** — `.github/workflows/ci.yml`:

```yaml
name: CI

on:
  pull_request:
  push:
    branches: [main]

permissions:
  contents: read

jobs:
  check:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7

      - uses: actions/setup-node@v7
        with:
          node-version-file: .nvmrc
          cache: npm

      - run: npm ci
      - run: npm run build
      - run: npm run lint

      - run: npx playwright install --with-deps chromium
      - run: npm run test:a11y

      - run: npx lhci autorun

      - name: Check internal links
        uses: lycheeverse/lychee-action@v2
        with:
          args: --offline --root-dir ${{ github.workspace }}/_site '_site/**/*.html'
```

`.github/dependabot.yml`:

```yaml
version: 2
updates:
  - package-ecosystem: npm
    directory: /
    schedule:
      interval: weekly
    groups:
      dev-dependencies:
        dependency-type: development
  - package-ecosystem: github-actions
    directory: /
    schedule:
      interval: weekly
```

**Why**

- **`npm ci`** installs exactly what `package-lock.json` says. `npm install` might quietly
  update things, so CI would test something different from your laptop.
- **`permissions: contents: read`** — give automation the least access it needs. If a
  dependency were ever compromised, it couldn't push to your repo.
- **lychee** catches broken internal links (`--offline` skips external sites, which fail
  intermittently and would make CI flaky).
- **Dependabot** opens PRs when dependencies or Actions have updates. CI tests each one, so
  updating becomes "read, merge" rather than a chore you put off. Grouping dev dependencies
  keeps it to roughly one PR a week.

**In this build** the workflow was written with `@v4`. Within minutes of the config
landing, Dependabot opened PRs bumping both actions to `@v7`. The code block above shows
the current versions.

### 7.5 Make the checks mandatory

**Do** — push the branch, open the PR, and let CI run once. Then go to **Settings → Rules →
Rulesets → protect-main**, turn on **Require status checks to pass**, and add `check`.

**Why**

A check that can be ignored will be ignored on a busy day. Making it required means the
live site can only ever receive code that passed. The check has to have run once before
GitHub lets you select it.

**In this build** the first CI run took about four minutes. The required check was added
through the GitHub API (`PUT …/rulesets/<id>` with a `required_status_checks` rule). It's
visible in the same ruleset page.

---

## Part 8 — Deploying on Cloudflare

### 8.1 Wrangler config

**Do**

```bash
npm install --save-dev wrangler
```

`wrangler.jsonc`:

```jsonc
{
  "$schema": "node_modules/wrangler/config-schema.json",
  "name": "my-web-site",
  "compatibility_date": "2026-12-01",
  "assets": {
    "directory": "./_site",
    "not_found_handling": "404-page"
  },
  // Required by `wrangler preview`, the command Cloudflare's dashboard runs for
  // non-production branches (PR previews). An empty block is enough.
  "previews": {}
}
```

**Why**

- This is a **Worker with static assets and no code**: Cloudflare serves the files in
  `_site` directly. If you need server logic later (a contact form, say), you add a script
  to the same project rather than migrating.
- **`not_found_handling: "404-page"`** serves your `404.html` with a proper 404 status.
- **`compatibility_date`** pins Cloudflare's runtime behaviour to a date, so platform
  changes don't alter your site without you opting in.
- The config lives in the repo, so hosting settings are versioned like everything else.
- **`previews: {}`** was not in the first version. See 8.2 for why it was added.

**Check** — preview exactly what Cloudflare will serve, headers included:

```bash
npm run build && npx wrangler dev
```

Open <http://localhost:8787> and try a URL that doesn't exist.

**In this build** npm printed a warning that it had held back the install scripts of
`esbuild` and `workerd`, two Wrangler dependencies. Newer npm versions don't run
third-party install scripts until you approve them (`npm install-scripts ls`). Wrangler
worked without them, so they stayed unapproved.

### 8.2 Connect GitHub to Cloudflare

**Do**

1. Create a free Cloudflare account at <https://dash.cloudflare.com/sign-up>.
2. The first time you use Workers, you choose an account subdomain. Your site URL will be
   `my-web-site.<that-subdomain>.workers.dev`, so pick something you'd be happy to share.
3. Go to **Workers & Pages → Create → Import a repository**, and connect GitHub. When GitHub
   asks which repositories the app can access, choose **Only select repositories** and pick
   `my-web-site`.
4. Build settings:
   - Build command: `npm run build`
   - Deploy command: `npx wrangler deploy`
   - Non-production branch deploy command: leave Cloudflare's default,
     `npx wrangler preview`. It needs the `previews` block from 8.1. The older
     `npx wrangler versions upload` also works and doesn't need the block.
5. Deploy.

**Why**

- **Least privilege again:** Cloudflare only needs to see this one repo.
- **Production deploys** happen on every push to `main`. Since `main` only accepts merges
  that passed CI, nothing reaches the live site untested.
- **Branch builds** upload a version without making it live and give it a **preview URL**.
  Every PR gets a real, shareable link to check on your phone before merging.

**Check**

- Visit `my-web-site.<subdomain>.workers.dev`. Copy the address from the dashboard's
  **Domains and routes** panel rather than typing it from memory.
- Open a small PR and find the **Workers Builds** check on it.
- Update `url` in `site.json`, the feed `base`, and `robots.txt` to the real address. Commit
  that in a PR.

**In this build** three things went wrong, each worth knowing:

1. **The wrong address.** The site was reported live at `markpitfield.workers.dev`, which
   doesn't exist (`NXDOMAIN`). The account subdomain is `mpitfield`. The dashboard's
   **Domains and routes** panel shows the real address. **Lesson:** when a URL fails, check
   the source of truth before debugging anything else.
2. **Preview builds failed.** The dashboard had set the non-production command to
   `npx wrangler preview`, a beta command that refuses to run without a `previews` block.
   The fix was one line in `wrangler.jsonc`, and the PR carrying it was its own test: its
   preview build passed.
3. **Old branches kept failing.** A branch created *before* the fix reached `main` doesn't
   contain it, so its preview still failed. Its required `check` still passed, which is why
   those PRs could be merged safely. **Lesson:** a failing check on an old branch may be a
   problem already fixed on `main`. Update the branch before investigating.

---

## Part 9 — Security headers and analytics

### 9.1 Security headers

**Do** — `src/_headers`:

```text
/*
  Content-Security-Policy: default-src 'self'; script-src 'self' https://static.cloudflareinsights.com; connect-src 'self' https://cloudflareinsights.com; img-src 'self' data:; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'
  Strict-Transport-Security: max-age=31536000; includeSubDomains
  X-Content-Type-Options: nosniff
  Referrer-Policy: strict-origin-when-cross-origin
  Permissions-Policy: camera=(), microphone=(), geolocation=()

/fonts/*
  Cache-Control: public, max-age=31536000, immutable
```

**Why — header by header**

| Header | What it prevents |
|---|---|
| `Content-Security-Policy` | The browser only runs scripts and loads resources from the listed origins. If someone found a way to inject a `<script>` tag, it wouldn't run. Cloudflare's analytics domains are listed because of 9.2. |
| `frame-ancestors 'none'` | Other sites can't embed yours in an invisible frame to trick clicks ("clickjacking"). |
| `Strict-Transport-Security` | After one visit, browsers refuse plain HTTP for a year. Don't add `preload` until you're sure — it's hard to undo. |
| `X-Content-Type-Options` | Stops browsers guessing file types, an old attack vector. |
| `Referrer-Policy` | Other sites see only your domain, not the full page path, when visitors follow links. |
| `Permissions-Policy` | Declares that the site never uses camera, microphone, or location. |
| Font `Cache-Control` | Fonts never change at the same URL, so browsers keep them for a year. |

No CSS or HTML cache rule: Cloudflare's defaults revalidate those, so updates appear
promptly.

**Check** — before merging, confirm the headers locally with `wrangler dev`, which applies
`_headers` the same way Cloudflare does:

```bash
npm run build && npx wrangler dev
```

```bash
curl -sI http://localhost:8787/ | grep -iE "content-security|strict|referrer|permissions|x-content"
```

Load a page in a browser and check the console for CSP violations. After deploying, test
with <https://securityheaders.com> and <https://developer.mozilla.org/en-US/observatory>.

**In this build** every header was served locally and then live. Chrome logged no CSP
violations.

### 9.2 Privacy-respecting analytics

**Do** — in Cloudflare: **Analytics & Logs → Web Analytics → Add a site**, enter your
hostname, and copy the snippet. Add it just before `</body>` in `base.njk`.

**Why**

Cloudflare Web Analytics doesn't use cookies or track individuals, so you don't need a
consent banner. Banners are a usability and accessibility burden in their own right. The
CSP in 9.1 already allows its script. If the analytics don't appear, the browser console
will show a CSP error naming the blocked domain — a useful thing to see once.

**In this build** this step is not done yet. The snippet contains a site token from your
Cloudflare account, so it has to come from the dashboard.

---

## Part 10 — Manual accessibility audit

Automated checks are done. This is the part they can't do. Do it before launch and after
any significant design change. Record findings as GitHub Issues.

**In this build** a throwaway Playwright script checked what could be measured against the
live site before the human checks:

- tab order, focus rings, and whether anything covered the focused element
- target sizes, and reflow at 320px
- WCAG text-spacing overrides, and forced colours with reduced motion
- titles, headings, link text, and alt attributes

Nothing failed. Small targets appeared only as links inside sentences, which 2.5.8 exempts.

One apparent failure was a false alarm. With reduced motion on, the skip link looked
off-screen after `Tab`. The reset in 5.3 sets `transition-duration: 0.01ms` on every
element, which creates a near-instant transition, and the script measured mid-transition.
Re-measured 300ms later, the skip link was in place. **Lesson:** an automated failure is a
lead, not a verdict. Confirm it before fixing anything.

### 10.1 Keyboard only

First, in Safari: **Settings → Advanced → Press Tab to highlight each item on a webpage**.
(Safari skips links when tabbing by default — a common surprise.)

Put the mouse away, then check:

- [ ] `Tab` reaches every link and control, in a logical order
- [ ] The focus ring is always visible and never hidden behind anything (2.4.7, 2.4.11)
- [ ] The skip link appears first and jumps to the content
- [ ] `Shift+Tab` goes backwards correctly
- [ ] Nothing traps focus

### 10.2 Screen reader (VoiceOver)

Toggle with `Cmd+F5`. `VO` means `Ctrl+Option`.

- [ ] `VO+U` opens the rotor: are the headings in a sensible outline?
- [ ] Landmarks list shows banner, navigation "Primary", main, contentinfo
- [ ] Links make sense out of context in the links list
- [ ] Current nav item is announced as "current page"
- [ ] Images: alt text conveys the point, decorative images are skipped
- [ ] Repeat key pages on an iPhone (Settings → Accessibility → VoiceOver)

### 10.3 Zoom, reflow, and text spacing

- [ ] Zoom to 200%: nothing is cut off or overlapping (1.4.4)
- [ ] Set the window to 1280px wide and zoom to 400%: content reflows into one column with
      no sideways scrolling (1.4.10)
- [ ] Apply a text-spacing bookmarklet (search "WCAG text spacing bookmarklet"): text
      doesn't clip or overlap (1.4.12)

      **On the live site the bookmarklet won't work.** It injects inline styles, and the
      CSP from 9.1 blocks them. That's the policy doing its job. Use a text-spacing
      browser extension instead (extensions aren't bound by the page's CSP), or run the
      check on `npm start`, which serves the site without headers.
- [ ] Set Safari's minimum font size larger: layout copes

### 10.4 Preferences

- [ ] Dark mode: everything readable, focus ring visible
- [ ] **Reduce motion** on (System Settings → Accessibility → Display): no page transitions
- [ ] **Increase contrast** on: still usable
- [ ] Windows High Contrast / forced colours, if you have access to a Windows machine:
      focus rings and links still visible

### 10.5 Content

- [ ] Every page has a unique, descriptive title
- [ ] Headings describe the section below them
- [ ] No instructions depend on shape, colour, or position ("click the red button")
- [ ] Language is plain; abbreviations are expanded on first use

---

## Part 11 — Adding a custom domain

Do this whenever you're ready. Nothing else in the site has to change.

**In this build** this part is deferred. The site stays on
`my-web-site.mpitfield.workers.dev` for now.

**Do**

1. Cloudflare dashboard → **Domain Registration → Register Domains**. Search, buy (at cost).
   Or, if you buy elsewhere, add the domain to Cloudflare and change its nameservers at
   your registrar.
2. **Workers & Pages → my-web-site → Settings → Domains & Routes → Add → Custom domain**.
   Add `example.com` and `www.example.com`.
3. Redirect `www` to the bare domain: **Rules → Redirect Rules**, using the "Redirect from
   WWW to root" template.
4. Update `site.json` `url`, the feed `base`, and `robots.txt`. Merge via PR.
5. Update the hostname in Web Analytics.

**Why**

- One canonical address avoids splitting search ranking and analytics between two.
- Cloudflare issues the HTTPS certificate automatically.
- Keep the `workers.dev` address working — preview URLs still use it.

---

## Part 12 — The everyday workflow

Once built, every change follows the same loop:

```bash
git switch main && git pull
```

```bash
git switch -c fix-typo-about
```

Edit, check locally with `npm start`, then:

```bash
git add . && git commit -m "fix: correct typo on about page"
```

```bash
git push -u origin HEAD && gh pr create --fill
```

1. CI runs; the Cloudflare preview URL appears.
2. Check the preview, ideally on your phone.
3. Squash and merge. Cloudflare deploys to production within a minute or two.

**Monthly:** merge Dependabot PRs. **Quarterly:** repeat the keyboard and VoiceOver checks
from Part 10.

**Before acting on any PR, check its state.** It may already be merged (`gh pr view <n>`).
In this build, a PR merged on the website was then "fixed" from the terminal, which
recreated its deleted branch on GitHub. Nothing on `main` changed, and the branch was
deleted again, but one `gh pr view` would have prevented it.

**Updating a PR branch:** to bring an open PR up to date with `main`, merge `main` into
it and push normally:

```bash
git switch my-branch && git merge origin/main && git push
```

Rebasing and force-pushing rewrites history the PR has already shown. The merge is
safer, and the squash merge flattens it anyway.

**Dependabot PRs that change `.github/workflows/`:** `gh pr merge` may be refused with
"refusing to allow an OAuth App to create or update workflow … without `workflow` scope".
Writing a workflow file needs an extra permission, and the CLI's login doesn't have it by
default. That's deliberate, because anything that can edit workflows can change what CI
runs. Two options:

- Merge those PRs on the GitHub website. This keeps the CLI unable to touch CI, which is
  the safer default.
- Grant the permission:

```bash
gh auth refresh -h github.com -s workflow
```

In this build, the refusal happened when a second workflow PR had to be combined with
one just merged. Once Dependabot rebased it, the CLI merge went through.

---

## Build record

What was actually done, in order. Commit IDs are on `main` and can be inspected with
`git show <id>`.

| Date | Part | Commit / PR | What changed from the guide |
|---|---|---|---|
| 2026-12-05 | 1 | — | Homebrew, Git, and gh were already installed. fnm added; Node 26 LTS installed through it (the Homebrew Node 26.8.1 was not an LTS build). Git identity switched to the GitHub `noreply` address. |
| 2026-12-05 | 2 | `54630a0` | `package.json` marked `private`, placeholder fields removed. Build failed on the missing layout, as expected. |
| 2026-12-05 | 3 | — | Public repo `mark-pitfield/my-web-site`. Ruleset created via the API; squash-only merging and auto-delete branches turned on. Direct push to `main` tested and refused. |
| 2026-12-05 | 4 | PR #1 → `6d6ad95` | As written. |
| 2026-12-05 | 5 | PR #2 → `ee7a75c` | Gutters changed from padding to margin so rules align with text. |
| 2026-12-05 | 6 | PR #3 → `94efa49` | Post layout added; feed excluded from sitemap; list titles resized and recoloured. |
| 2026-12-05 | — | PR #4 → `b9c415d` | Guide brought up to date with parts 1–6. |
| 2026-12-05 | 7 | PR #5 → `0bae8f7` | stylelint `value-keyword-case` relaxed for `--font-*`; token groups labelled; brand favicon added to reach Lighthouse 100. Required check `check` added to the ruleset. |
| 2026-12-05 | 7 | PR #7 → `602f3f3`, PR #8 → `8bf4062` | Dependabot: `checkout` and `setup-node` v4 → v7. #8 was refused from the CLI (`workflow` scope) until Dependabot rebased it. |
| 2026-12-05 | 8 | PR #6 → `4d65df6` | `wrangler.jsonc`; Wrangler install scripts left unapproved. Cloudflare connected; live at `my-web-site.mpitfield.workers.dev`. |
| 2026-12-05 | 8 | PR #9 → `a20344f` | Real URL in site data, feed, and robots; `previews: {}` added so PR preview builds work. |
| 2026-12-05 | 9 | PR #10 → `9990c5f` | Security headers and font caching, verified locally and live. Analytics (9.2) not done yet. |
| 2026-12-05 | 10 | — | Automated assist found no failures; one false alarm (reduced-motion timing). CSP blocks the text-spacing bookmarklet. VoiceOver and real-zoom checks remain. |
| 2026-12-05 | 11 | — | Deferred: staying on `workers.dev`. |
| 2026-12-05 | 12 | first-article PR | First real post, "Building this site", replaces the placeholder. Table styles added to `base.css`, with word breaks only on narrow screens. |

## Learning log

Two lines per part: what you did, and what surprised or broke. The second line is where
most of the learning is.

| Date | Part | What I did | What surprised me / what broke |
|---|---|---|---|
| | 1 | | |
| | 2 | | |
| | 3 | | |
| | 4 | | |
| | 5 | | |
| | 6 | | |
| | 7 | | |
| | 8 | | |
| | 9 | | |
| | 10 | | |
| | 11 | | |

---

## Glossary

| Term | Meaning |
|---|---|
| **Accessible name** | What a screen reader announces for an element — usually its text, `alt`, or `aria-label`. |
| **ARIA** | Attributes that add meaning HTML can't express. First rule of ARIA: use a native element instead if one exists. |
| **Cascade layers** | `@layer` — explicit precedence order for groups of CSS rules. |
| **CI** | Continuous integration — automated checks on every change. |
| **Container query** | A style rule based on an element's container size, not the viewport. |
| **CSP** | Content Security Policy — a header listing where the page may load resources from. |
| **Design token** | A named design decision (colour, spacing, size) stored as a variable. |
| **Edge** | A network of servers near visitors, rather than one central server. |
| **Landmark** | A page region (`header`, `nav`, `main`, `footer`) screen readers can jump to. |
| **Logical property** | Direction relative to text flow (`inline`/`block`) instead of physical (`left`/`top`). |
| **Progressive enhancement** | Build a baseline that works everywhere, then add features browsers can ignore if unsupported. |
| **Pull request (PR)** | A proposed set of changes, reviewed and checked before merging into `main`. |
| **Static site generator** | A tool that turns templates and content into plain HTML files at build time. |
| **WCAG 2.2 AA** | The Web Content Accessibility Guidelines, version 2.2, level AA — the usual legal and practical target. |

---

## Further reading

- WCAG 2.2, explained criterion by criterion: <https://www.w3.org/WAI/WCAG22/Understanding/>
- What's new in WCAG 2.2: <https://www.w3.org/WAI/standards-guidelines/wcag/new-in-22/>
- MDN Web Docs (HTML and CSS reference): <https://developer.mozilla.org/>
- Eleventy docs: <https://www.11ty.dev/docs/>
- Cloudflare Workers static assets: <https://developers.cloudflare.com/workers/static-assets/>
- Cloudflare Workers Builds (Git integration): <https://developers.cloudflare.com/workers/ci-cd/builds/>
- Baseline — which CSS features are safe to use: <https://web.dev/baseline>
- axe rule descriptions: <https://dequeuniversity.com/rules/axe/>
