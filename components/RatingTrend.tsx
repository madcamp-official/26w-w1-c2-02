"use client";

import { useState, type PointerEvent } from "react";
import type { Trend } from "@/lib/rating-trend";
import styles from "./RatingTrend.module.css";

const WIDTH = 360;
const HEIGHT = 180;
const LEFT = 24;
const RIGHT = 12;
const TOP = 12;
const BOTTOM = 26;
const MAX_SCORE = 5;

const toY = (score: number) => TOP + (1 - score / MAX_SCORE) * (HEIGHT - TOP - BOTTOM);

// 한 식당의 날짜별 점수 변화. 그래프를 누르거나 가리키면 그날의 점수를 위에 보여 줍니다.
export default function RatingTrend({ trends }: { trends: Trend[] }) {
  const [itemId, setItemId] = useState<number | null>(null);
  const [selected, setSelected] = useState<number | null>(null);
  const trend = trends.find(({ id }) => id === itemId) ?? trends[0];

  const first = Date.parse(trend.points[0].date);
  const last = Date.parse(trend.points[trend.points.length - 1].date);
  const points = trend.points.map((point) => ({
    ...point,
    x: LEFT + ((Date.parse(point.date) - first) / (last - first)) * (WIDTH - LEFT - RIGHT),
    y: toY(point.score),
  }));
  const index = selected !== null && selected < points.length ? selected : points.length - 1;
  const current = points[index];

  function select(event: PointerEvent<SVGSVGElement>) {
    const box = event.currentTarget.getBoundingClientRect();
    const x = ((event.clientX - box.left) / box.width) * WIDTH;
    const distances = points.map((point) => Math.abs(point.x - x));
    setSelected(distances.indexOf(Math.min(...distances)));
  }

  return (
    <div className={styles.trend}>
      <label>
        평가 기준{" "}
        <select
          value={trend.id ?? ""}
          onChange={(event) => {
            setItemId(event.target.value === "" ? null : Number(event.target.value));
            setSelected(null);
          }}
        >
          {trends.map(({ id, name }) => (
            <option key={id ?? ""} value={id ?? ""}>
              {name}
            </option>
          ))}
        </select>
      </label>
      <p>
        {current.date} <strong>★ {current.score.toFixed(1)}</strong>
      </p>
      <svg
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        role="img"
        aria-label={`${trend.name} 점수 변화: ${points.map(({ date, score }) => `${date} ${score.toFixed(1)}점`).join(", ")}`}
        onPointerMove={select}
        onPointerDown={select}
      >
        {Array.from({ length: MAX_SCORE + 1 }, (_, score) => (
          <g key={score}>
            <line className={styles.grid} x1={LEFT} x2={WIDTH - RIGHT} y1={toY(score)} y2={toY(score)} />
            <text x={LEFT - 10} y={toY(score) + 4} textAnchor="end">
              {score}
            </text>
          </g>
        ))}
        <line className={styles.guide} x1={current.x} x2={current.x} y1={TOP} y2={HEIGHT - BOTTOM} />
        <polyline className={styles.line} points={points.map(({ x, y }) => `${x},${y}`).join(" ")} />
        {points.map(({ date, x, y }) => (
          <circle key={date} className={styles.dot} cx={x} cy={y} r={date === current.date ? 6 : 4} />
        ))}
        <text x={LEFT} y={HEIGHT - 6}>
          {points[0].date}
        </text>
        <text x={WIDTH - RIGHT} y={HEIGHT - 6} textAnchor="end">
          {points[points.length - 1].date}
        </text>
      </svg>
    </div>
  );
}
