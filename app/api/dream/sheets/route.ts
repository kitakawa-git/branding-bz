// 夢実現シート 一覧・作成API（ポータルメンバー本人のみ・service_role 経由）
// GET  /api/dream/sheets — 自分のシート一覧（新しい順）
// POST /api/dream/sheets — 新しいシートを作る  body: { title? }
import { NextRequest, NextResponse } from 'next/server'
import { getSupabaseAdmin } from '@/lib/supabase-admin'
import { normalizePillars } from '@/lib/dream/sheet'
import { LIMITS, SHEET_COLUMNS, clip, requireDreamMember, rowToSheet } from '@/lib/dream/server'

/** 1人が持てるシートの上限（いたずら・誤操作で行が増え続けないように） */
const MAX_SHEETS_PER_MEMBER = 20

export async function GET() {
  const auth = await requireDreamMember()
  if (auth.error) return auth.error
  const { member } = auth

  const { data, error } = await getSupabaseAdmin()
    .from('dream_sheets')
    .select(SHEET_COLUMNS)
    .eq('profile_id', member.profileId)
    .eq('company_id', member.companyId)
    .order('updated_at', { ascending: false })
  if (error) {
    console.error('[DreamSheets GET] エラー:', error.message)
    return NextResponse.json({ error: 'シートの取得に失敗しました' }, { status: 500 })
  }
  return NextResponse.json({ sheets: (data || []).map(rowToSheet) })
}

export async function POST(request: NextRequest) {
  const auth = await requireDreamMember()
  if (auth.error) return auth.error
  const { member } = auth

  const body = await request.json().catch(() => ({}))
  const title = typeof body?.title === 'string' ? clip(body.title.trim(), LIMITS.title) : ''

  const admin = getSupabaseAdmin()
  const { count } = await admin
    .from('dream_sheets')
    .select('id', { count: 'exact', head: true })
    .eq('profile_id', member.profileId)
  if ((count ?? 0) >= MAX_SHEETS_PER_MEMBER) {
    return NextResponse.json(
      { error: `シートは1人${MAX_SHEETS_PER_MEMBER}枚までです。使わないシートを削除してください。` },
      { status: 400 },
    )
  }

  const { data, error } = await admin
    .from('dream_sheets')
    .insert({
      company_id: member.companyId,
      profile_id: member.profileId,
      title,
      pillars: normalizePillars([]),
    })
    .select(SHEET_COLUMNS)
    .single()
  if (error || !data) {
    console.error('[DreamSheets POST] エラー:', error?.message)
    return NextResponse.json({ error: 'シートの作成に失敗しました' }, { status: 500 })
  }
  return NextResponse.json({ sheet: rowToSheet(data) }, { status: 201 })
}
