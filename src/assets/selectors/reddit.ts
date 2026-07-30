import type { SiteSelectors } from "./types";

export const redditSelectors: SiteSelectors = {
  postSelectors: [
    '[data-testid="post-container"]',
    ".Post",
    '[id^="t3_"]',
    ".Comment",
  ],
  textContentSelectors: [
    '[data-testid="post-title"]',
    "h3",
    ".md",
    '[data-testid="post-container"] p',
  ],
  excludeSelectors: [
    "script",
    "style",
    ".expando-button",
  ],
};