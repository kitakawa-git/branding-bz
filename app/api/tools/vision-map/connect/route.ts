// ビジョンマップ — 本体連携API
// GET  /api/tools/vision-map/connect — 自社の登録内容（理念・ロゴ・色・書体）と、反映できるかどうか
// POST /api/tools/vision-map/connect { map, keys, confirm } — 選んだ項目をブランド方針へ反映
//
// 作成と PDF は審査前でも使えるが、反映は審査のあと（2026-12-24 北川さん決定）。
// 会社は必ずセッションから決める。クライアントから会社やユーザーの ID は受け取らない。
import { NextRequest, NextResponse } from 'next/server'
import { requireCaller, requireCompanyAdmin } from '@/lib/auth/caller'
import { can } from '@/lib/billing/entitlements'
import { fetchCompanyPlan, guardCompanyFeature } from '@/lib/billing/guard'
import { parseFontsFromDB } from '@/lib/brand-fonts'
import { getSupabaseAdmin } from '@/lib/supabase-admin'
import {
  CONNECT_KEYS,
  applyConnectPlan,
  buildConnectPlan,
  fetchElementRows,
  overwrites,
  type ConnectKey,
} from '@/lib/tools/vision-map-connect'
import { resolveMapFont } from '@/lib/vision-map/fonts'
import { isHexColor, normalizeVisionMap } from '@/lib/vision-map/types'

type Palette = Record<string, { hex?: string }[] | undefined>

export async function GET(request: NextRequest) {
  try {
    const caller = await requireCaller(request)
    if (caller.error) return caller.error
    if (!caller.companyId) {
      // 参加リクエストの承認待ちなど。PDF は保存できるが、会社の情報は出さない
      return NextResponse.json({ hasCompany: false, isAdmin: false, approved: false, unbranded: false })
    }

    const admin = getSupabaseAdmin()
    const [companyRes, visualsRes, rows, plan] = await Promise.all([
      admin.from('companies').select('name, logo_url, brand_color_primary, approval_status').eq('id', caller.companyId).maybeSingle(),
      admin.from('brand_visuals').select('color_palette, fonts').eq('company_id', caller.companyId).maybeSingle(),
      fetchElementRows(admin, caller.companyId),
      fetchCompanyPlan(caller.companyId),
    ])
    const company = companyRes.data
    const palette = (visualsRes.data?.color_palette ?? {}) as Palette
    const hexes = (key: string) => (Array.isArray(palette[key]) ? palette[key]! : []).map((c) => c?.hex).filter(isHexColor)
    const brand = hexes('brand_colors')
    const main = brand[0] ?? null
    const accent = hexes('accent_colors')[0] ?? brand[1] ?? hexes('secondary_colors')[0] ?? null

    return NextResponse.json({
      hasCompany: true,
      isAdmin: caller.isAdmin,
      approved: company?.approval_status === 'active',
      unbranded: can(plan, 'visionMapUnbranded'),
      company: {
        name: company?.name ?? '',
        logoUrl: company?.logo_url ?? null,
        mainColor: main,
        accentColor: accent,
        font: visualsRes.data?.fonts ? resolveMapFont(parseFontsFromDB(visualsRes.data.fonts).primary_font.japanese) : null,
      },
      rows,
    })
  } catch (err) {
    console.error('[VisionMapConnect GET] エラー:', err)
    return NextResponse.json({ error: '登録内容を読み込めませんでした' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const caller = await requireCompanyAdmin(request)
    if (caller.error) return caller.error

    const body = await request.json().catch(() => null)
    const map = normalizeVisionMap(body?.map)
    const requested: unknown[] = Array.isArray(body?.keys) ? body.keys : []
    const keys = CONNECT_KEYS.filter((k) => requested.includes(k))
    const confirmed: unknown[] = Array.isArray(body?.confirm) ? body.confirm : []
    if (!keys.length) return NextResponse.json({ error: '反映する項目を選んでください' }, { status: 400 })

    const admin = getSupabaseAdmin()
    const { data: company } = await admin
      .from('companies').select('approval_status').eq('id', caller.companyId).maybeSingle()
    if (company?.approval_status !== 'active') {
      return NextResponse.json({ error: 'ブランド方針への反映は、ご登録内容の審査が終わると使えるようになります' }, { status: 403 })
    }
    const denied = await guardCompanyFeature(caller.companyId, 'portalSync')
    if (denied) return denied

    const rows = await fetchElementRows(admin, caller.companyId)
    const plan = buildConnectPlan(map, rows)
    // 登録済みの内容を書き換える項目は、画面で確認した印が無ければ止める（画面を開いたあとに誰かが直した場合も含む）
    const needsConfirm: ConnectKey[] = overwrites(plan, keys).filter((k) => !confirmed.includes(k))
    if (needsConfirm.length) {
      return NextResponse.json({ error: '登録済みの内容が変わります。確認してください。', needsConfirm, rows }, { status: 409 })
    }

    await applyConnectPlan(admin, caller.companyId, plan, rows, keys)
    return NextResponse.json({ ok: true, rows: await fetchElementRows(admin, caller.companyId) })
  } catch (err) {
    console.error('[VisionMapConnect POST] エラー:', err)
    return NextResponse.json({ error: 'ブランド方針への反映に失敗しました' }, { status: 500 })
  }
}
