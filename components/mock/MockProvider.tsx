"use client";

import { createContext, useContext, useState } from "react";
import { useMockStore } from "@/lib/mock/store";
import MockPlaceDialog from "./MockPlaceDialog";
import type { MockData } from "@/lib/mock/types";
const Context = createContext<(ReturnType<typeof useMockStore> & {
  data: MockData;
  nickname: string;
  rename: (name: string) => void;
  openPlace: (id: number) => void;
}) | null>(null);
export function useData() {
  return useContext(Context)!;
}
export default function MockProvider({
  children
}: {
  children: React.ReactNode;
}) {
  const store = useMockStore();
  const [nickname, rename] = useState("맛집탐험가");
  const [id, openPlace] = useState(0);
  if (!store.data) return store.error ? <p>{store.error}<button onClick={store.reset}>개발 데이터 초기화</button></p> : <p>불러오는 중…</p>;
  return <Context.Provider value={{
    ...store,
    nickname,
    rename,
    openPlace,
    data: store.data
  }}>
 {store.error && <p role="alert">{store.error}</p>}{children}{id !== 0 && <MockPlaceDialog key={id} id={id} close={() => openPlace(0)} />}
 </Context.Provider>;
}
