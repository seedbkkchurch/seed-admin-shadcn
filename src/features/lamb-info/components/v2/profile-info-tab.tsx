import { type ReactNode } from "react";
import { format } from "date-fns";
import { type LambInfoRow } from "../../data/schema";

function InfoField({ label, value }: { label: string; value: ReactNode }) {
  const empty = value === null || value === undefined || value === "";
  return (
    <div className="min-w-0">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="mt-1 text-sm break-words">
        {empty ? <span className="text-muted-foreground/70">–</span> : value}
      </dd>
    </div>
  );
}

function InfoSection({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <section className="rounded-2xl border bg-card p-4 @3xl:p-5">
      <h3 className="mb-4 text-base leading-6 font-medium">{title}</h3>
      <dl className="grid grid-cols-1 gap-x-6 gap-y-4 @xl:grid-cols-2 @4xl:grid-cols-3">
        {children}
      </dl>
    </section>
  );
}

// แท็บ "ข้อมูล" ของโปรไฟล์ v2 (แทน About ของต้นฉบับ, grill-me 2026-12-01):
// ฟิลด์เดียวกับการ์ดข้อมูลทั่วไป/จิตวิญญาณของหน้าเดิม แต่จัดเป็นกล่องมน
// ขอบบางแบบต้นฉบับ — แสดงอย่างเดียว แก้ผ่านปุ่ม Edit ด้านบน
export function ProfileInfoTab({ row }: { row: LambInfoRow }) {
  const personality = row.personality_type;
  return (
    <div className="flex flex-col gap-4">
      <InfoSection title="ข้อมูลทั่วไป">
        <InfoField label="ชื่อเล่น" value={row.nick_name} />
        <InfoField
          label="ชื่อ-นามสกุล"
          value={[row.first_name, row.last_name].filter(Boolean).join(" ")}
        />
        <InfoField label="เพศ" value={row.gender} />
        <InfoField
          label="วันเกิด"
          value={
            row.birthday ? format(new Date(row.birthday), "d MMM yyyy") : null
          }
        />
        <InfoField label="อายุ" value={row.age} />
        <InfoField label="อาชีพ" value={row.job} />
        <InfoField label="อีเมล" value={row.email} />
        <InfoField label="เบอร์โทร" value={row.phone} />
        <InfoField label="กลุ่มแคร์" value={row.group_care_info?.name} />
        <InfoField label="ความสนใจ" value={row.interesting} />
        <InfoField label="อาหารที่ชอบ" value={row.favorite_food} />
        <InfoField label="อาหารที่ไม่ชอบ" value={row.unfavorite_food} />
        <InfoField label="ที่อยู่" value={row.address} />
      </InfoSection>
      <InfoSection title="ข้อมูลฝ่ายจิตวิญญาณ">
        <InfoField label="ปีแห่งความเชื่อ" value={row.years_of_faith} />
        <InfoField
          label="ทิโมธี"
          value={row.is_timote == null ? null : row.is_timote ? "ใช่" : "ไม่ใช่"}
        />
        <InfoField
          label="บุคลิกภาพ"
          value={
            personality
              ? personality.description_th
                ? `${personality.code} — ${personality.description_th}`
                : personality.code
              : null
          }
        />
        <InfoField label="คริสตจักรเดิม" value={row.previous_church} />
        <InfoField label="หมายเหตุ" value={row.remark} />
      </InfoSection>
    </div>
  );
}
