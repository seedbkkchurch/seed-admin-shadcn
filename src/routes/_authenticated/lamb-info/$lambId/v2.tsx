import { createFileRoute, redirect } from "@tanstack/react-router";
import { PROFILE_V2_TABS } from "@/features/lamb-info/components/v2/profile-v2-tab-config";

// เดิมเป็นที่อยู่ของโปรไฟล์ v2 ระหว่างทดลอง (2026-12-01) — v2 ย้ายไปเป็น
// หน้าหลัก /lamb-info/$lambId แล้ว (2026-12-02) เหลือไว้แค่ส่งต่อลิงก์เก่า
// ไปหน้าหลัก พร้อม ?tab= ถ้าเป็นแท็บที่มีจริง
export const Route = createFileRoute("/_authenticated/lamb-info/$lambId/v2")({
  beforeLoad: ({ params, search }) => {
    const raw = (search as { tab?: unknown }).tab;
    const tab = PROFILE_V2_TABS.find((t) => t === raw);
    throw redirect({
      to: "/lamb-info/$lambId",
      params: { lambId: params.lambId },
      search: tab ? { tab } : {},
      replace: true,
    });
  },
});
