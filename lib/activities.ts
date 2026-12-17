import { useEffect, useState } from "react";
import type { MaterialCommunityIcons } from "@expo/vector-icons";
import { t } from "./i18n";

// What a game is: any sport, or a party or picnic. The database accepts only these keys
// (supabase/013_activities.sql); add new ones in both places.
export const ACTIVITIES = [
  "soccer", "basketball", "volleyball", "tennis", "pickleball", "padel", "badminton", "cricket",
  "running", "cycling", "racing", "hiking", "fitness", "party", "picnic", "other",
] as const;
export type Activity = (typeof ACTIVITIES)[number];

type IconName = React.ComponentProps<typeof MaterialCommunityIcons>["name"];
const ICONS: Record<Activity, IconName> = {
  soccer: "soccer", basketball: "basketball", volleyball: "volleyball", tennis: "tennis",
  pickleball: "table-tennis", padel: "racquetball", badminton: "badminton", cricket: "cricket",
  running: "run", cycling: "bike", racing: "go-kart", hiking: "hiking", fitness: "dumbbell",
  party: "party-popper", picnic: "basket", other: "calendar-star",
};

/** Games saved before activities existed have none; they're soccer. */
export const activityOf = (m: { activity?: string | null }): Activity =>
  (ACTIVITIES as readonly string[]).includes(m.activity ?? "") ? (m.activity as Activity) : "soccer";
export const activityIcon = (a: Activity) => ICONS[a];
export const activityName = (a: Activity) => t(`activity.${a}` as const);

// The feed and the map share one filter: picking basketball on one shows only basketball on the other too.
let filter: Activity | null = null;   // null = everything
const listeners = new Set<(a: Activity | null) => void>();

export function useActivityFilter() {
  const [value, setValue] = useState(filter);
  useEffect(() => { listeners.add(setValue); return () => { listeners.delete(setValue); }; }, []);
  const set = (a: Activity | null) => { filter = a; listeners.forEach((l) => l(a)); };
  return [value, set] as const;
}
