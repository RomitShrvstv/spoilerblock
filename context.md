# SpoilerBlock — Project Context

## What Is SpoilerBlock?

SpoilerBlock is a Chrome extension that hides social media posts containing user-specified blocked phrases. When a post matches a blocked phrase, it gets covered by a "cat blanket" overlay — a fun image of a cat with a humorous phrase, reminding the user that they've been saved from a spoiler. The user can click to reveal the post if they choose.

## Core Product Decisions

### Browser & Platform
- Chrome extension only (v1)
- Manifest V3 (required for Chrome Web Store submissions)
- No incognito-specific handling — Chrome's default behavior applies
- No mobile/Firefox/Safari support in v1

### Supported Sites (v1)
- Twitter/X
- Reddit
- Instagram

### Content Detection
- Case-insensitive exact keyword matching on text within posts
- Users can add optional aliases per phrase (e.g., "House of the Dragon" with aliases "HOTD", "HotD")
- No fuzzy/semantic matching in v1
- Known gap: Posts with no or negligible text (memes, videos with no title) cannot be detected — accepted limitation

### Blocking Scope
- Phrases are blocked globally across all supported sites
- Blocking applies everywhere on a site: feed posts, comments, sidebars, stories — any text-containing element that matches site-specific selectors
- Global on/off toggle to enable or disable the entire extension

## Technical Architecture

### Tech Stack
- **Language**: TypeScript (strict mode)
- **Build**: Vite + @crxjs/vite-plugin
- **UI**: Vanilla HTML/CSS/JS (no framework) for popup
- **Animations**: CSS transitions and keyframes (no animation libraries)
- **Storage**: `chrome.storage.sync`
- **Manifest**: V3

### Content Scripts — Separate Per Site
Each supported site gets its own content script entry point:
- `src/content/twitter.ts`
- `src/content/reddit.ts`
- `src/content/instagram.ts`

Each imports from shared modules in `src/content/shared/`:
- `scanner.ts` — keyword matching logic (compiles phrases into a single RegExp)
- `overlay.ts` — cat blanket creation, positioning, animation, reveal logic
- `storage-sync.ts` — reads phrases from `chrome.storage.sync`, listens for changes
- `types.ts` — shared TypeScript interfaces

### Site-Specific Selectors
Each site has its own selector config in `src/assets/selectors/`:
- `twitter.ts` — selectors for tweets, timelines, etc.
- `reddit.ts` — selectors for posts, comments, etc.
- `instagram.ts` — selectors for feed posts, stories, etc.
- `types.ts` — shared selector interfaces (SiteSelectors)

Selectors use the most stable attributes available (`data-testid`, ARIA attributes) with fallback chains.

### Service Worker
- Minimal role: handles storage change events, coordinates optional permissions, relays messages between popup and content scripts
- Does NOT do DOM work, keyword matching, or overlay management
- Registers event listeners synchronously at the top level (Manifest V3 requirement)

### Popup
- Vanilla HTML/CSS/JS — no React/Preact/Svelte
- Two states:
  1. **Onboarding** (first install): "Don't want spoilers? Hit Agree." + Agree button + (i) icon with conditions on hover. Triggers `chrome.permissions.request()` for host permissions.
  2. **Normal**: On/off toggle → text input + add button → list of phrases with aliases → X to remove per phrase.

### Storage Schema
```json
{
  "spoilerblock_phrases": [
    {
      "id": "uuid-string",
      "text": "House of the Dragon",
      "aliases": ["HOTD", "HotD"],
      "createdAt": 1234567890
    }
  ],
  "spoilerblock_enabled": true,
  "spoilerblock_permissions_granted": false,
  "spoilerblock_version": 1
}
```

## Overlay (Cat Blanket) Specification

### What It Covers
- Only the specific post element that contains a blocked phrase. Nothing else on the page is obscured.
- The overlay is positioned absolutely over the post element, matching its exact width and height.

### Overlay Layout
1. **Funny phrase** (top) — randomly selected from bundled list of 10-15 phrases
2. **Cat image** (center) — randomly selected from 5-6 bundled cat images
3. **"Click to Reveal" button** (bottom)

### Animation & Interaction
- Overlay appears with a CSS fade-in animation
- On click of "Click to Reveal":
  1. Cat image transitions to sad cat image (CSS transition)
  2. 1 second delay
  3. Overlay is removed, post becomes visible
- Revealed posts stay revealed for that page session (tracked in content script `Set`)
- Page refresh re-blocks all matching posts

### Overlay Positioning
- `position: absolute` over the target post element
- Uses `ResizeObserver` to track post element size changes and keep overlay dimensions in sync
- `z-index` higher than site elements but not interfering with browser UI
- Overlay does not block page navigation, scrolling, or keyboard shortcuts

### Assets
- 5-6 cat images bundled in `public/images/cats/`
- 1 sad cat image bundled in `public/images/cats/`
- 10-15 funny phrases hardcoded in `src/assets/phrases.ts`
- No network calls for assets — everything is bundled

## Detection & Reactivity

### MutationObserver with Debouncing
- Content scripts use `MutationObserver` to detect new posts loaded via infinite scroll or dynamic page updates
- Observer callback is debounced (150-300ms) to batch rapid DOM changes into a single scan pass
- Initial scan runs on content script load to cover existing posts

### Reactive Phrase Updates
- Content scripts listen to `chrome.storage.onChanged` events
- When a phrase is **added**: recompile RegExp → rescan visible posts → add overlays where matches are found
- When a phrase is **removed**: recompile RegExp → rescan visible posts → remove overlays from posts that no longer match any blocked phrase
- When extension is **toggled off**: remove all overlays, disconnect observers
- When extension is **toggled on**: reconnect observers, rescan and overlay as needed

### Keyword Matching
- All blocked phrases (text + aliases) are compiled into a single case-insensitive RegExp
- Only text content of elements matching site-specific selectors is scanned
- `<script>`, `<style>`, and hidden elements are excluded from scanning

## Permissions Model

### Declared Permissions
- `"storage"` — required for `chrome.storage.sync`
- `"scripting"` — for optional dynamic content script injection if needed

### Optional Host Permissions
- `*://twitter.com/*`, `*://x.com/*`, `*://reddit.com/*`, `*://instagram.com/*`
- Requested at runtime via `chrome.permissions.request()` when user clicks "Agree" in onboarding
- Not requested at install time — avoids scary permission warnings

### No Other Permissions
- No `<all_urls>`, no `tabs`, no `webRequest`, no `history`, no `bookmarks`
- The extension has zero network dependency — no analytics, no external API calls

## Project Structure

```
spoilerblock/
├── public/
│   manifest.json
│   images/
│     cats/
│       cat-1.png through cat-6.png
│       sad-cat.png
│     icons/
│       icon-16.png
│       icon-32.png
│       icon-48.png
│       icon-128.png
├── src/
│   popup/
│     popup.html
│     popup.ts
│     popup.css
│   content/
│     shared/
│       scanner.ts
│       overlay.ts
│       storage-sync.ts
│       types.ts
│     twitter.ts
│     reddit.ts
│     instagram.ts
│   background/
│     service-worker.ts
│   assets/
│     phrases.ts
│     selectors/
│       twitter.ts
│       reddit.ts
│       instagram.ts
│       types.ts
├── package.json
├── vite.config.ts
├── tsconfig.json
├── RULES.md
├── context.md
```

## Deployment

- Dev only for v1 — no Chrome Web Store submission
- Load unpacked extension via `chrome://extensions` for testing
- Build via `npm run build` (Vite production build)
- Dev mode via `npm run dev` (Vite dev server with HMR)