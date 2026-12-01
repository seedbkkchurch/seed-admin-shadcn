import { useRef, useState } from "react";
import {
  Camera,
  ImagePlay,
  ImagePlus,
  Loader2,
  Search,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { resizeForArticle } from "@/lib/image-resize";
import { deleteCoverByUrl, uploadCover } from "@/lib/supabase/cover";
import { cn } from "@/lib/utils";
import { useUpdateLambInfo } from "../../data/queries";
import { type LambInfoRow } from "../../data/schema";
import { GiphyPickerDialog } from "../giphy-picker-dialog";
import { PexelsPickerDialog } from "../pexels-picker-dialog";

// GIF รองรับตั้งแต่ 2026-12-02 (ทั้งอัปโหลดเองและเลือกจาก GIPHY)
const ACCEPTED_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"];
// เท่ากับ limit ของ bucket-seed (เหมือน avatar-upload.tsx)
const MAX_FILE_BYTES = 10 * 1024 * 1024;
const COVER_MAX_DIMENSION = 1600;

// พื้นไล่เฉดตอนยังไม่ตั้งรูปปก — เลือกจาก id ให้คนเดิมได้สีเดิมเสมอ
const FALLBACK_GRADIENTS = [
  "from-violet-600 via-fuchsia-500 to-rose-400",
  "from-teal-600 via-emerald-500 to-lime-400",
  "from-sky-600 via-indigo-500 to-violet-500",
  "from-amber-500 via-orange-500 to-rose-500",
  "from-rose-600 via-pink-500 to-orange-300",
  "from-cyan-600 via-sky-500 to-indigo-400",
] as const;

function pickGradient(seed: string) {
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = (hash * 31 + seed.charCodeAt(i)) | 0;
  }
  return FALLBACK_GRADIENTS[Math.abs(hash) % FALLBACK_GRADIENTS.length];
}

type ProfileCoverProps = {
  row: Pick<LambInfoRow, "id" | "cover_url" | "nick_name" | "first_name">;
  canEdit: boolean;
  className?: string;
};

// รูปปกโปรไฟล์ v2 (grill-me 2026-12-01): lamb_info.cover_url — ว่าง = พื้น
// ไล่เฉด ปุ่มกล้องกลมมุมขวาล่าง (สไตล์ปุ่มกลมดำโปร่งของต้นฉบับ) เปิดเมนู
// เลือกจาก Pexels / เลือก GIF จาก GIPHY (ทั้งสองใช้ลิงก์ตรง ไม่ copy มาเก็บ
// เหมือน ArticleEditor — ข้อกำหนด GIPHY ห้ามเก็บไฟล์เอง) / อัปโหลดเอง (รูปนิ่ง
// ย่อด้านยาวไม่เกิน 1600px, GIF อัปโหลดตามเดิมให้ยังขยับได้) / ลบรูปปก —
// สิทธิ์เหมือนปุ่มแก้ไขอื่นในหน้านี้
export function ProfileCover({ row, canEdit, className }: ProfileCoverProps) {
  const updateLambInfo = useUpdateLambInfo();
  const inputRef = useRef<HTMLInputElement>(null);
  const [pexelsOpen, setPexelsOpen] = useState(false);
  const [giphyOpen, setGiphyOpen] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const isBusy = isUploading || updateLambInfo.isPending;
  const name = row.nick_name || row.first_name || "";

  const saveCover = async (url: string | null) => {
    const previous = row.cover_url;
    await updateLambInfo.mutateAsync({ id: row.id, values: { cover_url: url } });
    // ไฟล์เดิมใน Storage ไม่ได้ใช้แล้ว (เปลี่ยนเป็น Pexels หรือลบ) — ลบทิ้ง
    // ยกเว้นตอนอัปโหลดทับ path เดิม (url ใหม่ชี้ไฟล์เดียวกัน)
    if (previous && previous.split("?")[0] !== url?.split("?")[0]) {
      await deleteCoverByUrl(previous).catch(() => undefined);
    }
  };

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!ACCEPTED_TYPES.includes(file.type)) {
      toast.error("รองรับเฉพาะไฟล์ JPG, PNG, WebP หรือ GIF เท่านั้น");
      return;
    }
    if (file.size > MAX_FILE_BYTES) {
      toast.error("ขนาดไฟล์ต้องไม่เกิน 10MB");
      return;
    }
    setIsUploading(true);
    try {
      // GIF ห้ามผ่าน resizeForArticle (วาดลง canvas แล้วเหลือเฟรมเดียว
      // เป็น JPEG) — อัปโหลดไฟล์เดิมไปเลย จำกัดแค่ 10MB ตามด้านบน
      const url =
        file.type === "image/gif"
          ? await uploadCover({ blob: file, lambId: row.id, type: "gif" })
          : await uploadCover({
              blob: await resizeForArticle(file, COVER_MAX_DIMENSION),
              lambId: row.id,
            });
      await saveCover(url);
      toast.success("อัปเดตรูปปกแล้ว");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "อัปโหลดรูปปกไม่สำเร็จ");
    } finally {
      setIsUploading(false);
    }
  };

  // รูปจาก Pexels / GIF จาก GIPHY — บันทึกลิงก์ตรงลง cover_url เลย
  const saveFromPicker = (url: string) => {
    saveCover(url)
      .then(() => toast.success("อัปเดตรูปปกแล้ว"))
      .catch((err: unknown) =>
        toast.error(err instanceof Error ? err.message : "บันทึกรูปปกไม่สำเร็จ"),
      );
  };

  const handleRemove = async () => {
    try {
      await saveCover(null);
      toast.success("ลบรูปปกแล้ว");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "ลบรูปปกไม่สำเร็จ");
    }
  };

  return (
    <div
      className={cn(
        // สูงขึ้นตามที่ขอ 2026-12-02: จอกว้าง 160 → 240px, จอแคบ 361:169 → 16:9
        "relative w-full overflow-hidden bg-muted aspect-video max-h-72 @3xl:aspect-auto @3xl:h-60 @3xl:max-h-none @3xl:rounded-xl",
        className,
      )}
    >
      {row.cover_url ? (
        <img
          src={row.cover_url}
          alt={name ? `รูปปกของ ${name}` : "รูปปก"}
          className="size-full object-cover"
        />
      ) : (
        <div
          aria-hidden
          className={cn("size-full bg-gradient-to-br", pickGradient(row.id))}
        >
          {/* ลายจุดจางๆ ทับพื้นไล่เฉด ให้ดูมีมิติ */}
          <div className="size-full bg-[radial-gradient(circle_at_1px_1px,rgb(255_255_255/0.22)_1px,transparent_0)] bg-[length:14px_14px]" />
        </div>
      )}

      {canEdit && (
        <>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                disabled={isBusy}
                aria-label="เปลี่ยนรูปปก"
                title="เปลี่ยนรูปปก"
                className="absolute end-3 bottom-3 flex size-9 items-center justify-center rounded-full bg-black/55 text-white backdrop-blur-sm transition-colors hover:bg-black/70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-wait"
              >
                {isBusy ? (
                  <Loader2 className="size-[18px] animate-spin" />
                ) : (
                  <Camera className="size-[18px]" />
                )}
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onSelect={() => setPexelsOpen(true)}>
                <Search /> เลือกรูปจาก Pexels
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={() => setGiphyOpen(true)}>
                <ImagePlay /> เลือก GIF จาก GIPHY
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={() => inputRef.current?.click()}>
                <ImagePlus /> อัปโหลดรูป / GIF
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                variant="destructive"
                disabled={!row.cover_url}
                onSelect={handleRemove}
              >
                <Trash2 /> ลบรูปปก
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          <input
            ref={inputRef}
            type="file"
            accept={ACCEPTED_TYPES.join(",")}
            className="sr-only"
            tabIndex={-1}
            onChange={handleFile}
          />
          <PexelsPickerDialog
            open={pexelsOpen}
            onOpenChange={setPexelsOpen}
            hint="คลิกรูปเพื่อตั้งเป็นรูปปก"
            onSelect={(photo) => {
              setPexelsOpen(false);
              saveFromPicker(photo.imageUrl);
            }}
          />
          <GiphyPickerDialog
            open={giphyOpen}
            onOpenChange={setGiphyOpen}
            title="เลือก GIF เป็นรูปปก"
            description="คลิก GIF เพื่อตั้งเป็นรูปปก — ภาพจะขยับได้บนหน้าโปรไฟล์"
            onSelect={(gif) => {
              setGiphyOpen(false);
              saveFromPicker(gif.gifUrl);
            }}
          />
        </>
      )}
    </div>
  );
}
