"use client";

import { useId } from "react";
import { MAX_SCORE, type RatingItem, type Scores } from "@/lib/ratings";
import styles from "./RatingInputs.module.css";

const LEFT_HALF = "M12 2.5 9.1 8.6 2.5 9.5l4.8 4.6-1.2 6.6L12 17.5";
const STAR = `${LEFT_HALF}l5.9 3.2-1.2-6.6 4.8-4.6-6.6-.9z`;

type Props = { items: RatingItem[]; scores: Scores; onChange: (scores: Scores) => void };

// 항목별 별점 입력칸. scores에 없는 항목은 아직 평가하지 않은 것입니다.
export default function RatingInputs({ items, scores, onChange }: Props) {
  return items.map((item) => {
    const { [item.id]: score, ...others } = scores;
    return (
      <StarRating
        key={item.id}
        name={item.name}
        score={score}
        onChange={(next) => onChange(next === null ? others : { ...others, [item.id]: next })}
      />
    );
  });
}

type StarRatingProps = { name: string; score: number | undefined; onChange: (score: number | null) => void };

// 별 하나를 왼쪽 반과 오른쪽 반으로 나눠 0.5점씩 고릅니다. 지금 점수를 다시 누르면 지워집니다.
function StarRating({ name, score, onChange }: StarRatingProps) {
  const id = useId();
  return (
    <div className={styles.row}>
      <span id={id}>{name}</span>
      <div className={styles.stars} role="radiogroup" aria-labelledby={id}>
        {Array.from({ length: MAX_SCORE }, (_, index) => {
          const filled = (score ?? 0) - index;
          return (
            <span key={index} className={styles.star}>
              <svg viewBox="0 0 24 24" aria-hidden="true">
                {filled > 0 && <path className={styles.fill} d={filled < 1 ? LEFT_HALF : STAR} />}
                <path className={styles.outline} d={STAR} />
              </svg>
              {[index + 0.5, index + 1].map((value) => (
                <input
                  key={value}
                  type="radio"
                  name={id}
                  aria-label={`${value.toFixed(1)}점`}
                  checked={score === value}
                  onChange={() => onChange(value)}
                  onClick={() => score === value && onChange(null)}
                />
              ))}
            </span>
          );
        })}
      </div>
      <span className={styles.score}>{score !== undefined && `${score.toFixed(1)}점`}</span>
    </div>
  );
}
