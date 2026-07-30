import {
  getPhrases,
  addPhrase,
  removePhrase,
  isEnabled,
  setEnabled,
  isPermissionsGranted,
  setPermissionsGranted,
  initializeStorage,
} from "../content/shared/storage-sync";
import type { BlockedPhrase } from "../content/shared/types";

const app = document.getElementById("app") as HTMLElement;

async function init(): Promise<void> {
  await initializeStorage();
  const permissionsGranted = await isPermissionsGranted();

  if (permissionsGranted) {
    renderNormal();
  } else {
    renderOnboarding();
  }
}

function renderOnboarding(): void {
  app.innerHTML = "";

  const container = document.createElement("div");
  container.className = "onboarding";

  const title = document.createElement("h1");
  title.textContent = "SpoilerBlock";

  const subtitle = document.createElement("p");
  subtitle.textContent = "Don't want spoilers? Hit Agree.";

  const agreeBtn = document.createElement("button");
  agreeBtn.className = "agree-btn";
  agreeBtn.textContent = "Agree";
  agreeBtn.addEventListener("click", handleAgree);

  const infoIcon = document.createElement("span");
  infoIcon.className = "info-icon";
  infoIcon.textContent = "i";

  const tooltip = document.createElement("span");
  tooltip.className = "tooltip";
  tooltip.textContent =
    "SpoilerBlock needs access to Twitter/X, Reddit, and Instagram to block spoiler posts. Your phrase data stays local and is synced across your Chrome instances. No data is sent to any server.";
  infoIcon.appendChild(tooltip);

  container.appendChild(title);
  container.appendChild(subtitle);
  container.appendChild(agreeBtn);
  container.appendChild(infoIcon);
  app.appendChild(container);
}

async function handleAgree(): Promise<void> {
  try {
    const response = await chrome.runtime.sendMessage({
      type: "REQUEST_HOST_PERMISSIONS",
    });

    if (response?.granted) {
      await setPermissionsGranted(true);
      renderNormal();
    }
  } catch {
    const granted = await chrome.permissions.request({
      origins: [
        "*://*.twitter.com/*",
        "*://*.x.com/*",
        "*://*.reddit.com/*",
        "*://*.instagram.com/*",
      ],
    });

    if (granted) {
      await setPermissionsGranted(true);
      renderNormal();
    }
  }
}

async function renderNormal(): Promise<void> {
  const phrases = await getPhrases();
  const enabled = await isEnabled();

  app.innerHTML = "";

  const container = document.createElement("div");

  const header = document.createElement("div");
  header.className = "header";

  const heading = document.createElement("h1");
  heading.textContent = "SpoilerBlock";

  const toggleContainer = document.createElement("div");
  toggleContainer.className = "toggle-container";

  const toggleLabel = document.createElement("span");
  toggleLabel.className = "toggle-label";
  toggleLabel.textContent = enabled ? "On" : "Off";

  const toggle = document.createElement("div");
  toggle.className = `toggle ${enabled ? "active" : ""}`;
  toggle.innerHTML = '<div class="toggle-knob"></div>';
  toggle.addEventListener("click", handleToggle);

  toggleContainer.appendChild(toggleLabel);
  toggleContainer.appendChild(toggle);
  header.appendChild(heading);
  header.appendChild(toggleContainer);
  container.appendChild(header);

  const addPhraseSection = document.createElement("div");
  addPhraseSection.className = "add-phrase";

  const phraseInput = document.createElement("input");
  phraseInput.type = "text";
  phraseInput.placeholder = "Enter a phrase to block...";
  phraseInput.id = "phrase-input";

  const addBtn = document.createElement("button");
  addBtn.textContent = "Add";
  addBtn.id = "add-btn";
  addBtn.addEventListener("click", handleAddPhrase);
  addBtn.disabled = true;

  phraseInput.addEventListener("input", () => {
    addBtn.disabled = phraseInput.value.trim().length === 0;
  });

  phraseInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && phraseInput.value.trim().length > 0) {
      handleAddPhrase();
    }
  });

  addPhraseSection.appendChild(phraseInput);
  addPhraseSection.appendChild(addBtn);
  container.appendChild(addPhraseSection);

  const aliasesSection = document.createElement("div");
  aliasesSection.className = "aliases-section";

  const aliasLabel = document.createElement("label");
  aliasLabel.textContent = "Aliases (optional)";
  aliasLabel.setAttribute("for", "alias-input");

  const aliasInput = document.createElement("input");
  aliasInput.type = "text";
  aliasInput.id = "alias-input";
  aliasInput.placeholder = 'e.g., "HOTD, HotD"';

  const aliasHint = document.createElement("div");
  aliasHint.className = "alias-hint";
  aliasHint.textContent = "Comma-separated aliases for this phrase";

  aliasesSection.appendChild(aliasLabel);
  aliasesSection.appendChild(aliasInput);
  aliasesSection.appendChild(aliasHint);
  container.appendChild(aliasesSection);

  const phraseList = document.createElement("ul");
  phraseList.className = "phrase-list";

  if (phrases.length === 0) {
    const emptyState = document.createElement("div");
    emptyState.className = "empty-state";
    emptyState.textContent = "No blocked phrases yet. Add one above!";
    container.appendChild(emptyState);
  } else {
    for (const phrase of phrases) {
      const item = createPhraseItem(phrase);
      phraseList.appendChild(item);
    }
  }

  container.appendChild(phraseList);
  app.appendChild(container);

  phraseInput.focus();
}

function createPhraseItem(phrase: BlockedPhrase): HTMLLIElement {
  const item = document.createElement("li");
  item.className = "phrase-item";

  const textContainer = document.createElement("div");

  const textEl = document.createElement("div");
  textEl.className = "phrase-text";
  textEl.textContent = phrase.text;

  textContainer.appendChild(textEl);

  if (phrase.aliases.length > 0) {
    const aliasesEl = document.createElement("div");
    aliasesEl.className = "phrase-aliases";
    aliasesEl.textContent = `Aliases: ${phrase.aliases.join(", ")}`;
    textContainer.appendChild(aliasesEl);
  }

  const removeBtn = document.createElement("button");
  removeBtn.className = "remove-btn";
  removeBtn.textContent = "×";
  removeBtn.title = "Remove";
  removeBtn.addEventListener("click", () => handleRemovePhrase(phrase.id));

  item.appendChild(textContainer);
  item.appendChild(removeBtn);
  return item;
}

async function handleAddPhrase(): Promise<void> {
  const phraseInput = document.getElementById("phrase-input") as HTMLInputElement;
  const aliasInput = document.getElementById("alias-input") as HTMLInputElement;

  const text = phraseInput.value.trim();
  if (!text) return;

  const aliases = aliasInput.value
    .split(",")
    .map((a) => a.trim())
    .filter((a) => a.length > 0);

  try {
    await addPhrase(text, aliases);
    renderNormal();
  } catch (err) {
    const errorMsg = document.createElement("div");
    errorMsg.className = "error-msg";
    errorMsg.textContent = "Could not save phrase. Storage may be full.";
    const addBtn = document.getElementById("add-btn");
    addBtn?.parentElement?.appendChild(errorMsg);
    setTimeout(() => errorMsg.remove(), 3000);
  }
}

async function handleRemovePhrase(id: string): Promise<void> {
  await removePhrase(id);
  renderNormal();
}

async function handleToggle(): Promise<void> {
  const current = await isEnabled();
  await setEnabled(!current);
  renderNormal();
}

init();