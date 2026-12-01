import { type ComponentProps } from "react";
import { TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";

// แถบแท็บแบบขีดเส้นใต้ตามต้นฉบับ: ไม่มีพื้นหลัง มีเส้นล่างบางๆ ตลอดแถว แท็บ
// ที่เลือกตัวหนาขึ้น + ขีดใต้ 2px สีตัวอักษร (inset box-shadow แบบต้นฉบับ)
// สีเปลี่ยนแบบ transition 0.16s เลื่อนซ้ายขวาได้บนจอแคบ
export function ProfileV2TabsList({
  className,
  ...props
}: ComponentProps<typeof TabsList>) {
  return (
    <TabsList
      className={cn(
        "no-scrollbar h-auto w-full justify-start gap-6 overflow-x-auto rounded-none border-b bg-transparent p-0 @3xl:gap-8",
        className,
      )}
      {...props}
    />
  );
}

export function ProfileV2TabsTrigger({
  className,
  ...props
}: ComponentProps<typeof TabsTrigger>) {
  return (
    <TabsTrigger
      className={cn(
        "h-auto flex-none rounded-none border-0 bg-transparent px-0 py-2 text-[15px] font-normal text-muted-foreground shadow-none transition-colors duration-150",
        "hover:text-foreground/80",
        "data-[state=active]:bg-transparent data-[state=active]:font-medium data-[state=active]:text-foreground data-[state=active]:shadow-[inset_0_-2px_0_0_var(--foreground)]",
        "dark:data-[state=active]:border-transparent dark:data-[state=active]:bg-transparent",
        "focus-visible:border-transparent focus-visible:ring-0 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring",
        className,
      )}
      {...props}
    />
  );
}
