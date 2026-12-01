import { z } from "zod";
import { createFileRoute, redirect } from "@tanstack/react-router";
import { LambInfoProfileV2 } from "@/features/lamb-info/profile-v2";
import { PROFILE_V2_TABS } from "@/features/lamb-info/components/v2/profile-v2-tab-config";
import { checkCanAccessLambProfile } from "@/features/user-roles/data/queries";

// แท็บที่เลือกเก็บใน URL (?tab=) — กด back กลับมาหรือแชร์ลิงก์แล้วเปิดตรง
// แท็บเดิม (grill-me 2026-12-01) ไม่ใส่ = แท็บเฝ้าเดี่ยว
const profileSearchSchema = z.object({
  tab: z.enum(PROFILE_V2_TABS).optional().catch(undefined),
});

// โปรไฟล์ลูกแกะ — ใช้ดีไซน์ v2 (แบบโปรไฟล์ Fastwork) เป็นหน้าหลักตั้งแต่
// 2026-12-02 หน้าเดิมย้ายไปเก็บสำรองที่ $lambId/v1.tsx
export const Route = createFileRoute("/_authenticated/lamb-info/$lambId/")({
  validateSearch: profileSearchSchema,
  // member/visitor ดูได้แค่ profile ตัวเอง (lambId ตรงกับของตัวเองเท่านั้น)
  // — คนอื่น (admin/team_leader/cell_leader/super_admin) ดูได้ทุกโปรไฟล์
  // เหมือนเดิม (ดู sidebar-data.ts hiddenForRoles + grill-me 2026-08-23)
  beforeLoad: async ({ params }) => {
    const canAccess = await checkCanAccessLambProfile(params.lambId);
    if (!canAccess) {
      throw redirect({ to: "/403" });
    }
  },
  component: LambInfoProfileV2,
});
