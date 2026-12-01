import { getRouteApi, Link } from "@tanstack/react-router";
import { AlertCircle, ArrowLeft, History, UserPen } from "lucide-react";
import { ConfigDrawer } from "@/components/config-drawer";
import { Header } from "@/components/layout/header";
import { Main } from "@/components/layout/main";
import { ProfileDropdown } from "@/components/profile-dropdown";
import { Search } from "@/components/search";
import { ThemeSwitch } from "@/components/theme-switch";
import { BibleMusicButton } from "@/features/bible-music/components/bible-music-button";
import { useCanEditMentor } from "@/features/mentorship/data/queries";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent } from "@/components/ui/tabs";
import { useMyLamb } from "@/hooks/use-my-lamb";
import { useMyRoles } from "@/hooks/use-my-roles";
import { useLambInfoDetail } from "./data/queries";
import { type LambInfoRow } from "./data/schema";
import { DevotionSection } from "./components/devotion-section";
import { GiftsCard } from "./components/gifts-card";
import { GrowthProgressCard } from "./components/growth-progress-card";
import { LambInfoDialogs } from "./components/lamb-info-dialogs";
import { LambInfoProvider, useLambInfo } from "./components/lamb-info-provider";
import { MentorCard } from "./components/mentor-card";
import { DevotionMasonry } from "./components/v2/devotion-masonry";
import { GrowthSideList } from "./components/v2/growth-side-list";
import { ProfileInfoTab } from "./components/v2/profile-info-tab";
import { ProfileV2Hero } from "./components/v2/profile-v2-hero";
import {
  PROFILE_V2_TAB_LABELS,
  PROFILE_V2_TABS,
  type ProfileV2Tab,
} from "./components/v2/profile-v2-tab-config";
import {
  ProfileV2TabsList,
  ProfileV2TabsTrigger,
} from "./components/v2/profile-v2-tabs";

const route = getRouteApi("/_authenticated/lamb-info/$lambId/");

// เหมือน GROWTH_PROGRESS_EDITOR_ROLES ในหน้าเดิม (profile.tsx) — แก้ checklist
// การเติบโตได้เฉพาะเจ้าของโปรไฟล์ หรือ role กลุ่มนี้
const GROWTH_PROGRESS_EDITOR_ROLES = new Set([
  "cell_leader",
  "team_leader",
  "admin",
  "super_admin",
]);

function ProfileV2TopBar({ row }: { row: LambInfoRow }) {
  const { setOpen, setCurrentRow } = useLambInfo();
  return (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <Button variant="ghost" size="sm" asChild className="-ms-2">
        <Link to="/lamb-info">
          <ArrowLeft /> Lamb Info
        </Link>
      </Button>
      <div className="flex items-center gap-2">
        <Button variant="outline" size="sm" asChild>
          <Link to="/lamb-info/$lambId/v1" params={{ lambId: row.id }}>
            <History /> หน้าเดิม
          </Link>
        </Button>
        <Button
          size="sm"
          onClick={() => {
            setCurrentRow(row);
            setOpen("edit");
          }}
        >
          <UserPen /> Edit
        </Button>
      </div>
    </div>
  );
}

function ProfileV2Content({
  row,
  tab,
  onTabChange,
}: {
  row: LambInfoRow;
  tab: ProfileV2Tab;
  onTabChange: (tab: ProfileV2Tab) => void;
}) {
  const { data: myLamb } = useMyLamb();
  const { roles } = useMyRoles();
  const { data: canEditMentor } = useCanEditMentor();
  const isOwnProfile = !!myLamb && myLamb.id === row.id;
  const myRole = roles[0]?.code ?? null;
  const canEditGrowth =
    isOwnProfile || (!!myRole && GROWTH_PROGRESS_EDITOR_ROLES.has(myRole));

  return (
    <div className="flex flex-col gap-3">
      <ProfileV2TopBar row={row} />

      {/* shell (กรอบเทามน 28px + ขอบใน 8px) → panel (การ์ดมน 24px) ตาม
          ต้นฉบับ — สีใช้ token ของแอป (bg-muted / bg-card) โหมดมืดจึงตามธีม */}
      <div className="rounded-[28px] bg-muted p-2">
        <div className="@container overflow-hidden rounded-[24px] bg-card text-card-foreground animate-in fade-in-0 slide-in-from-bottom-2 duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:animate-none">
          <div className="flex flex-col gap-5 pb-5 @3xl:px-6 @3xl:pt-5 @3xl:pb-6">
            <ProfileV2Hero key={row.id} row={row} canEdit />

            <Tabs
              value={tab}
              onValueChange={(value) => onTabChange(value as ProfileV2Tab)}
              // การ์ดเดิมที่ใช้ซ้ำในแท็บ (DevotionSection, GrowthProgressCard,
              // MentorCard, GiftsCard) ปรับให้เข้าชุด v2 เฉพาะในหน้านี้: มุม
              // 16px เท่าแถว "การเติบโต" และไม่มีเงา — ไม่แตะไฟล์การ์ดเดิม
              // หน้าเดิม (v1) จึงหน้าตาเหมือนเดิม
              className="gap-5 px-4 @3xl:px-0 [&_[data-slot=card]]:rounded-2xl [&_[data-slot=card]]:shadow-none"
            >
              <ProfileV2TabsList>
                {PROFILE_V2_TABS.map((t) => (
                  <ProfileV2TabsTrigger key={t} value={t}>
                    {PROFILE_V2_TAB_LABELS[t]}
                  </ProfileV2TabsTrigger>
                ))}
              </ProfileV2TabsList>

              <TabsContent value="devotion" className="flex flex-col gap-6">
                {/* items-start: ไม่ให้กล่องว่าง "ยังไม่มีเฝ้าเดี่ยว" ยืดสูงตาม
                    คอลัมน์การเติบโตด้านขวา */}
                <div className="grid items-start gap-6 @4xl:grid-cols-[minmax(0,1.7fr)_minmax(280px,1fr)]">
                  <DevotionMasonry lambId={row.id} />
                  <GrowthSideList
                    row={row}
                    onViewAll={() => onTabChange("growth")}
                  />
                </div>
                <DevotionSection key={row.id} lambId={row.id} />
              </TabsContent>

              <TabsContent value="growth" className="flex flex-col gap-4">
                <GrowthProgressCard
                  lambId={row.id}
                  chapterProgress={row.lamb_lesson_ch18_progress ?? null}
                  lifeProgress={row.lamb_lesson_life_progress ?? null}
                  canEdit={canEditGrowth}
                />
                <MentorCard
                  lambId={row.id}
                  mentor={row.mentor}
                  canEdit={!!canEditMentor}
                />
              </TabsContent>

              <TabsContent value="gifts">
                <GiftsCard
                  key={row.id}
                  lambId={row.id}
                  isOwnProfile={isOwnProfile}
                />
              </TabsContent>

              <TabsContent value="info">
                <ProfileInfoTab row={row} />
              </TabsContent>
            </Tabs>
          </div>
        </div>
      </div>
    </div>
  );
}

function ProfileV2Skeleton() {
  return (
    <div className="flex flex-col gap-3">
      <Skeleton className="h-8 w-40" />
      <div className="rounded-[28px] bg-muted p-2">
        <div className="space-y-4 rounded-[24px] bg-card p-6">
          <div className="grid gap-6 md:grid-cols-2">
            <div className="flex gap-4">
              <Skeleton className="size-[72px] rounded-full" />
              <div className="flex-1 space-y-3">
                <Skeleton className="h-7 w-48" />
                <Skeleton className="h-4 w-64" />
                <Skeleton className="h-14 w-full max-w-[340px]" />
              </div>
            </div>
            <Skeleton className="h-40 w-full rounded-xl" />
          </div>
          <Skeleton className="h-9 w-full" />
          <Skeleton className="h-64 w-full rounded-2xl" />
        </div>
      </div>
    </div>
  );
}

// โปรไฟล์ลูกแกะเวอร์ชัน 2 — ดีไซน์แบบโปรไฟล์ Fastwork (grill-me 2026-12-01)
// เป็นหน้าหลักที่ /lamb-info/$lambId ตั้งแต่ 2026-12-02 (หน้าเดิมสำรองไว้ที่
// /lamb-info/$lambId/v1) ดูการตัดสินใจใน route ($lambId/index.tsx) และ
// คอมเมนต์ใน components/v2/
// สิทธิ์แก้ไขเหมือนหน้าเดิมทุกอย่าง: ใครเข้าหน้านี้ได้ (เจ้าของ + ผู้นำ ตาม
// guard ของ route) ก็แก้รูป/รูปปก/ข้อมูลได้
export function LambInfoProfileV2() {
  const { lambId } = route.useParams();
  const { tab } = route.useSearch();
  const navigate = route.useNavigate();
  const { data, isPending, isError, error } = useLambInfoDetail(lambId);

  const handleTabChange = (next: ProfileV2Tab) => {
    navigate({
      search: (prev) => ({
        ...prev,
        tab: next === "devotion" ? undefined : next,
      }),
      replace: true,
      resetScroll: false,
    });
  };

  return (
    <LambInfoProvider>
      <Header fixed>
        <Search className="me-auto" />
        <BibleMusicButton className="rounded-full" />
        <ThemeSwitch />
        <ConfigDrawer />
        <ProfileDropdown />
      </Header>

      <Main className="flex flex-1 flex-col gap-4 sm:gap-6">
        {isError ? (
          <Alert variant="destructive">
            <AlertCircle />
            <AlertTitle>Couldn&apos;t load this profile.</AlertTitle>
            <AlertDescription>
              {error instanceof Error ? error.message : "Something went wrong."}
            </AlertDescription>
          </Alert>
        ) : isPending ? (
          <ProfileV2Skeleton />
        ) : (
          <ProfileV2Content
            row={data}
            tab={tab ?? "devotion"}
            onTabChange={handleTabChange}
          />
        )}
      </Main>

      <LambInfoDialogs />
    </LambInfoProvider>
  );
}
