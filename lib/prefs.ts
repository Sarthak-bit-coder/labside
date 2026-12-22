"use client";
import { useSyncExternalStore } from "react";

// What helps this student. Kept in this browser only, and never sent anywhere.
export type Prefs = {
  textSize: 100 | 125 | 150;
  spacing: boolean;
  contrast: boolean;
  words: boolean;
  sound: boolean;
  oneStep: boolean;
  readAloud: boolean;
  extraTime: boolean;
};

const DEFAULTS: Prefs = {
  textSize: 100, spacing: false, contrast: false, words: true, sound: true, oneStep: true, readAloud: false, extraTime: false,
};
const KEY = "labside-prefs";
let current: Prefs | null = null;
const listeners = new Set<() => void>();

function read(): Prefs {
  if (current) return current;
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? "{}");
    // Keep only known settings with the right type, in case the saved data is old or damaged.
    const good = Object.entries(saved ?? {}).filter(([k, v]) => typeof v === typeof DEFAULTS[k as keyof Prefs]);
    current = { ...DEFAULTS, ...Object.fromEntries(good) };
    if (![100, 125, 150].includes(current.textSize)) current.textSize = 100;
  } catch {
    current = DEFAULTS;
  }
  return current;
}

export function setPrefs(change: Partial<Prefs>) {
  current = { ...read(), ...change };
  try {
    localStorage.setItem(KEY, JSON.stringify(current));
  } catch {
    // Storage can be blocked. The choice still works until the page closes.
  }
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}

export const usePrefs = () => useSyncExternalStore(subscribe, read, () => DEFAULTS);
