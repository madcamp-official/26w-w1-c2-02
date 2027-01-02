import {nameKey} from "./normalize.ts";
import type { PlaceSummary } from "./places.ts";

export const MEMO_FILTERS=[
    {value:"", label:"전체"},
    {value:"with", label:"메모 있음"},
    {value:"without", label:"메모 없음"},
] as const;

export type MemoFilter=(typeof MEMO_FILTERS)[number]["value"];

export type PlaceFilter={
    query: string;
    kind: string;
    memo: MemoFilter;
};

export const NO_FILTER: PlaceFilter = {query: "", kind: "", memo: ""};

export function filterPlaces(places: PlaceSummary[], {query, kind, memo}: PlaceFilter): PlaceSummary[]{
    const key = nameKey(query);
    return places.filter(
        (place)=>
            nameKey(place.name).includes(key)&&
        (kind===""||place.kind===kind) &&
        (memo===""||place.hasMemo===(memo==="with")),
    );
}