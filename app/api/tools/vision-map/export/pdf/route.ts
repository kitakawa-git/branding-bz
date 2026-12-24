// ビジョンマップ PDF出力API
// POST /api/tools/vision-map/export/pdf  { map: VisionMapData }
//
// 登録（ログイン）していれば、Free でも、会社の審査前でも保存できる（2026-12-24 北川さん決定）。
// ほかの構築ツールの pdfExport（Standard 以上）とは別の扱い。プランで変わるのは隅の「branding.bz」だけ。
// 入力はサーバーに保存しない。
import { NextRequest, NextResponse } from 'next/server'
import { renderToBuffer } from '@react-pdf/renderer'
import { requireCaller } from '@/lib/auth/caller'
import { can } from '@/lib/billing/entitlements'
import { fetchCompanyPlan } from '@/lib/billing/guard'
import { VisionMapPdfDocument } from '@/app/tools/vision-map/app/components/VisionMapPdfDocument'
import { loadFontMetrics } from '@/lib/vision-map/fonts'
import { layoutVisionMap } from '@/lib/vision-map/layout'
import { missingParts, normalizeVisionMap } from '@/lib/vision-map/types'

export async function POST(request: NextRequest) {
  try {
    const caller = await requireCaller(request)
    if (caller.error) return caller.error

    const body = await request.json().catch(() => null)
    const map = normalizeVisionMap(body?.map)

    const missing = missingParts(map)
    if (missing.length) {
      return NextResponse.json({ error: `${missing.join('・')}がまだ入っていません` }, { status: 400 })
    }

    const branded = !can(await fetchCompanyPlan(caller.companyId), 'visionMapUnbranded')
    const page = layoutVisionMap(map, await loadFontMetrics(map.font), { branded })
    if (page.overflows.length) {
      const o = page.overflows[0]
      return NextResponse.json({ error: `文字が紙面に入りきっていません（${o.label}：あと${o.over}字）` }, { status: 400 })
    }

    const title = map.company.trim() ? `ビジョンマップ ${map.company.trim()}` : 'ビジョンマップ'
    const buffer = await renderToBuffer(
      VisionMapPdfDocument({ ops: page.ops, font: map.font, logoSrc: map.logo?.src ?? null, title }),
    )
    return new NextResponse(new Uint8Array(buffer), {
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename*=UTF-8''${encodeURIComponent(`${title}.pdf`)}`,
        'Cache-Control': 'no-store',
      },
    })
  } catch (err) {
    console.error('[VisionMap PDF Export] エラー:', err)
    return NextResponse.json({ error: 'PDFの作成に失敗しました' }, { status: 500 })
  }
}
