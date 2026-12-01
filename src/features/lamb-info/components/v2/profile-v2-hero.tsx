import { useMemo } from "react";
import { Sparkles } from "lucide-react";
import { AvatarUpload } from "@/components/avatar-upload";
import { Skeleton } from "@/components/ui/skeleton";
import { splitTags } from "@/lib/tag-color";
import { cn } from "@/lib/utils";
import { useBibleBooks } from "@/features/bible/data/queries";
import { useBibleReadingSummary } from "@/features/bible/data/reading-progress";
import {
  computeReadingProgress,
  formatPercent,
  type ReadTotals,
} from "@/features/bible/lib/reading-progress";
import { mergeGiftScores } from "../../data/gifts";
import { useGiftFromGod, useUpdateLambInfo } from "../../data/queries";
import { type LambInfoRow } from "../../data/schema";
import { useDevotionPeriodCounts } from "../../hooks/use-devotion-period-counts";
import { SocialLinks } from "../social-links";
import { ProfileCover } from "./profile-cover";

const ROLE_LABELS: Record<string, string> = {
  team_leader: "ทีมผู้รับใช้หลัก",
  cell_leader: "หัวหน้าแคร์",
};

// ชิปขอบบางพื้นการ์ด ทรงแคปซูล ตามแท็ก Film Scoring / Sound Design ของต้นฉบับ
const CHIP_CLASS =
  "inline-flex items-center gap-1 rounded-full border bg-card px-3 py-1 text-xs leading-snug";

function getInitials(row: LambInfoRow) {
  const source = row.nick_name || row.first_name || "?";
  return source.slice(0, 2).toUpperCase();
}

function formatYears(value: number | null) {
  if (value == null) return "–";
  return Number.isInteger(value) ? String(value) : value.toFixed(1);
}

// ความคืบหน้าการอ่านพระคัมภีร์ของลูกแกะคนนี้ (ไม่ใช่ของคนที่ล็อกอิน) —
// ใช้ hook/สูตรเดียวกับการ์ดในหน้า /spiritual และ /bible/progress: นับบทที่
// เคยอ่านอย่างน้อย 1 ครั้ง แยกพันธสัญญาเดิม (เล่ม 1-39) / ใหม่ (40-66)
// lamb_bible_reading เปิดให้ทุกคนที่ล็อกอินอ่านได้ ผู้นำจึงเห็นของลูกแกะได้
function useLambBibleProgress(lambId: string) {
  const books = useBibleBooks();
  const summary = useBibleReadingSummary(lambId);
  const progress = useMemo(
    () =>
      books.data && summary.data
        ? computeReadingProgress(books.data, summary.data)
        : null,
    [books.data, summary.data],
  );
  return progress;
}

function bibleStat(label: string, totals: ReadTotals | undefined) {
  return {
    label,
    value: totals ? `${formatPercent(totals)}%` : null,
    title: totals
      ? `${label} ${totals.read.toLocaleString()}/${totals.total.toLocaleString()} บท`
      : undefined,
  };
}

// แถบตัวเลข 4 ช่อง (ต้นฉบับ: Earned | Orders | Rehires | Ratings):
// เฝ้าเดี่ยวปีนี้ | ปีแห่งความเชื่อ | อ่านพันธสัญญาเดิม | อ่านพันธสัญญาใหม่
// (2026-12-02 เปลี่ยนสองช่องหลังจากบทเรียน x/18 / ชีวิตคริสเตียน x/36 เป็น
// ความคืบหน้าการอ่านพระคัมภีร์ตามที่ขอ — ความคืบหน้าบทเรียนยังดูได้ในกล่อง
// "การเติบโต" และแท็บการเติบโต) "เฝ้าเดี่ยวปีนี้" นับแบบเดียวกับกล่องตัวเลข
// ในหน้าประวัติเฝ้าเดี่ยว (useDevotionPeriodCounts)
function ProfileStatsStrip({
  row,
  className,
}: {
  row: LambInfoRow;
  className?: string;
}) {
  const { year, isPending } = useDevotionPeriodCounts(row.id);
  const bible = useLambBibleProgress(row.id);
  const stats: { label: string; value: string | null; title?: string }[] = [
    {
      label: "เฝ้าเดี่ยวปีนี้",
      value: isPending ? null : String(year),
    },
    { label: "ปีแห่งความเชื่อ", value: formatYears(row.years_of_faith) },
    bibleStat("อ่านพันธสัญญาเดิม", bible?.oldTestament),
    bibleStat("อ่านพันธสัญญาใหม่", bible?.newTestament),
  ];

  return (
    <dl
      aria-label="สรุปการเติบโต"
      className={cn(
        "grid w-full grid-cols-4 overflow-hidden rounded-[15px] border @3xl:max-w-[400px] @3xl:rounded-[10.5px]",
        className,
      )}
    >
      {stats.map((s) => (
        <div
          key={s.label}
          title={s.title}
          className="flex min-w-0 flex-col-reverse items-center justify-start gap-0.5 px-1 py-3 text-center"
        >
          {/* ป้ายยาว (อ่านพันธสัญญาเดิม/ใหม่) ขึ้นบรรทัดใหม่ได้บนจอแคบ */}
          <dt className="w-full text-[11px] leading-tight text-balance text-muted-foreground">
            {s.label}
          </dt>
          <dd className="text-base leading-tight font-medium tabular-nums">
            {s.value ?? <Skeleton className="mx-auto h-5 w-6" />}
          </dd>
        </div>
      ))}
    </dl>
  );
}

// ชิปใต้รูปปก: แท็ก + บุคลิกภาพ (MBTI) + ของประทานอันดับต้น 3 อัน (คะแนน > 0)
// แล้วไอคอนโซเชียลชิดขวาแทนหมุดตำแหน่งของต้นฉบับ (ไม่โชว์ที่อยู่ — ดูได้ใน
// แท็บข้อมูล) ตามที่ตกลงใน grill-me 2026-12-01
function ProfileChipsRow({
  row,
  className,
}: {
  row: LambInfoRow;
  className?: string;
}) {
  const { data: giftRow } = useGiftFromGod(row.id);
  const topGifts = useMemo(
    () =>
      mergeGiftScores(giftRow)
        .filter((g) => g.score > 0)
        .sort((a, b) => b.score - a.score)
        .slice(0, 3),
    [giftRow],
  );
  const tags = splitTags(row.tags);
  const personality = row.personality_type;

  return (
    // จอแคบ: ไอคอนโซเชียลลงบรรทัดใหม่ใต้ชิป (ข้างกันแล้วชิปบีบจนเรียงทีละ
    // บรรทัด) — จอกว้างอยู่ชิดขวาแถวเดียวกันตามต้นฉบับ
    <div
      className={cn(
        "flex flex-col gap-1 @3xl:flex-row @3xl:items-start @3xl:justify-between @3xl:gap-3",
        className,
      )}
    >
      <ul className="flex min-w-0 flex-1 flex-wrap gap-1.5">
        {tags.map((tag) => (
          <li key={`tag-${tag}`} className={CHIP_CLASS}>
            {tag}
          </li>
        ))}
        {personality && (
          <li
            className={CHIP_CLASS}
            title={personality.description_th ?? undefined}
          >
            {personality.code}
            {personality.description_th && (
              <span className="text-muted-foreground">
                {" "}
                · {personality.description_th}
              </span>
            )}
          </li>
        )}
        {topGifts.map((gift) => (
          <li key={gift.column} className={CHIP_CLASS}>
            <Sparkles className="size-3 text-violet-500" aria-hidden />
            {gift.name}
          </li>
        ))}
      </ul>
      <SocialLinks
        row={row}
        className="-ms-2 shrink-0 @3xl:ms-0 @3xl:-me-2 @3xl:-mt-1.5"
      />
    </div>
  );
}

type ProfileV2HeroProps = {
  row: LambInfoRow;
  canEdit: boolean;
};

// ส่วนหัวโปรไฟล์ v2 ตามโครงดีไซน์ Fastwork (grill-me 2026-12-01):
// - จอกว้าง (container ≥ 48rem): 2 คอลัมน์ 1fr / 1.05fr — ซ้าย = "โปรไฟล์ของ…"
//   + รูปกลม 72px มีจุดสถานะ + ชื่อ / ชื่อจริง · บทบาท · กลุ่มแคร์ / bio /
//   แถบตัวเลข, ขวา = รูปปก + แถวชิป
// - จอแคบ: รูปปกเต็มกว้างขึ้นก่อน → รูป+ชื่อ → bio → ตัวเลข → ชิป
// ใช้ container query (@3xl) ไม่ใช่ viewport เพราะความกว้างจริงขึ้นกับ sidebar
export function ProfileV2Hero({ row, canEdit }: ProfileV2HeroProps) {
  const updateLambInfo = useUpdateLambInfo();
  const fullName = [row.first_name, row.last_name].filter(Boolean).join(" ");
  const displayName = row.nick_name || fullName;
  const roleLabel = ROLE_LABELS[row.role];
  const isActive = row.status !== false;
  const bio = row.bio?.trim();

  return (
    <div className="grid gap-4 @3xl:grid-cols-[minmax(240px,1fr)_minmax(280px,1.05fr)] @3xl:gap-6 @3xl:py-2">
      {/* identity */}
      <div className="flex min-w-0 flex-col gap-3 px-4 @3xl:px-0">
        <p className="hidden text-sm text-muted-foreground @3xl:block">
          โปรไฟล์ของ {displayName}
        </p>
        <div className="flex items-center gap-4 @3xl:items-start @3xl:gap-[18px]">
          <div className="relative size-16 shrink-0 @3xl:size-[72px]">
            <AvatarUpload
              mode="immediate"
              disabled={!canEdit}
              className="size-full [&>*]:rounded-full!"
              imageUrl={row.profile_picture}
              initials={getInitials(row)}
              nickname={row.nick_name || row.first_name || "avatar"}
              lambId={row.id}
              onUploaded={(url) =>
                updateLambInfo.mutate({
                  id: row.id,
                  values: { profile_picture: url },
                })
              }
            />
            <span
              title={isActive ? "Active" : "Inactive"}
              className={cn(
                "pointer-events-none absolute end-0 bottom-0 z-10 size-[18px] rounded-full border-[2.25px] border-card",
                isActive ? "bg-green-700 dark:bg-green-500" : "bg-neutral-400",
              )}
            >
              <span className="sr-only">
                {isActive ? "สถานะ Active" : "สถานะ Inactive"}
              </span>
            </span>
          </div>
          <div className="flex min-w-0 flex-col gap-1.5 @3xl:gap-3">
            <h2 className="text-xl leading-tight font-semibold tracking-tight @3xl:text-[28px] @3xl:font-medium">
              {displayName}
            </h2>
            <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs text-muted-foreground">
              {fullName && (
                <span className="text-sm text-foreground @3xl:underline @3xl:underline-offset-2">
                  {fullName}
                </span>
              )}
              {roleLabel && (
                <>
                  <span aria-hidden>·</span>
                  <span className="text-[11px] font-medium tracking-wider uppercase opacity-70">
                    {roleLabel}
                  </span>
                </>
              )}
              <span aria-hidden>·</span>
              <span>{row.group_care_info?.name ?? "ไม่มีกลุ่ม"}</span>
            </div>
          </div>
        </div>
        {/* bio + ตัวเลข: จอกว้างเยื้องเข้าตามแนวชื่อ (72px รูป + 18px ช่องไฟ) */}
        <div className="flex flex-col gap-3 @3xl:ps-[90px]">
          {bio && (
            <p className="text-sm leading-relaxed whitespace-pre-line text-muted-foreground">
              {bio}
            </p>
          )}
          <ProfileStatsStrip row={row} />
        </div>
        {/* จอแคบ: ชิปอยู่ท้ายสุด (ต่อจากตัวเลข) */}
        <ProfileChipsRow row={row} className="@3xl:hidden" />
      </div>

      {/* cover block — จอแคบขึ้นก่อนเต็มกว้าง */}
      <div className="order-first flex min-w-0 flex-col gap-3 @3xl:order-none @3xl:pt-8">
        <ProfileCover row={row} canEdit={canEdit} />
        <ProfileChipsRow row={row} className="hidden @3xl:flex" />
      </div>
    </div>
  );
}
