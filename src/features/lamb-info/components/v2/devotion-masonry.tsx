import { useMemo } from "react";
import { Link } from "@tanstack/react-router";
import { format, parseISO } from "date-fns";
import { ArrowUpRight, NotebookPen } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { DEVOTION_CONTENT_TYPE_LABELS } from "../../data/devotion-schema";
import { useLambDevotionHistory } from "../../data/queries";
import { htmlToPlainTextSnippet } from "../../lib/devotion-share-snippet";

const PREVIEW_COUNT = 9;

// พื้นการ์ดเฝ้าเดี่ยวที่ไม่มีรูป — วนตามลำดับให้กริดไม่จืด
const TEXT_CARD_TONES = [
  "from-teal-500/15 to-emerald-500/5 dark:from-teal-400/20",
  "from-violet-500/15 to-fuchsia-500/5 dark:from-violet-400/20",
  "from-amber-500/15 to-rose-500/5 dark:from-amber-400/20",
] as const;

type DevotionMasonryProps = {
  lambId: string;
};

// กริด masonry ของแท็บเฝ้าเดี่ยว (แทน Portfolio ของต้นฉบับ, grill-me
// 2026-12-01): เฝ้าเดี่ยว/คำเทศนาล่าสุด 9 รายการที่ผู้ดูมีสิทธิ์อ่าน
// (รายการส่วนตัวของคนอื่นถูก RLS ซ่อนอยู่แล้ว) — มีรูป = การ์ดรูปสูงตามสัดส่วน
// รูปจริง, ไม่มีรูป = การ์ดหัวข้อ + เนื้อหาย่อบนพื้นสีอ่อน กดแล้วเปิดหน้าอ่าน
// CSS columns 2 → 3 คอลัมน์ตามความกว้าง container
export function DevotionMasonry({ lambId }: DevotionMasonryProps) {
  const { data: entries, isPending } = useLambDevotionHistory(lambId);

  // useLambDevotionHistory เรียงเก่า → ใหม่ — กลับด้านแล้วตัด 9 อันล่าสุด
  const latest = useMemo(
    () => (entries ?? []).slice().reverse().slice(0, PREVIEW_COUNT),
    [entries],
  );

  if (isPending) {
    return (
      <div className="columns-2 gap-3 @2xl:columns-3 @2xl:gap-4">
        {[220, 280, 140, 200, 260, 180].map((h, i) => (
          <Skeleton
            key={i}
            className="mb-3 w-full break-inside-avoid rounded-2xl @2xl:mb-4"
            style={{ height: h }}
          />
        ))}
      </div>
    );
  }

  if (latest.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-dashed px-6 py-14 text-center text-muted-foreground">
        <NotebookPen className="size-8 opacity-60" />
        <p className="text-sm">ยังไม่มีเฝ้าเดี่ยวที่แสดงได้</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="columns-2 gap-3 @2xl:columns-3 @2xl:gap-4">
        {latest.map((entry, index) => {
          const image = entry.image_urls[0];
          const typeLabel =
            entry.content_type !== "devotion"
              ? DEVOTION_CONTENT_TYPE_LABELS[entry.content_type]
              : null;
          const dateLabel = format(parseISO(entry.devotion_date), "d MMM yyyy");

          return (
            <Link
              key={entry.id}
              to="/lamb-info/devotion/$devotionId"
              params={{ devotionId: entry.id }}
              className="group relative mb-3 block break-inside-avoid overflow-hidden rounded-2xl bg-muted outline-offset-2 focus-visible:outline-2 focus-visible:outline-ring @2xl:mb-4"
            >
              {image ? (
                <>
                  <img
                    src={image}
                    alt={entry.title}
                    loading="lazy"
                    className="block h-auto w-full transition-transform duration-500 ease-out group-hover:scale-[1.04] motion-reduce:transition-none"
                  />
                  {/* แถบไล่เฉดล่าง (ต้นฉบับ .fade) เข้มขึ้นให้อ่านหัวข้อได้ */}
                  <span className="pointer-events-none absolute inset-x-0 bottom-0 h-2/5 bg-gradient-to-b from-transparent to-black/60" />
                  <span className="absolute inset-x-0 bottom-0 flex flex-col gap-0.5 p-3 text-white">
                    <span className="text-[11px] opacity-80">
                      {dateLabel}
                      {typeLabel && ` · ${typeLabel}`}
                    </span>
                    <span className="line-clamp-2 text-sm leading-snug font-medium">
                      {entry.title}
                    </span>
                  </span>
                </>
              ) : (
                <span
                  className={cn(
                    "flex min-h-40 flex-col gap-2 bg-gradient-to-br p-4 transition-colors group-hover:bg-muted/60",
                    TEXT_CARD_TONES[index % TEXT_CARD_TONES.length],
                  )}
                >
                  <span className="text-[11px] text-muted-foreground">
                    {dateLabel}
                    {typeLabel && ` · ${typeLabel}`}
                  </span>
                  <span className="text-base leading-snug font-medium">
                    {entry.title}
                  </span>
                  <span className="line-clamp-4 text-sm leading-relaxed text-muted-foreground">
                    {htmlToPlainTextSnippet(entry.content_html, 160)}
                  </span>
                </span>
              )}
            </Link>
          );
        })}
      </div>
      <Link
        to="/lamb-info/$lambId/devotion"
        params={{ lambId }}
        className="inline-flex items-center gap-1 self-end text-sm font-medium hover:underline"
      >
        ดูประวัติเฝ้าเดี่ยวทั้งหมด <ArrowUpRight className="size-4" />
      </Link>
    </div>
  );
}
