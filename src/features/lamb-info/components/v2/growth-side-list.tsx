import { type ReactNode } from "react";
import growthExperimentsImg from "@/assets/growth/growth-experiments.webp";
import growthReadingImg from "@/assets/growth/growth-reading.webp";
import growthReflectingImg from "@/assets/growth/growth-reflecting.webp";
import { cn } from "@/lib/utils";
import {
  CHRISTIAN_LIFE_LESSONS_PART1,
  CHRISTIAN_LIFE_LESSONS_PART2,
  GROWTH_LESSONS,
  type GrowthLesson,
} from "../../data/lessons";
import { type LambInfoRow } from "../../data/schema";

type GrowthRowProps = {
  thumb: ReactNode;
  title: string;
  meta: ReactNode;
  progress?: number; // 0..1
  onClick: () => void;
};

// แถวแบบ "Services" ของต้นฉบับ: กรอบบางมน 16px, รูปย่อซ้าย 4:3 มน 12px,
// หัวข้อตัดบรรทัดเดียว + บรรทัดรอง — hover แล้วขอบเข้มขึ้น
function GrowthRow({ thumb, title, meta, progress, onClick }: GrowthRowProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex w-full items-center gap-4 rounded-2xl border bg-card p-2.5 text-start transition-colors hover:border-foreground/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
    >
      <span className="relative aspect-[4/3] w-[104px] shrink-0 overflow-hidden rounded-xl @5xl:w-[132px]">
        {thumb}
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-1">
        <span className="truncate text-[15px] leading-snug font-medium">
          {title}
        </span>
        <span className="text-xs leading-snug text-muted-foreground">
          {meta}
        </span>
        {progress !== undefined && (
          <span className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-muted">
            <span
              className="block h-full rounded-full bg-teal-500 transition-[width] duration-700"
              style={{ width: `${Math.round(progress * 100)}%` }}
            />
          </span>
        )}
      </span>
    </button>
  );
}

// รูปย่อของหลักสูตร = ภาพลายเส้นขาวดำ (ชุด Transhumans ที่ผู้ใช้ส่งมา
// 2026-12-02 แทนไอคอนบนพื้นไล่เฉดเดิม) บนพื้นสีอ่อนประจำหลักสูตร — ภาพเป็น
// PNG พื้นโปร่งใสเส้นดำ จึงต้องเป็นพื้นสว่างทั้งโหมดสว่าง/มืด ไม่งั้นเส้น
// หายในโหมดมืด ป้าย x/18 มุมขวาล่างแทนตัวเลขใหญ่เดิม
function CourseThumb({
  image,
  done,
  total,
  tone,
  badgeTone,
}: {
  image: string;
  done: number;
  total: number;
  tone: string;
  badgeTone: string;
}) {
  return (
    <span className={cn("relative block size-full bg-gradient-to-br", tone)}>
      <img
        src={image}
        alt=""
        loading="lazy"
        className="absolute inset-x-0 bottom-0 mx-auto h-[92%] w-auto object-contain object-bottom"
      />
      <span
        className={cn(
          "absolute end-1.5 bottom-1.5 rounded-full bg-white/90 px-1.5 py-0.5 text-[11px] leading-none font-semibold tabular-nums shadow-sm",
          badgeTone,
        )}
      >
        {done}/{total}
      </span>
    </span>
  );
}

function nextLessonText(lessons: GrowthLesson[], done: number, word: string) {
  if (done >= lessons.length) return "เรียนครบแล้ว 🎉";
  const next = lessons[done];
  return `ถัดไป: ${word}ที่ ${next.id} ${next.title}`;
}

type GrowthSideListProps = {
  row: LambInfoRow;
  onViewAll: () => void;
};

// กล่องขวาของแท็บเฝ้าเดี่ยว (แทน "Services" ของต้นฉบับ, grill-me 2026-12-01):
// สรุปหลักสูตร 18 บท / ลักษณะชีวิตคริสเตียน ตอน 1-2 เป็นแถวพร้อมรูปย่อ กดแถว
// ไหนหรือ "ดูทั้งหมด" ก็สลับไปแท็บการเติบโต (มีเช็คลิสต์เต็ม) — แถวพี่เลี้ยง
// เอาออกแล้ว 2026-12-02 ตามที่ขอ (การ์ดพี่เลี้ยงยังอยู่ในแท็บการเติบโต)
export function GrowthSideList({ row, onViewAll }: GrowthSideListProps) {
  const chapter = row.lamb_lesson_ch18_progress ?? 0;
  const life = row.lamb_lesson_life_progress ?? 0;
  const part1 = Math.min(life, 18);
  const part2 = Math.max(life - 18, 0);

  return (
    <section className="flex flex-col gap-3" aria-label="การเติบโต">
      <div className="flex items-center justify-between">
        <h3 className="text-base leading-6 font-medium">การเติบโต</h3>
        <button
          type="button"
          onClick={onViewAll}
          className="text-[15px] leading-6 font-medium hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          ดูทั้งหมด
        </button>
      </div>
      <GrowthRow
        onClick={onViewAll}
        title="บทเรียน 18 บท"
        meta={nextLessonText(GROWTH_LESSONS, chapter, "บท")}
        progress={chapter / 18}
        thumb={
          <CourseThumb
            image={growthExperimentsImg}
            done={chapter}
            total={18}
            tone="from-teal-50 to-emerald-100"
            badgeTone="text-teal-700"
          />
        }
      />
      <GrowthRow
        onClick={onViewAll}
        title="ลักษณะชีวิตคริสเตียน ตอน 1"
        meta={nextLessonText(CHRISTIAN_LIFE_LESSONS_PART1, part1, "หัวข้อ")}
        progress={part1 / 18}
        thumb={
          <CourseThumb
            image={growthReadingImg}
            done={part1}
            total={18}
            tone="from-sky-50 to-indigo-100"
            badgeTone="text-sky-700"
          />
        }
      />
      <GrowthRow
        onClick={onViewAll}
        title="ลักษณะชีวิตคริสเตียน ตอน 2"
        meta={nextLessonText(CHRISTIAN_LIFE_LESSONS_PART2, part2, "หัวข้อ")}
        progress={part2 / 18}
        thumb={
          <CourseThumb
            image={growthReflectingImg}
            done={part2}
            total={18}
            tone="from-violet-50 to-fuchsia-100"
            badgeTone="text-violet-700"
          />
        }
      />
    </section>
  );
}
