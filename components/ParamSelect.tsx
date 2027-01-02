"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Fragment, useOptimistic, useTransition } from "react";

type Option = { value: string; label: string };
type Props = { name: string; label: string; value: string; groups: { label?: string; options: Option[] }[] };

// 고른 값을 주소의 ?name=값에 넣는 선택 상자. 빈 값을 고르면 주소에서 뺍니다.
export default function ParamSelect({ name, label, value, groups }: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [pending, startTransition] = useTransition();
  const [shown, setShown] = useOptimistic(value); // 새 내용을 불러오는 동안에도 방금 고른 값을 보여 줍니다.

  function change(next: string) {
    const params = new URLSearchParams(searchParams);
    if (next) params.set(name, next);
    else params.delete(name);
    startTransition(() => {
      setShown(next);
      router.replace(params.size > 0 ? `${pathname}?${params}` : pathname, { scroll: false });
    });
  }

  const toOptions = (options: Option[]) =>
    options.map((option) => (
      <option key={option.value} value={option.value}>
        {option.label}
      </option>
    ));

  return (
    <label>
      {label}{" "}
      <select value={shown} aria-busy={pending} onChange={(event) => change(event.target.value)}>
        {groups.map((group, index) =>
          group.label ? (
            <optgroup key={group.label} label={group.label}>
              {toOptions(group.options)}
            </optgroup>
          ) : (
            <Fragment key={index}>{toOptions(group.options)}</Fragment>
          ),
        )}
      </select>
    </label>
  );
}
