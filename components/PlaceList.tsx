"use client";

import Link from "next/link";
import { useState } from "react";
import type { PlaceSummary } from "@/lib/places";
import { SORT_COOKIE, sortPlaces, SORTS, toSort, type Sort } from "@/lib/sort-places";

const readCookie = () => document.cookie.match(new RegExp(`(?:^|; )${SORT_COOKIE}=([^;]*)`))?.[1];

// 내 식당 목록. 고른 정렬 기준은 쿠키에 남겨, 다른 화면에 다녀오거나 다시 접속해도 유지합니다.
export default function PlaceList({ places, savedSort }: { places: PlaceSummary[]; savedSort: Sort }) {
  // 뒤로 가기로 돌아오면 savedSort가 예전 값일 수 있어, 브라우저에서는 쿠키를 직접 읽습니다.
  const [sort, setSort] = useState(() => (typeof document === "undefined" ? savedSort : toSort(readCookie())));

  function change(next: Sort) {
    setSort(next);
    document.cookie = `${SORT_COOKIE}=${next}; path=/; max-age=31536000; samesite=lax`;
  }

  return (
    <>
      <label>
        정렬{" "}
        <select value={sort} onChange={(event) => change(toSort(event.target.value))}>
          {SORTS.map(({ value, label }) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </label>
      <ul>
        {sortPlaces(places, sort).map((place) => (
          <li key={place.id}>
            <Link href={`/places/${place.id}`}>{place.name}</Link>
            {place.rating !== null && ` ★ ${place.rating.toFixed(1)}`}
            {place.category && ` · ${place.category}`}
            {place.address && ` · ${place.address}`}
          </li>
        ))}
      </ul>
    </>
  );
}
