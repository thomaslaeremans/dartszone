export type GameSettings = {
  mode: string;
  startScore: string;
  bestOf: string;
  players: string[];
  botAverage?: number | null;
};