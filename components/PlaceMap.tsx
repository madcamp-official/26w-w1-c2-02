"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState, type PointerEvent } from "react";
import {
  centerName,
  clusterPins,
  clusterRadius,
  DISTRICTS,
  DONGS,
  FULL_VIEW,
  getLabels,
  isVisible,
  MAP_HEIGHT,
  MAP_WIDTH,
  MIN_VIEW_WIDTH,
  moveView,
  showsDongs,
  toPath,
  toPin,
  toPins,
  viewHeight,
  zoomInto,
  zoomView,
  type Cluster,
  type MapPlace,
  type Point,
} from "@/lib/map";
import styles from "./PlaceMap.module.css";

const DISTRICT_PATHS = DISTRICTS.map(toPath);
const DONG_PATHS = DONGS.map(toPath);
const DRAG_START = 6; // 이만큼(px) 움직이기 전까지는 끌기가 아니라 누르기로 봅니다.

// 화면에 닿아 있는 손가락들의 가운데와, 가운데에서 떨어진 정도
function summarize(points: Point[]) {
  const x = points.reduce((sum, point) => sum + point.x, 0) / points.length;
  const y = points.reduce((sum, point) => sum + point.y, 0) / points.length;
  return { x, y, spread: Math.hypot(points[0].x - x, points[0].y - y) };
}

// 내 식당의 위치를 표시한 대전 지도. 가까운 식당은 개수를 쓴 큰 원 하나로 묶습니다.
// 묶음을 누르면 나뉠 때까지 확대하고, 식당을 누르면 아래에 정보를 보여 줍니다.
// 버튼, 두 손가락, Ctrl+휠로 확대·축소하고, 확대한 뒤에는 끌어서 움직입니다.
export default function PlaceMap({ places }: { places: MapPlace[] }) {
  const [view, setView] = useState(FULL_VIEW);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const mapRef = useRef<HTMLDivElement>(null);
  const pointers = useRef(new Map<number, Point>()); // 지금 누르고 있는 손가락이나 마우스
  const startedAt = useRef<Point>({ x: 0, y: 0 });
  const dragged = useRef(false);

  const pins = useMemo(() => toPins(places), [places]);
  const clusters = useMemo(() => clusterPins(pins, view.width), [pins, view.width]);
  const hidden = places.filter((place) => toPin(place) === null);
  const selected = places.filter(({ id }) => selectedIds.includes(id));
  const isFull = view.width === MAP_WIDTH;
  const hasDongs = showsDongs(view);

  const position = ({ x, y }: Point) => ({
    left: `${((x - view.x) / view.width) * 100}%`,
    top: `${((y - view.y) / viewHeight(view)) * 100}%`,
  });

  // 화면의 (x, y)를 중심으로 확대하고, (dx, dy)만큼 끌어 옮깁니다. 단위는 모두 px입니다.
  function transform(x: number, y: number, factor: number, dx = 0, dy = 0) {
    const box = mapRef.current!.getBoundingClientRect();
    setView((current) => {
      const unit = current.width / box.width;
      const center = { x: current.x + (x - box.left) * unit, y: current.y + (y - box.top) * unit };
      const zoomed = zoomView(current, factor, center);
      const nextUnit = zoomed.width / box.width;
      return moveView(zoomed, -dx * nextUnit, -dy * nextUnit);
    });
  }

  // 그냥 휠은 페이지를 내리는 데 쓰고, Ctrl+휠(노트북 터치패드의 두 손가락 벌리기 포함)만 확대에 씁니다.
  // 브라우저의 페이지 확대를 막으려면 React의 onWheel 대신 직접 등록해야 합니다.
  useEffect(() => {
    const element = mapRef.current!;
    function onWheel(event: WheelEvent) {
      if (!event.ctrlKey) return;
      event.preventDefault();
      const delta = Math.max(-50, Math.min(50, event.deltaY));
      transform(event.clientX, event.clientY, Math.exp(-delta / 120));
    }
    element.addEventListener("wheel", onWheel, { passive: false });
    return () => element.removeEventListener("wheel", onWheel);
  }, []);

  function onPointerDown(event: PointerEvent) {
    if (event.button !== 0) return;
    if (pointers.current.size === 0) {
      dragged.current = false;
      startedAt.current = { x: event.clientX, y: event.clientY };
    }
    pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
  }

  function onPointerMove(event: PointerEvent) {
    if (!pointers.current.has(event.pointerId)) return;
    const before = summarize([...pointers.current.values()]);
    const moved = Math.hypot(event.clientX - startedAt.current.x, event.clientY - startedAt.current.y);
    if (!dragged.current && pointers.current.size === 1 && moved < DRAG_START) return;
    dragged.current = true;
    mapRef.current!.setPointerCapture(event.pointerId); // 지도 밖으로 나가도 계속 끌 수 있게 합니다.
    pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    const after = summarize([...pointers.current.values()]);
    const factor = before.spread > 0 && after.spread > 0 ? after.spread / before.spread : 1;
    transform(before.x, before.y, factor, after.x - before.x, after.y - before.y);
  }

  const onPointerEnd = (event: PointerEvent) => void pointers.current.delete(event.pointerId);

  // 고른 식당이 보이면 그 식당을, 아니면 화면 가운데를 중심으로 확대합니다.
  function zoomByButton(factor: number) {
    const pin = pins.find(({ place }) => selectedIds.includes(place.id));
    const middle = { x: view.x + view.width / 2, y: view.y + viewHeight(view) / 2 };
    setView(zoomView(view, factor, pin && isVisible(pin, view) ? pin : middle));
  }

  function open(cluster: Cluster) {
    const next = cluster.pins.length > 1 ? zoomInto(cluster, view) : null;
    if (next) setView(next);
    setSelectedIds(next ? [] : cluster.pins.map(({ place }) => place.id)); // 식당 하나이거나 같은 건물에 모인 식당들
  }

  return (
    <div className={styles.wrap}>
      <div className={styles.frame}>
        <div
          ref={mapRef}
          className={`${styles.map} ${isFull ? "" : styles.zoomed}`}
          style={{ aspectRatio: `${MAP_WIDTH} / ${MAP_HEIGHT}` }}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerEnd}
          onPointerCancel={onPointerEnd}
          onPointerLeave={onPointerEnd}
          onClickCapture={(event) => dragged.current && event.detail > 0 && event.stopPropagation()}
        >
          <svg viewBox={`${view.x} ${view.y} ${view.width} ${viewHeight(view)}`} aria-hidden="true">
            {DISTRICT_PATHS.map((path, index) => (
              <path key={index} className={styles.land} d={path} />
            ))}
            {hasDongs && DONG_PATHS.map((path, index) => <path key={index} className={styles.dong} d={path} />)}
            {DISTRICT_PATHS.map((path, index) => (
              <path key={index} className={styles.border} d={path} />
            ))}
          </svg>
          {getLabels(view).map(({ name, point }) => (
            <span key={name} className={styles.label} style={position(point)}>
              {name}
            </span>
          ))}
          {clusters
            .filter((cluster) => isVisible(cluster, view))
            .map((cluster) => {
              const count = cluster.pins.length;
              const { id, name } = cluster.pins[0].place;
              const size = clusterRadius(count) * 2;
              return (
                <button
                  key={id}
                  type="button"
                  className={styles.pin}
                  style={position(cluster)}
                  aria-label={count === 1 ? name : `식당 ${count}곳`}
                  aria-pressed={cluster.pins.every(({ place }) => selectedIds.includes(place.id))}
                  onClick={() => open(cluster)}
                >
                  <span style={{ width: size, height: size }}>{count > 1 && count}</span>
                </button>
              );
            })}
        </div>
        <div className={styles.controls}>
          <button type="button" aria-label="확대" disabled={view.width <= MIN_VIEW_WIDTH} onClick={() => zoomByButton(2)}>
            +
          </button>
          <button type="button" aria-label="축소" disabled={isFull} onClick={() => zoomByButton(0.5)}>
            −
          </button>
          <button type="button" disabled={isFull} onClick={() => setView(FULL_VIEW)}>
            전체
          </button>
        </div>
        {hasDongs && <span className={styles.center}>{centerName(view)}</span>}
      </div>

      <div aria-live="polite">
        {selected.length === 0 ? (
          <p>점을 누르면 식당 정보가 나옵니다. 숫자는 모여 있는 식당 수이고, 누르면 확대됩니다.</p>
        ) : (
          <ul className={styles.selected}>
            {selected.map(({ id, name, score, visitCount }) => (
              <li key={id}>
                <Link href={`/places/${id}`}>{name}</Link> {score === null ? "평점 없음" : `★ ${score.toFixed(1)}`} · 방문{" "}
                {visitCount}회
              </li>
            ))}
          </ul>
        )}
      </div>

      {hidden.length > 0 && (
        <details>
          <summary>지도에 표시할 수 없는 식당 {hidden.length}곳</summary>
          <p>직접 입력해 위치를 모르거나 대전 밖에 있는 식당입니다.</p>
          <ul>
            {hidden.map(({ id, name }) => (
              <li key={id}>
                <Link href={`/places/${id}`}>{name}</Link>
              </li>
            ))}
          </ul>
        </details>
      )}
    </div>
  );
}
