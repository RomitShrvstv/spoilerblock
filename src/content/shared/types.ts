export interface BlockedPhrase {
  id: string;
  text: string;
  aliases: string[];
  createdAt: number;
}

export interface StorageData {
  spoilerblock_phrases: BlockedPhrase[];
  spoilerblock_enabled: boolean;
  spoilerblock_permissions_granted: boolean;
  spoilerblock_version: number;
}

export interface OverlayState {
  postElement: HTMLElement;
  overlayElement: HTMLElement;
  matchedPhrase: string;
  resizeObserver: ResizeObserver;
}

export const STORAGE_KEYS = {
  PHRASES: "spoilerblock_phrases",
  ENABLED: "spoilerblock_enabled",
  PERMISSIONS_GRANTED: "spoilerblock_permissions_granted",
  VERSION: "spoilerblock_version",
} as const;

export const DEFAULT_STORAGE_DATA: StorageData = {
  spoilerblock_phrases: [],
  spoilerblock_enabled: true,
  spoilerblock_permissions_granted: false,
  spoilerblock_version: 1,
};