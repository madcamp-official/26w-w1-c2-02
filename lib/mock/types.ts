import type { PlaceDataSource } from "../place-data-source";

export type Criterion = { id: number; name: string; isActive: boolean };
export type Rating = {
  criterionId: number;
  criterionName: string;
  score: number | null;
};

export interface MockData extends PlaceDataSource {
  photosByVisit?: Record<number, string[]>;
  criteria: Criterion[];
  ratingsByVisit: Record<number, Rating[]>;
  nextId: number;
}
