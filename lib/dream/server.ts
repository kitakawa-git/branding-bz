// 夢実現シート API の共通処理（サーバー専用）。
// シートは本人だけのもの。他人のシートは存在の有無も教えないため 404 にそろえる。
import { NextResponse } from 'next/server'
import { getSupabaseAdmin } from '@/lib/supabase-admin'
import { getMemberContext, type MemberContext } from '@/lib/learning/auth'
import { normalizeDream, normalizePillars, type DreamCore, type DreamPillar } from './sheet'

export type DreamSheet = DreamCore & {
  id: string
  pillars: DreamPillar[]
  created_at: string
  updated_at: string
}

type Row = {
  id: string
  title: string | null
  why: string | null
  deadline: string | null
  pillars: unknown
  created_at: string
  updated_at: string
  profile_id?: string
}

export const SHEET_COLUMNS = 'id, title, why, deadline, pillars, created_at, updated_at, profile_id'

export function rowToSheet(row: Row): DreamSheet {
  return {
    id: row.id,
    ...normalizeDream(row),
    pillars: normalizePillars(row.pillars),
    created_at: row.created_at,
    updated_at: row.updated_at,
  }
}

/** ポータルのメンバーだけ通す（管理者でも members に行が無ければ使えない＝ポータルの他機能と同じ） */
export async function requireDreamMember(): Promise<
  { error: NextResponse; member?: undefined } | { error?: undefined; member: MemberContext }
> {
  const member = await getMemberContext()
  if (!member) return { error: NextResponse.json({ error: '権限がありません' }, { status: 401 }) }
  return { member }
}

/** 本人のシートを1枚読む。無い・他人のものは null */
export async function fetchOwnSheet(member: MemberContext, id: string): Promise<DreamSheet | null> {
  const { data } = await getSupabaseAdmin()
    .from('dream_sheets')
    .select(SHEET_COLUMNS)
    .eq('id', id)
    .eq('profile_id', member.profileId)
    .eq('company_id', member.companyId)
    .maybeSingle()
  return data ? rowToSheet(data as Row) : null
}

export const notFound = () => NextResponse.json({ error: 'シートが見つかりません' }, { status: 404 })

/** 文字数の上限（DB を守るための上限。画面の目安はもっと短い） */
export const LIMITS = { title: 200, why: 2000, deadline: 100, cell: 200 } as const

export function clip(s: string, max: number): string {
  return s.length > max ? s.slice(0, max) : s
}

/** PATCH で受けた pillars を、形と長さをそろえて保存用にする */
export function sanitizePillars(raw: unknown): DreamPillar[] {
  return normalizePillars(raw).map((p) => {
    const actions = p.actions.map((a) => clip(a, LIMITS.cell))
    return {
      title: clip(p.title, LIMITS.cell),
      actions,
      done: p.done.map((d, j) => d && actions[j].trim() !== ''),
    }
  })
}
