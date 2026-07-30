# SpoilerBlock — Development Rules & Best Practices

## Architecture Rules

### CR-001: Manifest V3 Only
- Use Manifest V3 exclusively. Manifest V2 is deprecated and no longer accepted by the Chrome Web Store.
- Background scripts are replaced by service workers. No persistent background pages.
- The `"background"` field must use `"service_worker"`, not `"scripts"`.
- If using ES modules in the service worker, set `"type": "module"` in the background manifest entry.

### CR-002: Service Worker Constraints
- Service workers are ephemeral — they can be terminated at any time by Chrome.
- Never store application state in global variables within the service worker. Use `chrome.storage` as the source of truth.
- Register all event listeners synchronously at the top level of the service worker. Never register listeners inside async callbacks or promise chains.
- Never use `setTimeout` or `setInterval` in the service worker — use `chrome.alarms` API instead.
- Never use `XMLHttpRequest` — use `fetch()` instead.
- Minimize service worker responsibilities. It should coordinate, not compute.

### CR-003: Content Script Isolation
- Content scripts run in an isolated world — they share the page's DOM but not its JavaScript scope.
- Content scripts cannot access page JS variables, and page JS cannot access content script variables.
- Content scripts can directly access: `chrome.i18n`, `chrome.storage`, `chrome.runtime.connect()`, `chrome.runtime.getManifest()`, `chrome.runtime.getURL()`, `chrome.runtime.id`, `chrome.runtime.onConnect`, `chrome.runtime.onMessage`, `chrome.runtime.sendMessage()`.
- All other Chrome APIs must be accessed by message-passing to the service worker.

### CR-004: Content Script Injection
- For SpoilerBlock, content scripts are injected via the manifest's `content_scripts` array with match patterns for supported sites (twitter.com, x.com, reddit.com, instagram.com).
- Set `"run_at": "document_idle"` (the default) so content scripts execute after the DOM is fully loaded.
- Never use `document.write()` or `innerHTML` with unsanitized data — use `document.createElement()` and `innerText`/`textContent` to prevent XSS.

### CR-005: Separate Content Scripts Per Site
- Each supported site (Twitter/X, Reddit, Instagram) gets its own content script entry point because DOM structures differ significantly.
- Shared logic (scanner, overlay, storage helpers) lives in shared modules imported by each site script.
- Never use conditional logic like `if (isTwitter) { ... } else if (isReddit) { ... }` in a single script.

### CR-006: Minimal Service Worker Role
- The service worker's primary role is: handling storage change events, managing optional permission requests, and coordinating between popup and content scripts.
- All DOM manipulation and keyword scanning happens in content scripts.
- All phrase data flows from `chrome.storage.sync` → content script. Content scripts load on init and listen for storage changes. No need to message the service worker for phrase data.

### CR-007: Communication Patterns
- Popup ↔ Service Worker: `chrome.runtime.sendMessage()` / `chrome.runtime.onMessage`
- Content Script ↔ Service Worker: `chrome.runtime.sendMessage()` / `chrome.runtime.onMessage`
- Popup ↔ Content Script: Must relay through service worker or use `chrome.tabs.sendMessage()`
- Always validate `sender.id` in message handlers. Treat content script messages as potentially compromised (hostile web page could inject messages).
- Never pass sensitive data (extension internals, user data from other sites) to content scripts.

## Security Rules

### CR-008: Least Privilege Permissions
- Only declare permissions the extension actively uses.
- Required in `permissions`: `"storage"`, `"scripting"` (for optional dynamic injection if needed).
- Use `optional_host_permissions` for site access (twitter.com, x.com, reddit.com, instagram.com) — requested at runtime, not at install.
- Never use `<all_urls>` in host permissions. Scope to only the specific sites we support.
- Minimize `web_accessible_resources` — only declare cat images and overlay CSS that must be accessed from page context. Scope them to specific match patterns.

### CR-009: Content Security Policy
- Set an explicit CSP in the manifest:
  ```json
  "content_security_policy": {
    "extension_pages": "script-src 'self'; object-src 'self'"
  }
  ```
- Never use `eval()`, `new Function()`, or inline event handlers.
- Never load scripts from external URLs — all executable code must be bundled with the extension (Manifest V3 requirement).
- Never concatenate untrusted strings into `innerHTML`. Use `textContent` or `innerText` for dynamic content.

### CR-010: Sanitize All Input
- Phrases entered by users are stored in `chrome.storage.sync` and injected into DOM overlays. Sanitize before rendering.
- Never insert user-supplied text into `innerHTML` without escaping.
- Use `textContent` for inserting blocked phrase text into overlay elements.
- When reading text content from page DOM elements for matching, do not execute or evaluate it — only compare as strings.

### CR-011: No Remote Code
- Manifest V3 forbids remotely hosted code. All JavaScript must be included in the extension package.
- No fetching of scripts, no dynamic `import()` from external URLs, no eval'd JSONP responses.
- Cat images and phrase strings are bundled assets, not fetched from APIs.

## Performance Rules

### CR-012: Debounce DOM Observations
- Social media sites mutate the DOM constantly (animations, hover effects, lazy loading, live updates).
- Use MutationObserver with debouncing (e.g., 150-300ms) to batch DOM changes into a single scan pass.
- Never scan the entire DOM on every single mutation — that kills scroll performance.

### CR-013: Efficient Keyword Matching
- Compile blocked phrases into a single RegExp on load and on phrase list change. Do not iterate each phrase separately for every post.
- Matching must be case-insensitive.
- Alias phrases are matched with the same compiled RegExp.
- Only scan text content of post elements identified by site-specific selectors. Do not scan `<script>`, `<style>`, or hidden elements.

### CR-014: ResizeObserver for Overlays
- Use `ResizeObserver` to track underlying post element size changes and keep overlay dimensions in sync.
- Disconnect `ResizeObserver` when overlay is removed to prevent memory leaks.
- Disconnect `MutationObserver` when extension is disabled or tab is navigated away.

### CR-015: Minimize Content Script Footprint
- Content scripts inject into every page load on supported sites. Keep bundle size minimal.
- Do not import heavy libraries into content scripts. Shared utility modules should be lightweight.
- Use tree-shaking capable imports — only import what each site script needs.

### CR-016: Content Script Run Timing
- Set `run_at: "document_idle"` in manifest for content scripts.
- On initial load, scan existing DOM elements after the content script initializes.
- Set up MutationObserver immediately after initial scan.
- Use `chrome.storage.onChanged` listener to reactively update phrase list without re-querying storage.

## Storage Rules

### CR-017: Use chrome.storage.sync
- Use `chrome.storage.sync` for phrase list and extension on/off state. This syncs across all Chrome instances where the user is signed in.
- Do not use `localStorage` — it is inaccessible from service workers and does not sync.
- Do not use `chrome.storage.local` for data that should follow the user across devices.
- `chrome.storage.sync` has a 100KB quota limit (QUOTA_BYTES) and a 8KB per item limit (QUOTA_BYTES_PER_ITEM). For a list of phrases with aliases, this is more than sufficient.

### CR-018: Storage Data Schema
- Store data with clear, versioned keys for forward compatibility:
  ```json
  {
    "spoilerblock_phrases": [
      { "id": "uuid", "text": "House of the Dragon", "aliases": ["HOTD", "HotD"], "createdAt": 1234567890 }
    ],
    "spoilerblock_enabled": true,
    "spoilerblock_permissions_granted": false,
    "spoilerblock_version": 1
  }
  ```
- Always include a version key for future migration support.
- Use UUIDs for phrase IDs to avoid collisions and enable stable overlay referencing.

### CR-019: Handle Storage Quota Errors
- Wrap `chrome.storage.sync.set()` calls in try/catch.
- If `QUOTA_BYTES` or `QUOTA_BYTES_PER_ITEM` is exceeded, surface a user-friendly error in the popup ("Phrase list is too long. Remove some phrases and try again.").
- Never silently fail on storage errors.

## Code Quality Rules

### CR-020: TypeScript Strict Mode
- Use TypeScript with `strict: true` in `tsconfig.json`.
- All function parameters and return types must be explicitly typed.
- Use `unknown` over `any`. Never use `any` unless absolutely unavoidable and add a `// @ts-expect-error` comment explaining why.
- Use Chrome's official `@types/chrome` type definitions.

### CR-021: No Comments in Code
- Code should be self-documenting through clear naming and structure.
- Do not add comments unless explicitly requested.
- Type signatures and function names serve as documentation.

### CR-022: Error Handling
- All async code must have proper error handling (try/catch or `.catch()`).
- Never swallow errors silently. At minimum, `console.error()` in development.
- Content scripts must gracefully handle missing DOM elements (site layout changes). Use optional chaining and null checks.
- Service worker message handlers must validate message format before processing.

### CR-023: Build Tool Setup (Vite + crxjs)
- Use Vite as the build tool with `@crxjs/vite-plugin` for Chrome extension development.
- Configure `vite.config.ts` with the manifest path pointing to `public/manifest.json`.
- Use TypeScript for all source files.
- Content scripts must be configured in the manifest's `content_scripts` array — crxjs handles bundling them.
- Each site-specific content script must be a separate entry point in the manifest.

### CR-024: File Organization
```
spoilerblock/
├── public/
│   manifest.json
│   images/
│     cats/          (bundled cat images 1-6)
│     icons/         (extension icons 16, 32, 48, 128)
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
```

## UX Rules

### CR-025: Onboarding Flow
- On first install, the popup shows the onboarding screen: "Don't want spoilers? Hit Agree." with an Agree button and an info (i) icon that shows conditions on hover.
- Clicking "Agree" triggers `chrome.permissions.request()` for host permissions on supported sites.
- Once permissions are granted, the popup switches to the normal UI.
- Store `spoilerblock_permissions_granted` flag in storage so we know to skip onboarding on subsequent opens.

### CR-026: Popup UI
- Use vanilla HTML/CSS/JS — no framework.
- Popup layout: global on/off toggle at top → text input with add button → list of blocked phrases with remove (X) buttons → optional alias input per phrase.
- Phrases should be displayed with their aliases (if any).
- Keep popup width under 350px for consistent display.
- Ensure popup is responsive and scrolls if the phrase list is long.

### CR-027: Overlay Design
- The overlay must exactly cover the post element (`position: absolute`, matching width/height).
- It must use `z-index` higher than any site element but not interfere with browser UI.
- Layout: funny phrase (top) → cat image (center) → "Click to Reveal" button (bottom).
- Use bundled cat images (5-6), randomly selected per overlay.
- Use bundled funny phrases (10-15), randomly selected per overlay.
- CSS animations for overlay appearance (fade in) and reveal transition (cat turns sad, 1 second delay, then remove overlay).
- The overlay must not block page navigation, scrolling, or keyboard shortcuts.

### CR-028: Overlay Interaction
- Click "Click to Reveal" → cat image transitions to sad cat → 1 second timeout → overlay removed, post visible.
- Revealed posts stay revealed for that page session (until page refresh).
- Use a `Set` of revealed post element references in the content script to track which posts have been revealed.
- When a phrase is removed from the blocked list, immediately rescan and remove overlays from posts that no longer match any blocked phrase.

### CR-029: Reactive Updates
- When a phrase is added: content script receives `chrome.storage.onChanged` event → recompiles RegExp → rescans visible posts → adds overlays where matches found.
- When a phrase is removed: content script receives `chrome.storage.onChanged` event → recompiles RegExp → rescans visible posts → removes overlays from posts that no longer match.
- When the extension is toggled off: remove all overlays, disconnect observers.
- When the extension is toggled on: re-scan and add overlays as needed.

## Testing Rules

### CR-030: Manual Testing Protocol
- Test on each supported site: Twitter/X, Reddit, Instagram.
- Test scenarios: adding a phrase, removing a phrase, revealing a blocked post, toggling extension on/off, scrolling through infinite feed.
- Test with phrases that appear in post text, usernames, and metadata.
- Test with alias phrases.
- Test onboarding flow from fresh install.
- Test after site DOM changes (selectors still valid).

### CR-031: Automated Testing
- Write unit tests for scanner (keyword matching logic), overlay creation, and storage helpers.
- Use Vitest for testing (matches Vite ecosystem).
- Do not write unit tests for DOM-dependent logic that requires a specific site layout — test those manually.
- Test content script shared modules in isolation using jsdom or similar.

## Maintenance Rules

### CR-032: Selector Maintenance
- Site-specific CSS selectors will break when sites update their UI. This is expected and standard for browser extensions.
- Monitor site changes and update selectors promptly.
- Keep selectors in dedicated, isolated files (`src/assets/selectors/`) for easy updates.
- Use the most stable selectors available: prefer `data-testid` attributes and `aria-*` attributes over class names (which change frequently with CSS-in-JS frameworks).
- As a fallback chain, specify multiple selectors per element type (primary → fallback → last resort).

### CR-033: Version Bumping
- Follow semver: MAJOR.MINOR.PATCH.
- PATCH: selector fixes, bug fixes, minor improvements.
- MINOR: new supported sites, new features.
- MAJOR: breaking changes to storage schema, overlay format, or permissions model.

### CR-034: No External Network Calls
- The extension must work 100% offline. No analytics, no external API calls, no remote configuration fetching.
- All assets (cat images, phrases, code) are bundled with the extension.
- Never add `host_permissions` for API endpoints. The extension has zero network dependency.