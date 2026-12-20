// 夢実現シート 取得・保存・削除API（本人のシートのみ）
// GET    /api/dream/sheets/[id]
// PATCH  /api/dream/sheets/[id]  body: { title?, why?, deadline?, pillars? }（送った項目だけ更新）
// DELETE /api/dream/sheets/[id]
import { NextRequest, NextResponse } from 'next/server'
import { getSupabaseAdmin } from '@/lib/supabase-admin'
import {
  LIMITS, SHEET_COLUMNS, clip, fetchOwnSheet, notFound, requireDreamMember, rowToSheet, sanitizePillars,
} from '@/lib/dream/server'

type Ctx = { params: Promise<{ id: string }> }

export async function GET(_request: NextRequest, { params }: Ctx) {
  const auth = await requireDreamMember()
  if (auth.error) return auth.error
  const { id } = await params
  const sheet = await fetchOwnSheet(auth.member, id)
  if (!sheet) return notFound()
  return NextResponse.json({ sheet })
}

export async function PATCH(request: NextRequest, { params }: Ctx) {
  const auth = await requireDreamMember()
  if (auth.error) return auth.error
  const { member } = auth
  const { id } = await params

  const body = await request.json().catch(() => null)
  if (!body || typeof body !== 'object') {
    return NextResponse.json({ error: '保存する内容がありません' }, { status: 400 })
  }

  const update: Record<string, unknown> = {}
  for (const key of ['title', 'why', 'deadline'] as const) {
    if (typeof body[key] === 'string') update[key] = clip(body[key], LIMITS[key])
  }
  if (body.pillars !== undefined) update.pillars = sanitizePillars(body.pillars)
  if (Object.keys(update).length === 0) {
    return NextResponse.json({ error: '保存する内容がありません' }, { status: 400 })
  }
  update.updated_at = new Date().toISOString()

  const { data, error } = await getSupabaseAdmin()
    .from('dream_sheets')
    .update(update)
    .eq('id', id)
    .eq('profile_id', member.profileId)
    .eq('company_id', member.companyId)
    .select(SHEET_COLUMNS)
    .maybeSingle()
  if (error) {
    console.error('[DreamSheet PATCH] エラー:', error.message)
    return NextResponse.json({ error: '保存に失敗しました' }, { status: 500 })
  }
  if (!data) return notFound()
  return NextResponse.json({ sheet: rowToSheet(data) })
}

export async function DELETE(_request: NextRequest, { params }: Ctx) {
  const auth = await requireDreamMember()
  if (auth.error) return auth.error
  const { member } = auth
  const { id } = await params

  const { data, error } = await getSupabaseAdmin()
    .from('dream_sheets')
    .delete()
    .eq('id', id)
    .eq('profile_id', member.profileId)
    .eq('company_id', member.companyId)
    .select('id')
  if (error) {
    console.error('[DreamSheet DELETE] エラー:', error.message)
    return NextResponse.json({ error: '削除に失敗しました' }, { status: 500 })
  }
  if (!data || data.length === 0) return notFound()
  return NextResponse.json({ deleted: true })
}
