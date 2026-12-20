// 夢実現シート PDF出力API（本人のシートのみ・A4横1枚）
// POST /api/dream/sheets/[id]/pdf
import { NextRequest, NextResponse } from 'next/server'
import { renderToBuffer } from '@react-pdf/renderer'
import { DreamPdfDocument } from '@/lib/dream/pdf-document'
import { countDoneActions, countFilledActions } from '@/lib/dream/sheet'
import { fetchOwnSheet, notFound, requireDreamMember } from '@/lib/dream/server'

type Ctx = { params: Promise<{ id: string }> }

export async function POST(_request: NextRequest, { params }: Ctx) {
  try {
    const auth = await requireDreamMember()
    if (auth.error) return auth.error
    const { id } = await params
    const sheet = await fetchOwnSheet(auth.member, id)
    if (!sheet) return notFound()
    if (!sheet.title.trim()) {
      return NextResponse.json({ error: '中心の夢が入力されていません' }, { status: 400 })
    }

    const generatedDate = new Date().toLocaleDateString('ja-JP', {
      timeZone: 'Asia/Tokyo', year: 'numeric', month: '2-digit', day: '2-digit',
    })
    const buffer = await renderToBuffer(
      DreamPdfDocument({
        data: {
          dream: sheet,
          pillars: sheet.pillars,
          generatedDate,
          doneCount: countDoneActions(sheet.pillars),
          actionCount: countFilledActions(sheet.pillars),
        },
      }),
    )
    const fileName = `dream-sheet-${generatedDate.replace(/\//g, '')}.pdf`
    return new NextResponse(new Uint8Array(buffer), {
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="${encodeURIComponent(fileName)}"`,
      },
    })
  } catch (err) {
    console.error('[DreamSheet PDF] エラー:', err)
    return NextResponse.json({ error: 'PDF生成に失敗しました' }, { status: 500 })
  }
}
