// 夢実現シート ブランド情報取得API
// GET /api/dream/brand-context — 自社のビジョン・ミッション・バリュー（シートの横に添えて、会社の夢と自分の夢をつなぐ）
import { NextResponse } from 'next/server'
import { fetchDreamBrandContext } from '@/lib/dream/brand'
import { requireDreamMember } from '@/lib/dream/server'

export async function GET() {
  const auth = await requireDreamMember()
  if (auth.error) return auth.error
  try {
    return NextResponse.json(await fetchDreamBrandContext(auth.member.companyId))
  } catch (err) {
    console.error('[DreamBrandContext] エラー:', err)
    return NextResponse.json({ error: 'ブランド情報の取得に失敗しました' }, { status: 500 })
  }
}
