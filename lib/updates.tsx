import React, { useEffect, useState } from "react";
import { AppState, Linking, Modal, Platform, ScrollView, Text, View } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import Constants from "expo-constants";
import { Button } from "../components/ui";
import { supabase } from "./supabase";
import { lang, t } from "./i18n";
import { colors, radius, space, type } from "./theme";
import { column, widths } from "./layout";

// Shows "Update available" when supabase/012_app_releases.sql lists a newer version for this platform.
// Checked when the app opens and when it returns to the foreground (at most hourly, unless an update is required).

const STORE_URL = Platform.select({
  ios: { app: "itms-apps://apps.apple.com/app/id6829377477", web: "https://apps.apple.com/app/id6829377477" },
  default: { app: "market://details?id=com.akbar.soccer", web: "https://play.google.com/store/apps/details?id=com.akbar.soccer" },
});
const DISMISSED_KEY = "update.dismissed";   // the newest version the user said "Not now" to
const CHECK_EVERY_MS = 60 * 60 * 1000;

const installed = Constants.expoConfig?.version ?? "0.0.0";

/** Compares "1.0.10" and "1.0.9" as numbers: negative if a is older, positive if newer. */
function compare(a: string, b: string) {
  const x = a.split(".").map(Number), y = b.split(".").map(Number);
  for (let i = 0; i < Math.max(x.length, y.length); i++) {
    const d = (x[i] ?? 0) - (y[i] ?? 0);
    if (d) return d;
  }
  return 0;
}

interface Release { version: string; notes: Record<string, string>; required: boolean }
interface Prompt { version: string; notes: string; required: boolean }

async function check(): Promise<Prompt | null> {
  const { data, error } = await supabase.from("app_releases")
    .select("version, notes, required").eq(Platform.OS === "ios" ? "ios" : "android", true);
  if (error || !data) return null;
  const newer = (data as Release[]).filter((r) => compare(r.version, installed) > 0)
    .sort((a, b) => compare(b.version, a.version));
  if (!newer.length) return null;

  const latest = newer[0];
  const required = newer.some((r) => r.required);
  if (!required) {
    const dismissed = await AsyncStorage.getItem(DISMISSED_KEY).catch(() => null);
    if (dismissed && compare(dismissed, latest.version) >= 0) return null;
  }
  return { version: latest.version, notes: latest.notes?.[lang()] ?? latest.notes?.en ?? "", required };
}

async function openStore() {
  try { await Linking.openURL(STORE_URL.app); }
  catch { Linking.openURL(STORE_URL.web).catch(() => {}); }
}

/** Mount once near the root of the app. */
export function UpdatePrompt() {
  const [prompt, setPrompt] = useState<Prompt | null>(null);

  useEffect(() => {
    let lastCheck = 0;
    let shown: Prompt | null = null;
    const run = () => {
      if (!shown?.required && Date.now() - lastCheck < CHECK_EVERY_MS) return;
      lastCheck = Date.now();
      check().then((p) => { shown = p; setPrompt(p); }).catch(() => {});
    };
    run();
    const sub = AppState.addEventListener("change", (s) => { if (s === "active") run(); });
    return () => sub.remove();
  }, []);

  const later = () => {
    if (!prompt) return;
    AsyncStorage.setItem(DISMISSED_KEY, prompt.version).catch(() => {});
    setPrompt(null);
  };

  return (
    <Modal visible={!!prompt} transparent animationType="fade" onRequestClose={prompt?.required ? () => {} : later}>
      <View style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.55)", justifyContent: "center", padding: space.lg }}>
        <View style={[{ backgroundColor: colors.surface, borderRadius: radius.lg, padding: space.lg, maxHeight: "80%" }, column(widths.form)]}>
          <Text style={type.title}>{t("update.title")}</Text>
          <Text style={[type.body, { color: colors.muted, marginTop: space.sm, lineHeight: 21 }]}>
            {prompt?.required ? t("update.required") : t("update.body", { version: prompt?.version ?? "" })}
          </Text>
          {!!prompt?.notes && (
            <>
              <Text style={[type.label, { marginTop: space.lg, marginBottom: space.sm }]}>{t("update.whatsNew")}</Text>
              <ScrollView style={{ flexGrow: 0 }}>
                <Text style={[type.body, { lineHeight: 22 }]}>{prompt.notes}</Text>
              </ScrollView>
            </>
          )}
          <View style={{ gap: space.sm, marginTop: space.lg }}>
            <Button title={t("update.now")} icon="download-outline" onPress={openStore} />
            {!prompt?.required && <Button title={t("update.later")} variant="ghost" onPress={later} />}
          </View>
        </View>
      </View>
    </Modal>
  );
}
