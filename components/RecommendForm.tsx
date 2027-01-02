"use client";

import Form from "next/form";
import { useState } from "react";
import { useFormStatus } from "react-dom";
import type { KINDS } from "@/lib/kinds";
import type { RatingItem } from "@/lib/ratings";
import { countRanks, DISTANCES, WEIGHTS, type Condition } from "@/lib/recommend";
import styles from "./Recommend.module.css";

type Props = { kinds: typeof KINDS; ratingItems: RatingItem[]; initial: Condition };

const toggle = (values: string[], value: string) =>
  values.includes(value) ? values.filter((other) => other !== value) : [...values, value];

// 추천 조건 입력칸. 버튼을 누르면 고른 조건이 주소(?kind=한식&item=1)에 들어가고, 서버가 그 조건으로 추천합니다.
export default function RecommendForm({ kinds, ratingItems, initial }: Props) {
  const [pickedKinds, setPickedKinds] = useState(initial.kinds);
  const [pickedSubs, setPickedSubs] = useState(initial.subs);
  const [ranks, setRanks] = useState(() =>
    Array.from({ length: countRanks(ratingItems) }, (_, rank) => String(initial.items[rank]?.id ?? "")),
  );

  // 다른 순위에서 이미 고른 기준이면 두 순위를 서로 바꿉니다.
  function changeRank(rank: number, itemId: string) {
    setRanks(ranks.map((other, index) => (index === rank ? itemId : other === itemId ? ranks[rank] : other)));
  }

  return (
    <Form action="/recommend" replace scroll={false} className={styles.form}>
      {kinds.length > 0 && (
        <fieldset>
          <legend>음식 종류</legend>
          <p>여러 개 고를 수 있습니다. 고르지 않으면 전체에서 추천합니다.</p>
          <div className={styles.chips}>
            {kinds.map(({ value, label }) => (
              <label key={value}>
                <input
                  type="checkbox"
                  name="kind"
                  value={value}
                  checked={pickedKinds.includes(value)}
                  onChange={() => setPickedKinds(toggle(pickedKinds, value))}
                />
                {label}
              </label>
            ))}
          </div>
          {kinds
            .filter(({ value, subs }) => pickedKinds.includes(value) && subs.length > 0)
            .map(({ value, label, subs }) => (
              <fieldset key={value} className={styles.subs}>
                <legend>{label} 세부 분류</legend>
                <div className={styles.chips}>
                  {subs.map((sub) => (
                    <label key={sub}>
                      <input
                        type="checkbox"
                        name="sub"
                        value={sub}
                        checked={pickedSubs.includes(sub)}
                        onChange={() => setPickedSubs(toggle(pickedSubs, sub))}
                      />
                      {sub}
                    </label>
                  ))}
                </div>
              </fieldset>
            ))}
        </fieldset>
      )}

      <fieldset>
        <legend>거리</legend>
        <p>현재 위치에서의 직선거리입니다.</p>
        <div className={styles.chips}>
          {DISTANCES.map(({ value, label, max }) => (
            <label key={value}>
              <input type="radio" name="distance" value={value} defaultChecked={max === initial.maxDistance} />
              {label}
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset>
        <legend>중요한 평가 기준</legend>
        <p>순위가 높을수록 추천 점수에 크게 반영합니다.</p>
        <div className={styles.ranks}>
          {ranks.map((itemId, rank) => (
            <label key={rank}>
              <span>
                {rank + 1}순위 <small>×{WEIGHTS[rank]}</small>
              </span>
              <select name="item" value={itemId} onChange={(event) => changeRank(rank, event.target.value)} required>
                <option value="" disabled>
                  선택
                </option>
                {ratingItems.map(({ id, name }) => (
                  <option key={id} value={id}>
                    {name}
                  </option>
                ))}
              </select>
            </label>
          ))}
        </div>
      </fieldset>

      <SubmitButton />
    </Form>
  );
}

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending}>
      {pending ? "추천하는 중" : "추천 받기"}
    </button>
  );
}
