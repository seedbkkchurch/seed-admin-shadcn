import "wired-elements/lib/wired-fab.js";

// ลงทะเบียน <wired-fab> (ปุ่มกลมลายมือของ wired-elements) + type สำหรับ JSX
// ใช้เป็นหน้าตาปุ่มปฏิทินบนการ์ดหน้าฟีดเฝ้าเดี่ยว (ขอเปลี่ยน 2026-12-01)

declare module "react" {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace JSX {
    interface IntrinsicElements {
      "wired-fab": DetailedHTMLProps<HTMLAttributes<HTMLElement>, HTMLElement>;
    }
  }
}
