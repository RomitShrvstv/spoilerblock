import type { SiteSelectors } from "./types";

export const twitterSelectors: SiteSelectors = {
  postSelectors: [
    '[data-testid="tweet"]',
    '[data-testid="tweetText"]',
    'article[role="article"]',
  ],
  textContentSelectors: [
    '[data-testid="tweetText"]',
    '[data-testid="tweet"] [lang]',
  ],
  excludeSelectors: [
    "script",
    "style",
    '[aria-hidden="true"]',
  ],
};