import type { SiteSelectors } from "./types";

export const instagramSelectors: SiteSelectors = {
  postSelectors: [
    "article",
    '[role="button"] div div span[dir="auto"]',
  ],
  textContentSelectors: [
    "h1",
    'span[dir="auto"]',
    "a span",
  ],
  excludeSelectors: [
    "script",
    "style",
    "time",
  ],
};