import type { SiteSelectors } from "./types";

export const redditSelectors: SiteSelectors = {
  postSelectors: [
    '[data-testid="post-container"]',
    "shreddit-post",
    "shreddit-comment",
    ".Post",
    '[id^="t3_"]',
    "[thing-id]",
    'div[data-sc="faceplate"]',
    'article[data-testid="post"]',
    "div:has(> shreddit-post)",
    "div:has(> [data-testid='post-container'])",
  ],
  textContentSelectors: [
    '[data-testid="post-title"]',
    "h1",
    "h2",
    "h3",
    '[data-testid="post-container"] [data-adclicklocation="title"]',
    "shreddit-post h1",
    "shreddit-post h2",
    "shreddit-post h3",
    ".md",
    '[data-testid="post-container"] p',
    "shreddit-comment .md",
    "div[data-testid='post-text']",
    '[slot="title"]',
    '[slot="text-body"]',
  ],
  excludeSelectors: [
    "script",
    "style",
    ".expando-button",
    "shreddit-aside",
    '[data-testid="post-media-wrapper"]',
  ],
};