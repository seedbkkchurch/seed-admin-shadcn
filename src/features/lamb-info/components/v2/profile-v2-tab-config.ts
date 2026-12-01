// แท็บของโปรไฟล์ v2 (grill-me 2026-12-01) — แทน Portfolio | Services |
// Reviews | About ของดีไซน์ต้นฉบับ ค่าเหล่านี้คือค่า ?tab= ใน URL ด้วย
// (แยกไฟล์จาก profile-v2-tabs.tsx ให้ไฟล์คอมโพเนนต์ export แต่คอมโพเนนต์
// — fast refresh ทำงานได้)
export const PROFILE_V2_TABS = ["devotion", "growth", "gifts", "info"] as const;
export type ProfileV2Tab = (typeof PROFILE_V2_TABS)[number];

export const PROFILE_V2_TAB_LABELS: Record<ProfileV2Tab, string> = {
  devotion: "เฝ้าเดี่ยว",
  growth: "การเติบโต",
  gifts: "ของประทาน",
  info: "ข้อมูล",
};
