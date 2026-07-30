import { instagramSelectors } from "../assets/selectors/instagram";
import { compileRegExp, extractTextContent, matchesAny } from "./shared/scanner";
import { createOverlay, removeAllOverlays, isRevealed, removeOverlay } from "./shared/overlay";
import { getPhrases, isEnabled, initializeStorage, onStorageChange } from "./shared/storage-sync";
import type { BlockedPhrase } from "./shared/types";

let currentPhrases: BlockedPhrase[] = [];
let currentEnabled = true;
let currentRegex: RegExp | null = null;
let observer: MutationObserver | null = null;

function updateRegExp(): void {
  currentRegex = compileRegExp(currentPhrases);
}

async function loadStateAndScan(): Promise<void> {
  await initializeStorage();
  currentPhrases = await getPhrases();
  currentEnabled = await isEnabled();
  updateRegExp();

  if (currentEnabled && currentRegex) {
    scanPage();
    startObserver();
  }
}

function scanPage(): void {
  if (!currentRegex || !currentEnabled) return;

  for (const selector of instagramSelectors.postSelectors) {
    const posts = document.querySelectorAll<HTMLElement>(selector);
    for (const post of posts) {
      processPost(post);
    }
  }
}

function processPost(post: HTMLElement): void {
  if (isRevealed(post)) return;

  const text = extractTextContent(post, instagramSelectors);
  if (!text) return;

  if (currentRegex && matchesAny(text, currentRegex)) {
    createOverlay(post);
  }
}

function scanNewNodes(mutations: MutationRecord[]): void {
  if (!currentRegex || !currentEnabled) return;

  const newPosts: HTMLElement[] = [];

  for (const mutation of mutations) {
    for (const node of mutation.addedNodes) {
      if (!(node instanceof HTMLElement)) continue;

      for (const selector of instagramSelectors.postSelectors) {
        if (node.matches(selector)) {
          newPosts.push(node as HTMLElement);
        }
        const matches = node.querySelectorAll<HTMLElement>(selector);
        matches.forEach((el) => newPosts.push(el));
      }
    }
  }

  for (const post of newPosts) {
    processPost(post);
  }
}

let debounceTimer: ReturnType<typeof setTimeout> | null = null;

function debouncedScan(): void {
  if (debounceTimer) clearTimeout(debounceTimer);
  debounceTimer = setTimeout(() => {
    scanPage();
  }, 200);
}

function startObserver(): void {
  if (observer) return;

  observer = new MutationObserver((mutations) => {
    scanNewNodes(mutations);
    debouncedScan();
  });

  observer.observe(document.body, {
    childList: true,
    subtree: true,
  });
}

function stopObserver(): void {
  if (observer) {
    observer.disconnect();
    observer = null;
  }
  if (debounceTimer) {
    clearTimeout(debounceTimer);
    debounceTimer = null;
  }
}

function handleStorageChange(phrases: BlockedPhrase[], enabled: boolean): void {
  currentPhrases = phrases;
  currentEnabled = enabled;
  updateRegExp();

  if (!enabled) {
    stopObserver();
    removeAllOverlays();
    return;
  }

  if (currentRegex) {
    removeAllOverlays();
    scanPage();
    startObserver();
  }
}

function handleRemovals(): void {
  if (!currentRegex || !currentEnabled) return;

  for (const selector of instagramSelectors.postSelectors) {
    const posts = document.querySelectorAll<HTMLElement>(selector);
    for (const post of posts) {
      if (!isRevealed(post) && !extractTextContent(post, instagramSelectors).match(currentRegex)) {
        removeOverlay(post);
      }
    }
  }
}

onStorageChange((phrases, enabled) => {
  const hadPhrases = currentPhrases.length > 0;
  handleStorageChange(phrases, enabled);

  if (!hadPhrases && phrases.length > 0) {
    scanPage();
    startObserver();
  } else if (hadPhrases && phrases.length === 0) {
    removeAllOverlays();
  } else {
    handleRemovals();
  }
});

loadStateAndScan();