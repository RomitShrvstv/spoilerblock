import { BlockedPhrase, StorageData } from "./types";
import { STORAGE_KEYS, DEFAULT_STORAGE_DATA } from "./types";

function generateId(): string {
  return crypto.randomUUID();
}

export async function getPhrases(): Promise<BlockedPhrase[]> {
  const result = await chrome.storage.sync.get(STORAGE_KEYS.PHRASES);
  return (result[STORAGE_KEYS.PHRASES] as BlockedPhrase[]) ?? [];
}

export async function addPhrase(text: string, aliases: string[] = []): Promise<BlockedPhrase> {
  const phrases = await getPhrases();
  const newPhrase: BlockedPhrase = {
    id: generateId(),
    text,
    aliases,
    createdAt: Date.now(),
  };
  phrases.push(newPhrase);
  await chrome.storage.sync.set({ [STORAGE_KEYS.PHRASES]: phrases });
  return newPhrase;
}

export async function removePhrase(id: string): Promise<void> {
  const phrases = await getPhrases();
  const filtered = phrases.filter((p) => p.id !== id);
  await chrome.storage.sync.set({ [STORAGE_KEYS.PHRASES]: filtered });
}

export async function isEnabled(): Promise<boolean> {
  const result = await chrome.storage.sync.get(STORAGE_KEYS.ENABLED);
  return (result[STORAGE_KEYS.ENABLED] as boolean) ?? true;
}

export async function setEnabled(enabled: boolean): Promise<void> {
  await chrome.storage.sync.set({ [STORAGE_KEYS.ENABLED]: enabled });
}

export async function isPermissionsGranted(): Promise<boolean> {
  const result = await chrome.storage.sync.get(STORAGE_KEYS.PERMISSIONS_GRANTED);
  return (result[STORAGE_KEYS.PERMISSIONS_GRANTED] as boolean) ?? false;
}

export async function setPermissionsGranted(granted: boolean): Promise<void> {
  await chrome.storage.sync.set({ [STORAGE_KEYS.PERMISSIONS_GRANTED]: granted });
}

export async function initializeStorage(): Promise<void> {
  const result = await chrome.storage.sync.get([
    STORAGE_KEYS.PHRASES,
    STORAGE_KEYS.ENABLED,
    STORAGE_KEYS.PERMISSIONS_GRANTED,
    STORAGE_KEYS.VERSION,
  ]);

  const data: Partial<StorageData> = {};

  if (result[STORAGE_KEYS.PHRASES] === undefined) {
    data[STORAGE_KEYS.PHRASES] = DEFAULT_STORAGE_DATA.spoilerblock_phrases;
  }
  if (result[STORAGE_KEYS.ENABLED] === undefined) {
    data[STORAGE_KEYS.ENABLED] = DEFAULT_STORAGE_DATA.spoilerblock_enabled;
  }
  if (result[STORAGE_KEYS.PERMISSIONS_GRANTED] === undefined) {
    data[STORAGE_KEYS.PERMISSIONS_GRANTED] = DEFAULT_STORAGE_DATA.spoilerblock_permissions_granted;
  }
  if (result[STORAGE_KEYS.VERSION] === undefined) {
    data[STORAGE_KEYS.VERSION] = DEFAULT_STORAGE_DATA.spoilerblock_version;
  }

  if (Object.keys(data).length > 0) {
    await chrome.storage.sync.set(data);
  }
}

type StorageChangeCallback = (
  phrases: BlockedPhrase[],
  enabled: boolean
) => void;

export function onStorageChange(callback: StorageChangeCallback): void {
  chrome.storage.onChanged.addListener((changes, areaName) => {
    if (areaName !== "sync") return;

    let phrasesChanged = false;
    let enabledChanged = false;

    if (STORAGE_KEYS.PHRASES in changes) {
      phrasesChanged = true;
    }
    if (STORAGE_KEYS.ENABLED in changes) {
      enabledChanged = true;
    }

    if (!phrasesChanged && !enabledChanged) return;

    getPhrases().then((phrases) => {
      isEnabled().then((enabled) => {
        callback(phrases, enabled);
      });
    });
  });
}