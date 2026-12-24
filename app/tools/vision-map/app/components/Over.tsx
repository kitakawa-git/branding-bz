import type { Overflow } from '@/lib/vision-map/layout'

/** 入力欄のすぐ下に出す「あと○字」。文字は自動で縮めないので、削る量をここで伝える */
export function Over({ overflows, field }: { overflows: Overflow[]; field: string }) {
  const hit = overflows.find((o) => o.field === field)
  if (!hit) return null
  return (
    <p role="status" className="mt-1 text-sm font-bold text-red-600">
      紙面に入りきりません。あと{hit.over}字削ってください
    </p>
  )
}
