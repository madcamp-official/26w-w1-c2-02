"use client";

import { useLayoutEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { categories, summarize } from "@/lib/mock/selectors";
import { useData } from "./MockProvider";
import MockDialog from "./MockDialog";
import MockPlaceForm from "./MockPlaceForm";
import MockPlaceCard from "./MockPlaceCard";
export default function MockHome() {
  const {
    data
  } = useData();
  const [modal, set] = useState("");
  const params = useSearchParams();
  const [query, setQuery] = useState(params.get("q") || "");
  useLayoutEffect(() => setQuery(params.get("q") || ""), [params]);
  const get = (key: string) => params.get(key) || "";
  function change(key: string, value: string) {
    const next = new URLSearchParams(location.search);
    if (value) next.set(key, value);else next.delete(key);
    history.replaceState(null, "", "/mock?" + next);
  }
  useLayoutEffect(() => {
    const y = sessionStorage.getItem("mock.scroll");
    if (y !== null) {
      window.scrollTo(0, +y);
      sessionStorage.removeItem("mock.scroll");
    }
  }, []);
  const select = (key: string, title: string, options: string[]) => <label>{title}
 <select aria-label={title || "정렬"} value={get(key)} onChange={e => change(key, e.target.value)}>
 {options.map((s, i) => <option key={s} value={i ? s : ""}>{s}</option>)}</select></label>;
  const items = summarize(data).filter(({
    place: p,
    visits
  }) => p.name.toLowerCase().includes(get("q").trim().toLowerCase()) && (!get("food") || get("food") === (p.category || "미분류")) && (!get("memo") || get("memo") === (visits.length ? "작성 완료" : "미작성")));
  switch (get("sort")) {
    case "최근 방문순":
      items.sort((a, b) => b.last.localeCompare(a.last));
      break;
    case "메모 개수순":
      items.sort((a, b) => b.visits.length - a.visits.length);
      break;
    case "평균 평점순":
      items.sort((a, b) => (b.average ?? -1) - (a.average ?? -1));
      break;
    case "이름순":
      items.sort((a, b) => a.place.name.localeCompare(b.place.name, "ko"));
      break;
  }
  return <>
 <div className="row"><h1>내 음식점 {items.length}곳</h1><button className="primary fab" onClick={() => set("new")}>+ 음식점 등록</button></div>
 <div><label>음식점 검색<input type="search" placeholder="이름 입력" value={query} onChange={e => {
          setQuery(e.target.value);
          change("q", e.target.value);
        }} /></label>
 <div className="row"><button onClick={() => set("filters")}>필터 {Number(!!get("food")) + Number(!!get("memo")) || ""}</button>{select("sort", "", ["최근 저장순", "최근 방문순", "메모 개수순", "평균 평점순", "이름순"])}</div></div>
 {modal === "filters" && <MockDialog title="필터" close={() => set("")}>{select("food", "음식 종류", ["전체", ...categories(data)])}
 {select("memo", "메모 여부", ["전체", "작성 완료", "미작성"])}

 <button onClick={() => history.replaceState(null, "", "/mock")}>조건 초기화</button><button className="primary" onClick={() => set("")}>결과 {items.length}곳 보기</button></MockDialog>}
 
 {(modal === "new" || modal === "share") && <MockPlaceForm shared={modal === "share"} close={() => set("")} />}
 {!items.length && <p>표시할 음식점이 없습니다.</p>}
 <div className="cards">{items.map(item => <MockPlaceCard key={item.place.id} item={item} />)}</div><button onClick={() => set("share")}>개발용 · 공유 등록 테스트</button>
 </>;
}
