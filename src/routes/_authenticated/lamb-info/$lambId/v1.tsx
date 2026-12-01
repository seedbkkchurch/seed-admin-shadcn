import { createFileRoute, redirect } from "@tanstack/react-router";
import { LambInfoProfile } from "@/features/lamb-info/profile";
import { checkCanAccessLambProfile } from "@/features/user-roles/data/queries";

// หน้าโปรไฟล์ดีไซน์เดิม เก็บไว้สำรองหลังสลับให้ v2 เป็นหน้าหลัก
// (2026-12-02) — เข้าได้จากปุ่ม "หน้าเดิม" บนหน้าหลัก guard สิทธิ์เดียวกัน
export const Route = createFileRoute("/_authenticated/lamb-info/$lambId/v1")({
  beforeLoad: async ({ params }) => {
    const canAccess = await checkCanAccessLambProfile(params.lambId);
    if (!canAccess) {
      throw redirect({ to: "/403" });
    }
  },
  component: LambInfoProfile,
});
