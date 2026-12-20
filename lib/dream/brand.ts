// 夢実現シートが参照する「会社のブランド情報」（サーバー専用）。
// 画面に会社のビジョン・バリューを添えるときと、AI提案で柱・行動を会社の価値観に沿わせるときに使う。
// philosophy_elements は service_role で読む（呼び出し側で本人・自社の確認を済ませてから呼ぶこと）。
import { getSupabaseAdmin } from '@/lib/supabase-admin'
import { fetchPhilosophy } from '@/lib/brand/philosophy'
import { splitBrandCopy } from '@/lib/brand-mvv'

export type DreamBrandContext = {
  companyName: string
  /** ビジョンのキャッチコピー（先頭段落）。画面に添える */
  visionCopy: string
  vision: string
  mission: string
  values: string[]
}

export const EMPTY_BRAND_CONTEXT: DreamBrandContext = {
  companyName: '', visionCopy: '', vision: '', mission: '', values: [],
}

export async function fetchDreamBrandContext(companyId: string | null | undefined): Promise<DreamBrandContext> {
  if (!companyId) return EMPTY_BRAND_CONTEXT
  const admin = getSupabaseAdmin()
  const [{ data: company }, philosophy] = await Promise.all([
    admin.from('companies').select('name').eq('id', companyId).maybeSingle(),
    fetchPhilosophy(admin, companyId),
  ])
  const vision = (philosophy.vision ?? '').trim()
  return {
    companyName: (company?.name as string | undefined) ?? '',
    visionCopy: splitBrandCopy(vision).copy,
    vision,
    mission: (philosophy.mission ?? '').trim(),
    values: philosophy.values.map((v) => v.name.trim()).filter(Boolean),
  }
}

/** AI へ渡す「会社のブランド情報」の文章。何も無ければ空文字 */
export function formatBrandContextForPrompt(ctx: DreamBrandContext): string {
  const lines: string[] = []
  if (ctx.companyName) lines.push(`- 会社名: ${ctx.companyName}`)
  if (ctx.vision) lines.push(`- ビジョン: ${ctx.vision.replace(/\s+/g, ' ')}`)
  if (ctx.mission) lines.push(`- ミッション: ${ctx.mission.replace(/\s+/g, ' ')}`)
  if (ctx.values.length) lines.push(`- バリュー: ${ctx.values.join('、')}`)
  return lines.length ? ['## 利用者の会社のブランド情報（参考）', ...lines].join('\n') : ''
}
