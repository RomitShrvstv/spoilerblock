import type { SiteSelectors } from "./types";

export const twitterSelectors: SiteSelectors = {
  postSelectors: [
    '[data-testid="tweet"]',
    'article[data-testid="tweet"]',
    'div[data-testid="cellInnerDiv"] article',
    'article[role="article"]',
    '[data-testid="tweet"] + div',
  ],
  textContentSelectors: [
    '[data-testid="tweetText"]',
    '[data-testid="tweet"] [lang]',
    '[data-testid="tweet"] div[dir="auto"]',
    'article div[dir="auto"]',
  ],
  excludeSelectors: [
    "script",
    "style",
    '[aria-hidden="true"]',
    '[data-testid="tweetButton"]',
    'div[role="button"]',
  ],
};