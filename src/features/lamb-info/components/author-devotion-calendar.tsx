import { type ReactNode, useCallback, useMemo, useState } from "react";
import {
  eachDayOfInterval,
  endOfMonth,
  format,
  isSameMonth,
  startOfMonth,
} from "date-fns";
import { Skeleton } from "@/components/ui/skeleton";
import { useLambDevotionActivity } from "../data/queries";
import "./devotion-wired-calendar";

// ปฏิทินเฝ้าเดี่ยวของเจ้าของการ์ดในป๊อปอัปบนการ์ดหน้าฟีด (grill-me
// 2026-12-01) — หน้าตาลายมือของ wired-elements วงกลมแดงทุกวันที่เฝ้าเดี่ยว
// เกณฑ์เดียวกับปฏิทิน/heatmap ในหน้า /spiritual: เฉพาะ content_type =
// devotion, รวมรายการส่วนตัว (view lamb_devotion_activity — ไม่มีเนื้อหา),
// อิง devotion_date ดูอย่างเดียว เปิดที่เดือนปัจจุบัน ย้อนได้ถึงเดือนแรกที่
// เฝ้าเดี่ยว สรุป "เฝ้า x/y วัน" ของเดือนที่ดูอยู่ (เดือนนี้นับถึงวันนี้)
export function AuthorDevotionCalendar({
  lambId,
  today,
  header,
}: {
  lambId: string;
  today: Date;
  header: ReactNode;
}) {
  const [month, setMonth] = useState(() => startOfMonth(today));
  const { data: activity, isPending } = useLambDevotionActivity(lambId);

  const marked = useMemo(
    () =>
      [
        ...new Set(
          (activity ?? [])
            .filter((entry) => entry.content_type === "devotion")
            .map((entry) => entry.devotion_date),
        ),
      ].sort(),
    [activity],
  );

  const todayMonth = format(today, "yyyy-MM");
  const startMonth =
    marked.length && marked[0].slice(0, 7) < todayMonth
      ? marked[0].slice(0, 7)
      : todayMonth;

  const summary = useMemo(() => {
    const days = eachDayOfInterval({
      start: startOfMonth(month),
      end: isSameMonth(month, today) ? today : endOfMonth(month),
    });
    const markedSet = new Set(marked);
    const done = days.filter((d) =>
      markedSet.has(format(d, "yyyy-MM-dd")),
    ).length;
    return { done, total: days.length };
  }, [month, today, marked]);

  // React 19: ref callback คืนฟังก์ชันล้างได้ — ฟัง "monthchange" จาก << >>
  const calendarRef = useCallback(
    (el: HTMLElementTagNameMap["devotion-wired-calendar"] | null) => {
      if (!el) return;
      const onMonthChange = (event: Event) =>
        setMonth((event as CustomEvent<Date>).detail);
      el.addEventListener("monthchange", onMonthChange);
      return () => el.removeEventListener("monthchange", onMonthChange);
    },
    [],
  );

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2 border-b pb-2">
        {header}
        {!isPending && (
          <span className="shrink-0 text-xs text-muted-foreground">
            เฝ้า {summary.done}/{summary.total} วัน
          </span>
        )}
      </div>
      {isPending ? (
        <Skeleton className="h-[248px] w-full" />
      ) : (
        <devotion-wired-calendar
          ref={calendarRef}
          marked={marked}
          startMonth={startMonth}
          endMonth={todayMonth}
          aria-label="ปฏิทินเฝ้าเดี่ยว"
        />
      )}
    </div>
  );
}
