import { supabase } from "./client";

const COVER_BUCKET = "bucket-seed";
// รูปปกโปรไฟล์ v2 (grill-me 2026-12-01) — วางไว้ใต้ public/seedbkk/profile/
// เพราะ storage policy "bucket-seed seedbkk uploads (authenticated)" อนุญาต
// โฟลเดอร์ชั้นที่ 3 แค่ profile/devotion/news/news-cover — ใช้ profile/cover/
// จึงอัปโหลดได้ทันทีโดยไม่ต้องแก้ policy
const COVER_PREFIX = "public/seedbkk/profile/cover";

// GIF อัปโหลดเป็นไฟล์ .gif ตามเดิม (ไม่ย่อ/แปลง — ผ่าน canvas แล้วภาพจะหยุด
// ขยับ) รูปอื่นถูกย่อเป็น JPEG มาแล้ว (2026-12-02)
export type CoverFileType = "jpg" | "gif";

const CONTENT_TYPES: Record<CoverFileType, string> = {
  jpg: "image/jpeg",
  gif: "image/gif",
};

function coverPath(lambId: string, type: CoverFileType): string {
  return `${COVER_PREFIX}/${lambId}.${type}`;
}

function publicUrlToPath(url: string): string | null {
  const marker = `/object/public/${COVER_BUCKET}/`;
  const idx = url.indexOf(marker);
  if (idx === -1) return null;
  return url.slice(idx + marker.length).split("?")[0];
}

/**
 * อัปโหลดรูปปกไปที่ `public/seedbkk/profile/cover/{lambId}.jpg|.gif`
 * ทับไฟล์เดิมของคนเดียวกัน คืน public URL พร้อม ?v= กันแคชรูปเก่า
 */
export async function uploadCover({
  blob,
  lambId,
  type = "jpg",
}: {
  blob: Blob;
  lambId: string;
  type?: CoverFileType;
}): Promise<string> {
  const path = coverPath(lambId, type);
  const { error } = await supabase.storage
    .from(COVER_BUCKET)
    .upload(path, blob, {
      contentType: CONTENT_TYPES[type],
      cacheControl: "3600",
      upsert: true,
    });
  if (error) throw error;

  const {
    data: { publicUrl },
  } = supabase.storage.from(COVER_BUCKET).getPublicUrl(path);
  return `${publicUrl}?v=${Date.now()}`;
}

/**
 * ลบไฟล์รูปปกที่เคยอัปโหลดไว้ใน Storage — ไม่ทำอะไรถ้าเป็นลิงก์ภายนอก
 * (เช่นรูปจาก Pexels ที่ใช้ลิงก์ตรง ไม่ได้ copy มาเก็บ)
 */
export async function deleteCoverByUrl(url: string): Promise<void> {
  const path = publicUrlToPath(url);
  if (!path) return;
  await supabase.storage.from(COVER_BUCKET).remove([path]);
}
