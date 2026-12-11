import React, { useEffect, useState } from "react";
import { Appearance, AppState, useColorScheme, View } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { applyTheme, colors, type Scheme } from "./theme";

const STORAGE_KEY = "appearance";
let choice: Scheme | null = null;   // null = follow the phone
let changeListener: ((s: Scheme | null) => void) | null = null;

export const appearanceChoice = () => choice;

/** Switches between light and dark (null = follow the phone) and remembers it on this device. */
export async function setAppearance(s: Scheme | null) {
  try {
    if (s) await AsyncStorage.setItem(STORAGE_KEY, s);
    else await AsyncStorage.removeItem(STORAGE_KEY);
  } catch {}
  changeListener?.(s);
}

/**
 * The phone's light/dark setting, read only while the app is on screen. In the background iOS flips it
 * to take app-switcher snapshots in both; following those flips rebuilt every screen and reloaded its
 * data while the user was away.
 */
function useForegroundScheme() {
  const live = useColorScheme();   // updates when the phone switches, e.g. at sunset
  const [scheme, setScheme] = useState(live);
  useEffect(() => { if (AppState.currentState === "active") setScheme(live); }, [live]);
  useEffect(() => {
    const sub = AppState.addEventListener("change", (s) => { if (s === "active") setScheme(Appearance.getColorScheme()); });
    return () => sub.remove();
  }, []);
  return scheme;
}

/** Loads the saved choice, then re-renders the whole app whenever the theme changes. */
export function AppearanceProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [picked, setPicked] = useState<Scheme | null>(null);
  const phone = useForegroundScheme();

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY)
      .then((v) => { if (v === "light" || v === "dark") setPicked(v); })
      .catch(() => {})
      .finally(() => setReady(true));
    changeListener = setPicked;
    return () => { changeListener = null; };
  }, []);

  // native pieces (alerts, keyboard, date picker) follow the app's choice too
  useEffect(() => { Appearance.setColorScheme(picked ?? "unspecified"); }, [picked]);

  choice = picked;
  const current: Scheme = picked ?? (phone === "light" ? "light" : "dark");
  applyTheme(current);

  if (!ready) return <View style={{ flex: 1, backgroundColor: colors.bg }} />;
  // keyed remount: every screen renders again with the new colors
  return <React.Fragment key={current}>{children}</React.Fragment>;
}
