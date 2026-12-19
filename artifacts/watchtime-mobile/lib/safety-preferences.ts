import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSyncExternalStore } from 'react';

/**
 * Per-device filter for community-contributed safety notes. Off by default; when on,
 * title pages skip safety sources flagged `isCommunity`. Stored locally only.
 */
const STORAGE_KEY = 'watchtime.hideCommunitySafety.v1';

let hideCommunity = false;
let loadStarted = false;
const listeners = new Set<() => void>();

function emit() {
  listeners.forEach((listener) => listener());
}

function ensureLoaded() {
  if (loadStarted) return;
  loadStarted = true;
  void (async () => {
    try {
      const raw = await AsyncStorage.getItem(STORAGE_KEY);
      if (raw === '1' && !hideCommunity) {
        hideCommunity = true;
        emit();
      }
    } catch {
      // Storage unavailable: keep the default (show community notes).
    }
  })();
}

export function setHideCommunitySafety(value: boolean) {
  loadStarted = true;
  hideCommunity = value;
  emit();
  void (async () => {
    try {
      await AsyncStorage.setItem(STORAGE_KEY, value ? '1' : '0');
    } catch {
      // The choice still applies for this session.
    }
  })();
}

function subscribe(listener: () => void) {
  ensureLoaded();
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useHideCommunitySafety(): [boolean, (value: boolean) => void] {
  const value = useSyncExternalStore(subscribe, () => hideCommunity, () => false);
  return [value, setHideCommunitySafety];
}

/** Test helper: forget in-memory state so each test starts from the default. */
export function resetSafetyPreferencesForTests() {
  hideCommunity = false;
  loadStarted = false;
  listeners.clear();
}
