import type { DreamCore, DreamPillar } from '@/lib/dream/sheet'

/** /api/dream/sheets が返すシート（lib/dream/server の DreamSheet と同じ形） */
export type DreamSheet = DreamCore & {
  id: string
  pillars: DreamPillar[]
  created_at: string
  updated_at: string
}

/** /api/dream/brand-context が返す会社のブランド情報 */
export type DreamBrandContext = {
  companyName: string
  visionCopy: string
  vision: string
  mission: string
  values: string[]
}
