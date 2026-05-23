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
  timezone: string
}

export interface UserConfig {
  isVisible: boolean,
  canBeModified: boolean,
  isAdmin: boolean
}

export type ImageFitMode = "contain" | "cover" | "fill";

export interface MatrixState {
  global: {
    mode: "image" | "text" | "idle" | "music" | "clock" | "game_of_life" | "tamagotchi";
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
    image_url?: string;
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