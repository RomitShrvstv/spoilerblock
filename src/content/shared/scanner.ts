import type { BlockedPhrase } from "./types";
import type { SiteSelectors } from "../../assets/selectors/types";

export function compileRegExp(phrases: BlockedPhrase[]): RegExp | null {
  if (phrases.length === 0) return null;

  const patterns: string[] = [];

  for (const phrase of phrases) {
    patterns.push(escapeRegExp(phrase.text));
    for (const alias of phrase.aliases) {
      patterns.push(escapeRegExp(alias));
    }
  }

  return new RegExp(patterns.join("|"), "i");
}

export function matchesAny(text: string, regex: RegExp): boolean {
  return regex.test(text);
}

export function extractTextContent(
  element: HTMLElement,
  selectors?: SiteSelectors
): string {
  const clone = element.cloneNode(true) as HTMLElement;

  const removeSelectors = ["script", "style"];
  if (selectors) {
    removeSelectors.push(...selectors.excludeSelectors);
  }

  for (const sel of removeSelectors) {
    const nodes = clone.querySelectorAll(sel);
    nodes.forEach((node) => node.remove());
  }

  clone
    .querySelectorAll("[aria-hidden='true']")
    .forEach((el) => el.remove());

  return (clone.textContent ?? "").replace(/\s+/g, " ").trim();
}

export function findMatchingPhrase(
  text: string,
  phrases: BlockedPhrase[]
): string | null {
  for (const phrase of phrases) {
    const regex = new RegExp(escapeRegExp(phrase.text), "i");
    if (regex.test(text)) return phrase.text;

    for (const alias of phrase.aliases) {
      const aliasRegex = new RegExp(escapeRegExp(alias), "i");
      if (aliasRegex.test(text)) return phrase.text;
    }
  }
  return null;
}

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}