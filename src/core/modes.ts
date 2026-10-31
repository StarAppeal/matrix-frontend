import type { Feather } from "@expo/vector-icons";
import type { Href } from "expo-router";
import { MatrixState } from "@/src/model/User";

export type MatrixMode = MatrixState["global"]["mode"];

type ModeEntry = {
    id: Exclude<MatrixMode, "idle">;
    icon: keyof typeof Feather.glyphMap;
    path: Href;
};

// Modes the user can pick; labels come from `modes.<id>` and `modes.descriptions.<id>`
export const MODES: ModeEntry[] = [
    { id: "text", icon: "type", path: "/modes/text" },
    { id: "image", icon: "image", path: "/modes/image" },
    { id: "music", icon: "music", path: "/modes/music" },
    { id: "clock", icon: "clock", path: "/modes/clock" },
    { id: "game_of_life", icon: "grid", path: "/modes/game_of_life" },
    { id: "tamagotchi", icon: "smile", path: "/modes/tamagotchi" },
    { id: "pixel", icon: "edit-2", path: "/modes/pixel" },
];

export const modeIcon = (mode: MatrixMode): keyof typeof Feather.glyphMap =>
    MODES.find((m) => m.id === mode)?.icon ?? "power";
