"use client";

import Link from "next/link";
import { useState } from "react";
import type { PlaceSummary } from "@/lib/places";
import { SORT_COOKIE, sortPlaces, SORTS, toSort, type Sort } from "@/lib/sort-places";
import {filterPlaces, MEMO_FILTERS, NO_FILTER, type MemoFilter} from "@/lib/filter-places";
import { KINDS } from "@/lib/kinds";

const readCookie = () => document.cookie.match(new RegExp(`(?:^|; )${SORT_COOKIE}=([^;]*)`))?.[1];

// 내 식당 목록. 고른 정렬 기준은 쿠키에 남겨, 다른 화면에 다녀오거나 다시 접속해도 유지합니다.
export default function PlaceList({ places, savedSort }: { places: PlaceSummary[]; savedSort: Sort }) {
  // 뒤로 가기로 돌아오면 savedSort가 예전 값일 수 있어, 브라우저에서는 쿠키를 직접 읽습니다.
  const [sort, setSort] = useState(() => (typeof document === "undefined" ? savedSort : toSort(readCookie())));

  function change(next: Sort) {
    setSort(next);
    document.cookie = `${SORT_COOKIE}=${next}; path=/; max-age=31536000; samesite=lax`;
  }
  const [filter, setFilter]=useState(NO_FILTER);
  const kinds = KINDS.filter(({value})=>places.some((place)=>place.kind===value));
  const shown = sortPlaces(filterPlaces(places, filter), sort);

  return (
    <>
    <p>
      <label>
        검색{" "}
        <input
          type="search"
          placeholder="식당 이름"
          value={filter.query}
          onChange={(event) => setFilter({ ...filter, query: event.target.value })}
        />
      </label>
    </p>
      <label>
        음식 종류{" "}
        <select value={filter.kind} onChange={(event) => setFilter({ ...filter, kind: event.target.value })}>
        <option value="">전체</option>
        {kinds.map(({ value, label }) => (
          <option key={value} value={value}>{label}</option>
        ))}
      </select>
    </label>{" "}
    <label>
      메모{" "}
      <select value={filter.memo} onChange={(event) => setFilter({ ...filter, memo: event.target.value as MemoFilter })}>
      {MEMO_FILTERS.map(({ value, label }) => (
      <option key={value} value={value}>{label}</option>
      ))}
    </select>
  </label>{" "}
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
      {shown.length===0 && <p>조건에 맞는 식당이 없습니다.</p>}
      <ul>
        {shown.map((place) => (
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
