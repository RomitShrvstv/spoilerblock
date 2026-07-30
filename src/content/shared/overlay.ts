import { PHRASES } from "../../assets/phrases";
import type { OverlayState } from "./types";

const OVERLAY_DATA_ATTRIBUTE = "data-spoilerblock-overlay";

const OVERLAY_CLASS = "spoilerblock-overlay";
const OVERLAY_STYLES_ID = "spoilerblock-overlay-styles";

const CAT_IMAGES = [
  chrome.runtime.getURL("public/images/cats/cat-1.gif"),
  chrome.runtime.getURL("public/images/cats/cat-2.gif"),
  chrome.runtime.getURL("public/images/cats/cat-3.gif"),
  chrome.runtime.getURL("public/images/cats/cat-4.gif"),
  chrome.runtime.getURL("public/images/cats/cat-5.gif"),
  chrome.runtime.getURL("public/images/cats/cat-6.gif"),
];

const SAD_CAT_IMAGE = chrome.runtime.getURL("public/images/cats/sad-cat.gif");

const revealedPosts = new WeakSet<HTMLElement>();
const activeOverlays = new Map<HTMLElement, OverlayState>();

function getRandomPhrase(): string {
  return PHRASES[Math.floor(Math.random() * PHRASES.length)];
}

function getRandomCat(): string {
  return CAT_IMAGES[Math.floor(Math.random() * CAT_IMAGES.length)];
}

function injectOverlayStyles(): void {
  if (document.getElementById(OVERLAY_STYLES_ID)) return;

  const style = document.createElement("style");
  style.id = OVERLAY_STYLES_ID;
  style.textContent = `
    .${OVERLAY_CLASS} {
      position: absolute;
      top: 0;
      left: 0;
      width: 100%;
      height: 100%;
      z-index: 9999;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      background: rgba(255, 255, 255, 0.97);
      border-radius: 12px;
      padding: 20px;
      box-sizing: border-box;
      animation: spoilerblock-fade-in 0.3s ease-out;
      cursor: default;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      overflow: hidden;
      pointer-events: auto;
    }

    .${OVERLAY_CLASS}-phrase {
      font-size: 16px;
      font-weight: 600;
      color: #333;
      text-align: center;
      margin-bottom: 12px;
      line-height: 1.4;
    }

    .${OVERLAY_CLASS}-cat {
      max-width: 140px;
      max-height: 140px;
      width: auto;
      height: auto;
      object-fit: contain;
      border-radius: 12px;
      margin-bottom: 12px;
      transition: all 0.4s ease;
      flex-shrink: 0;
    }

    .${OVERLAY_CLASS}-cat.sad {
      opacity: 0.6;
      transform: scale(0.85);
      filter: grayscale(50%);
    }

    .${OVERLAY_CLASS}-reveal-btn {
      background: #1da1f2;
      color: white;
      border: none;
      padding: 10px 24px;
      border-radius: 20px;
      font-size: 14px;
      font-weight: 600;
      cursor: pointer;
      transition: background 0.2s ease;
    }

    .${OVERLAY_CLASS}-reveal-btn:hover {
      background: #0d8ddb;
    }

    @keyframes spoilerblock-fade-in {
      from {
        opacity: 0;
        transform: scale(0.95);
      }
      to {
        opacity: 1;
        transform: scale(1);
      }
    }
  `;
  document.head.appendChild(style);
}

function ensurePositioned(element: HTMLElement): void {
  const computedStyle = window.getComputedStyle(element);
  if (computedStyle.position === "static") {
    element.style.position = "relative";
  }
}

export function createOverlay(postElement: HTMLElement): HTMLElement | null {
  if (revealedPosts.has(postElement)) return null;

  const existing = postElement.querySelector(`[${OVERLAY_DATA_ATTRIBUTE}]`);
  if (existing) return existing as HTMLElement;

  injectOverlayStyles();
  ensurePositioned(postElement);

  const overlay = document.createElement("div");
  overlay.className = OVERLAY_CLASS;
  overlay.setAttribute(OVERLAY_DATA_ATTRIBUTE, "true");

  const phraseEl = document.createElement("div");
  phraseEl.className = `${OVERLAY_CLASS}-phrase`;
  phraseEl.textContent = getRandomPhrase();

  const catImg = document.createElement("img");
  catImg.className = `${OVERLAY_CLASS}-cat`;
  catImg.src = getRandomCat();
  catImg.alt = "Cat protecting you from spoilers";
  catImg.draggable = false;

  const revealBtn = document.createElement("button");
  revealBtn.className = `${OVERLAY_CLASS}-reveal-btn`;
  revealBtn.textContent = "Click to Reveal";

  revealBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    e.preventDefault();
    revealOverlay(postElement);
  });

  overlay.appendChild(phraseEl);
  overlay.appendChild(catImg);
  overlay.appendChild(revealBtn);

  postElement.appendChild(overlay);

  const resizeObserver = new ResizeObserver(() => {
    overlay.style.width = `${postElement.offsetWidth}px`;
    overlay.style.height = `${postElement.offsetHeight}px`;
  });
  resizeObserver.observe(postElement);

  overlay.style.width = `${postElement.offsetWidth}px`;
  overlay.style.height = `${postElement.offsetHeight}px`;

  activeOverlays.set(postElement, {
    postElement,
    overlayElement: overlay,
    matchedPhrase: "",
    resizeObserver,
  });

  return overlay;
}

export function revealOverlay(postElement: HTMLElement): void {
  const state = activeOverlays.get(postElement);
  if (!state) return;

  const catImg = state.overlayElement.querySelector(`.${OVERLAY_CLASS}-cat`) as HTMLImageElement | null;
  const revealBtn = state.overlayElement.querySelector(`.${OVERLAY_CLASS}-reveal-btn`) as HTMLButtonElement | null;

  if (catImg) {
    catImg.src = SAD_CAT_IMAGE;
    catImg.classList.add("sad");
  }

  if (revealBtn) {
    revealBtn.textContent = "Revealing...";
    revealBtn.disabled = true;
  }

  setTimeout(() => {
    removeOverlay(postElement);
    revealedPosts.add(postElement);
  }, 1000);
}

export function removeOverlay(postElement: HTMLElement): void {
  const state = activeOverlays.get(postElement);
  if (!state) return;

  state.resizeObserver.disconnect();
  state.overlayElement.remove();
  activeOverlays.delete(postElement);
}

export function removeAllOverlays(): void {
  for (const state of activeOverlays.values()) {
    state.resizeObserver.disconnect();
    state.overlayElement.remove();
  }
  activeOverlays.clear();
}

export function isRevealed(postElement: HTMLElement): boolean {
  return revealedPosts.has(postElement);
}

export function hasOverlay(postElement: HTMLElement): boolean {
  return activeOverlays.has(postElement);
}