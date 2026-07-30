import type { SiteSelectors } from "./types";

export const instagramSelectors: SiteSelectors = {
  postSelectors: [
    'article[class]',
    'div[role="presentation"] > div > article',
    'section main > div > div > article',
    'div[data-scope="posts_grid"] article',
    'article:has(img)',
  ],
  textContentSelectors: [
    'span[class*="x1lliihq"]',
    'span[dir="auto"]',
    'h1',
    'h2',
    'div[class*="caption"]',
    'a span',
    'div[role="button"] span',
  ],
  excludeSelectors: [
    "script",
    "style",
    "time",
    "header",
    "nav",
    "svg",
    'span[class*="x1f6f8hn"]',
    'div[role="button"][aria-label]',
  ],
};