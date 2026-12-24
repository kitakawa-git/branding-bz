// ビジョンマップの言葉を、ブランド方針（philosophy_elements）へ反映する。
//
// ⚠️ 行は消さない。次の2つを壊さないため:
//   - 行を消すと、トリガーで element_relations が道連れになり、目標（goals）との結びつきも外れる
//   - Good Action は投稿の分類を「行動指針の題名の文字」で持っている。題名が変わると過去の投稿とつながらない
// マップに無い既存のバリュー・行動指針は、そのまま残す（消すのはブランド方針の画面で行う）。
import type { SupabaseClient } from '@supabase/supabase-js'
import { combineBrandCopy } from '@/lib/brand-mvv'
import type { VisionMapData, VisionMapItem } from '@/lib/vision-map/types'

export type ConnectKey = 'mission' | 'vision' | 'values' | 'actions'
export const CONNECT_KEYS: ConnectKey[] = ['mission', 'vision', 'values', 'actions']

export type ElementRow = {
  id: string
  element_type: string
  title: string | null
  body: string | null
  sort_order: number | null
}

type ListPlan = {
  /** 既存の行を書き換える */
  update: { id: string; title: string; body: string; oldTitle: string }[]
  /** 新しく足す */
  insert: { title: string; body: string }[]
  /** 既存にあって、マップに無い（触らない） */
  untouched: string[]
}

export type ConnectPlan = {
  mission: { id: string | null; before: string; after: string } | null
  vision: { id: string | null; before: string; after: string } | null
  values: ListPlan | null
  actions: ListPlan | null
}

/**
 * 1件ずつ、どの行に書くかを決める。
 * 読み込んだときの行 ID → 同じ題名 → 新規 の順。中身が同じ行は書き換えに数えない。
 */
function planList(items: VisionMapItem[], rows: ElementRow[]): ListPlan | null {
  const wanted = items
    .map((it) => ({ id: it.id, title: it.title.trim(), body: it.body.trim() }))
    .filter((it) => it.title)
  if (!wanted.length) return null
  const left = new Map(rows.map((r) => [r.id, r]))
  const matched = new Map<number, ElementRow>()
  const take = (i: number, row: ElementRow | undefined) => {
    if (!row) return
    matched.set(i, row)
    left.delete(row.id)
  }
  wanted.forEach((it, i) => it.id && take(i, left.get(it.id)))
  wanted.forEach((it, i) => {
    if (!matched.has(i)) take(i, [...left.values()].find((r) => (r.title ?? '').trim() === it.title))
  })
  const plan: ListPlan = { update: [], insert: [], untouched: [] }
  wanted.forEach((it, i) => {
    const row = matched.get(i)
    if (!row) {
      plan.insert.push({ title: it.title, body: it.body })
      return
    }
    // マップで説明を空にしていても、登録済みの説明は消さない
    const body = it.body || (row.body ?? '')
    if ((row.title ?? '').trim() === it.title && (row.body ?? '').trim() === body.trim()) return
    plan.update.push({ id: row.id, title: it.title, body, oldTitle: (row.title ?? '').trim() })
  })
  plan.untouched = [...left.values()].map((r) => (r.title ?? '').trim()).filter(Boolean)
  return plan
}

/** 登録済みの行と見比べて、何が変わるかを出す。DB には触らない（画面の確認表示と、保存の両方で使う） */
export function buildConnectPlan(map: VisionMapData, rows: ElementRow[]): ConnectPlan {
  const of = (type: string) => rows.filter((r) => r.element_type === type)
  const single = (type: 'mission' | 'vision') => {
    const after = combineBrandCopy(map[type].copy, map[type].body)
    if (!after) return null
    const row = of(type)[0]
    return { id: row?.id ?? null, before: (row?.body ?? '').trim(), after }
  }
  return {
    mission: single('mission'),
    vision: single('vision'),
    values: planList(map.values, of('value')),
    actions: planList(map.actions, of('action_guideline')),
  }
}

/** 登録済みの内容を書き換える項目（確認が要るもの） */
export function overwrites(plan: ConnectPlan, keys: ConnectKey[]): ConnectKey[] {
  return keys.filter((k) => {
    if (k === 'mission' || k === 'vision') {
      const p = plan[k]
      return !!p && p.before !== '' && p.before !== p.after
    }
    return (plan[k]?.update.length ?? 0) > 0
  })
}

export async function fetchElementRows(admin: SupabaseClient, companyId: string): Promise<ElementRow[]> {
  const { data, error } = await admin
    .from('philosophy_elements')
    .select('id, element_type, title, body, sort_order')
    .eq('company_id', companyId)
    .in('element_type', ['mission', 'vision', 'value', 'action_guideline'])
    .order('sort_order', { ascending: true })
  if (error) throw error
  return (data ?? []) as ElementRow[]
}

/** 選んだ項目だけを書き込む。途中で失敗しても、もう一度実行すれば残りが入る（同じ題名は二重に足さない） */
export async function applyConnectPlan(
  admin: SupabaseClient,
  companyId: string,
  plan: ConnectPlan,
  rows: ElementRow[],
  keys: ConnectKey[],
): Promise<void> {
  const now = new Date().toISOString()
  const update = async (id: string, values: { title: string | null; body: string }) => {
    const { error } = await admin
      .from('philosophy_elements')
      .update({ ...values, status: 'published', updated_at: now })
      .eq('id', id)
      .eq('company_id', companyId)
    if (error) throw error
  }
  const insert = async (list: { element_type: string; title: string | null; body: string; sort_order: number }[]) => {
    if (!list.length) return
    const { error } = await admin
      .from('philosophy_elements')
      .insert(list.map((r) => ({ company_id: companyId, status: 'published', ...r })))
    if (error) throw error
  }

  for (const key of ['mission', 'vision'] as const) {
    const p = keys.includes(key) ? plan[key] : null
    if (!p || p.before === p.after) continue
    if (p.id) await update(p.id, { title: null, body: p.after })
    else await insert([{ element_type: key, title: null, body: p.after, sort_order: 0 }])
  }
  for (const key of ['values', 'actions'] as const) {
    const p = keys.includes(key) ? plan[key] : null
    if (!p) continue
    const type = key === 'values' ? 'value' : 'action_guideline'
    for (const u of p.update) await update(u.id, { title: u.title, body: u.body })
    const last = Math.max(-1, ...rows.filter((r) => r.element_type === type).map((r) => r.sort_order ?? 0))
    await insert(p.insert.map((r, i) => ({ element_type: type, title: r.title, body: r.body, sort_order: last + 1 + i })))
  }
}
