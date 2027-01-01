"use client";

import { useId, useState } from "react";
import { MAX_SCORE, type RatingItem, type Scores } from "@/lib/ratings";
import styles from "./RatingInputs.module.css";

const PREFIX = "score-";

// 입력한 평점만 모읍니다. 비워 둔 항목은 평가하지 않은 것으로 봅니다.
export function readScores(form: FormData): Scores {
  const scores: Scores = {};
  for (const [name, value] of form) {
    if (name.startsWith(PREFIX) && value !== "") scores[name.slice(PREFIX.length)] = Number(value);
  }
  return scores;
}

// 항목별 평점 입력칸. 막대를 움직이거나 숫자를 직접 적습니다.
export default function RatingInputs({ items, scores = {} }: { items: RatingItem[]; scores?: Scores }) {
  return items.map((item) => <RatingInput key={item.id} item={item} score={scores[item.id]} />);
}

function RatingInput({ item, score }: { item: RatingItem; score?: number }) {
  const id = useId();
  const [value, setValue] = useState(score?.toFixed(1) ?? "");
  const range = { min: 0, max: MAX_SCORE, step: 0.1 };
  return (
    <div className={styles.row}>
      <label htmlFor={id}>{item.name}</label>
      <span>
        <input
          id={id}
          name={`${PREFIX}${item.id}`}
          type="number"
          inputMode="decimal"
          {...range}
          value={value}
          onChange={(event) => setValue(event.target.value)}
        />{" "}
        점
      </span>
      <input
        type="range"
        aria-label={`${item.name} 평점 막대`}
        {...range}
        value={value || 0}
        onChange={(event) => setValue(Number(event.target.value).toFixed(1))}
      />
    </div>
  );
}
