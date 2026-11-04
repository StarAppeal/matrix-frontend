export interface User {
  name: string,
  uuid: string,
  _id: string,
  config: UserConfig,
  lastState: MatrixState,
  lastFmUsername: string,
  location: {
    name: string,
    lat: number,
    lon: number
  },
  timezone: string,
  // Only set for guest accounts (ISO date); the account is deleted afterwards
  guestExpiresAt?: string
}

export interface UserConfig {
  isVisible: boolean,
  isAdmin: boolean,
  isGuest?: boolean
}

export const isGuestUser = (user: User | null | undefined): boolean => !!user?.config?.isGuest;

export type ImageFitMode = "contain" | "cover" | "fill";

export interface MatrixState {
  global: {
    mode: "image" | "text" | "idle" | "music" | "clock" | "game_of_life" | "tamagotchi" | "pixel";
    brightness: number;
  };
  text: {
    text: string;
    align: "left" | "center" | "right";
    speed: number;
    size: number;
    color: [number, number, number];
  };
  image: {
    s3_key: string;
    fit: ImageFitMode;
  };
  clock: {
    color: [number, number, number]; // RGB
  };
  music: {
    fullscreen: boolean;
  };
  game_of_life: {
    color: [number, number, number];
    speed: number;
    cell_size: number;
  };
}