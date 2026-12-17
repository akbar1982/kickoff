import React from "react";
import { Pressable, ScrollView, Text } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { ACTIVITIES, activityIcon, activityName, type Activity } from "../lib/activities";
import { colors, space } from "../lib/theme";
import { t } from "../lib/i18n";

/** A sideways row of chips: "All", then each activity, or just the ones in `only`. */
export function ActivityChips({ value, onChange, only, allLabel = true, floating }: {
  value: Activity | null;
  onChange: (a: Activity | null) => void;
  only?: Set<Activity>;
  allLabel?: boolean;        // false: a picker that always has one activity chosen
  floating?: boolean;        // over the map: solid chips with a shadow
}) {
  const list = ACTIVITIES.filter((a) => !only || only.has(a) || a === value);
  const chip = (key: string, label: string, on: boolean, press: () => void, icon?: Activity) => (
    <Pressable key={key} onPress={press} accessibilityRole="button" accessibilityState={{ selected: on }}
      style={({ pressed }) => ({
        flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 14, paddingVertical: 9, borderRadius: 999,
        borderWidth: 1, borderColor: on ? colors.accent : colors.border, backgroundColor: on ? colors.accent : colors.surface,
        opacity: pressed ? 0.85 : 1,
        ...(floating && { shadowColor: "#000", shadowOpacity: 0.18, shadowRadius: 6, shadowOffset: { width: 0, height: 2 }, elevation: 3 }),
      })}>
      {icon && <MaterialCommunityIcons name={activityIcon(icon)} size={17} color={on ? colors.accentInk : colors.text} />}
      <Text style={{ fontWeight: "700", color: on ? colors.accentInk : colors.text }}>{label}</Text>
    </Pressable>
  );
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled"
      contentContainerStyle={{ gap: space.sm, paddingVertical: 2 }}>
      {allLabel && chip("all", t("activity.all"), value === null, () => onChange(null))}
      {list.map((a) => chip(a, activityName(a), value === a, () => onChange(allLabel && value === a ? null : a), a))}
    </ScrollView>
  );
}
