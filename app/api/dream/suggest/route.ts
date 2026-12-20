// 夢実現シート AI提案API（ポータルメンバーのみ）
// POST /api/dream/suggest
//   mode='pillars' … 中心の夢から、8つの柱のうち足りない分を提案
//   mode='actions' … 1つの柱について、8つの行動のうち足りない分を提案
// body: { mode, dream: {title, why, deadline}, pillars, pillarIndex?, count }
// 提案を返すだけで保存はしない（画面で空欄に差し込み、通常の保存で書く）。
import { NextRequest, NextResponse } from 'next/server'
import { callClaude } from '@/lib/claude-api'
import { ACTION_COUNT, PILLAR_COUNT, normalizeDream, normalizePillars, parseStringList } from '@/lib/dream/sheet'
import { fetchDreamBrandContext, formatBrandContextForPrompt } from '@/lib/dream/brand'
import { requireDreamMember } from '@/lib/dream/server'

const COMMON_RULES = `あなたは社員一人ひとりの夢の実現に伴走するコーチです。社員が「9×9の目標展開シート」（中心に夢、その周りに夢を支える8つの柱、各柱の周りにその柱を実現する8つの行動）を作るのを手伝います。
共通の約束:
- 夢は社員本人のもの。仕事・キャリアの夢でも、暮らしや個人の夢でもよい。本人の言葉を尊重し、夢そのものを否定したり言い換えたりしない。
- 会社のブランド情報（ビジョン・バリュー）が渡されたら、夢が仕事やキャリアに関わる場合に限り、それに沿う柱・行動を含めてよい。個人的な夢なら会社に無理に結び付けない。
- 実在の人物名・企業名・商品名は出さない。
- 回答はJSONのみ。前後に説明文やマークダウンのコードブロックを付けない。`

const PILLARS_PROMPT = `${COMMON_RULES}

今回の作業: 中心の夢を実現するために必要な「柱」（要素・テーマ）を提案する。
- 柱どうしが重ならないよう、夢に合った異なる側面から選ぶ（例: 能力・仕組み・人とのつながり・お金・健康・発信・学び・習慣 など。夢の性質に合わせて取捨選択する）。
- 1つの柱は体言止めの短い言葉、12字以内。
- すでに決まっている柱があれば、それと重ならない柱だけを、指定された数だけ出す。

出力JSONスキーマ: {"pillars": ["柱", "..."]}`

const ACTIONS_PROMPT = `${COMMON_RULES}

今回の作業: 指定された1つの柱を実現するための「行動」を提案する。
- 1つの行動は「〜する」で終わる1文、20字以内。
- 後から「やったか・やっていないか」を判定できる具体さにする。可能なら頻度・回数・期限・量を入れる（例:「毎朝10分ストレッチする」「月に1冊、専門書を読む」）。
- 「頑張る」「意識する」「徹底する」だけで終わる抽象的な行動は出さない。
- 同じ柱にすでにある行動、他の柱の行動と重ならないようにする。
- 指定された数だけ出す。

出力JSONスキーマ: {"actions": ["行動", "..."]}`

function clampCount(n: unknown, max: number): number {
  const v = typeof n === 'number' && Number.isFinite(n) ? Math.floor(n) : max
  return Math.min(Math.max(v, 1), max)
}

export async function POST(request: NextRequest) {
  const auth = await requireDreamMember()
  if (auth.error) return auth.error

  try {
    const body = await request.json().catch(() => ({}))
    const mode = body?.mode
    const dream = normalizeDream(body?.dream)
    const pillars = normalizePillars(body?.pillars)
    if (!dream.title.trim()) {
      return NextResponse.json({ error: '中心の夢を入力してください' }, { status: 400 })
    }

    const brand = formatBrandContextForPrompt(await fetchDreamBrandContext(auth.member.companyId))

    const parts: string[] = ['## 中心の夢', `- 夢: ${dream.title.trim()}`]
    if (dream.why.trim()) parts.push(`- なぜ叶えたいか: ${dream.why.trim()}`)
    if (dream.deadline.trim()) parts.push(`- いつまでに: ${dream.deadline.trim()}`)

    let system: string
    let key: 'pillars' | 'actions'
    let count: number

    if (mode === 'pillars') {
      system = PILLARS_PROMPT
      key = 'pillars'
      count = clampCount(body.count, PILLAR_COUNT)
      const fixed = pillars.map((p) => p.title.trim()).filter(Boolean)
      parts.push('', '## すでに決まっている柱', fixed.length ? fixed.map((t) => `- ${t}`).join('\n') : '（なし）')
      parts.push('', `上記と重ならない柱を${count}個、JSONで提案してください。`)
    } else if (mode === 'actions') {
      const idx = typeof body.pillarIndex === 'number' ? body.pillarIndex : -1
      const target = pillars[idx]
      if (!target || !target.title.trim()) {
        return NextResponse.json({ error: '柱が見つかりません。先に柱を入力してください' }, { status: 400 })
      }
      system = ACTIONS_PROMPT
      key = 'actions'
      count = clampCount(body.count, ACTION_COUNT)
      parts.push('', '## 8つの柱', pillars.map((p, i) => `${i + 1}. ${p.title.trim() || '（未定）'}`).join('\n'))
      parts.push('', `## 今回の柱: ${target.title.trim()}`)
      const existing = target.actions.map((a) => a.trim()).filter(Boolean)
      parts.push('この柱にすでにある行動:', existing.length ? existing.map((a) => `- ${a}`).join('\n') : '（なし）')
      const otherActions = pillars
        .filter((_, i) => i !== idx)
        .flatMap((p) => p.actions.map((a) => a.trim()).filter(Boolean))
      if (otherActions.length) {
        parts.push('', '他の柱にある行動（重複を避ける）:', otherActions.map((a) => `- ${a}`).join('\n'))
      }
      parts.push('', `「${target.title.trim()}」を実現する行動を${count}個、JSONで提案してください。`)
    } else {
      return NextResponse.json({ error: 'mode が不正です' }, { status: 400 })
    }

    const response = await callClaude({
      system: [system, brand].filter(Boolean).join('\n\n'),
      userMessage: parts.join('\n'),
      maxTokens: 1500,
    })

    const list = parseStringList(response, key)
    if (!list || list.length === 0) {
      console.error('[DreamSuggest] JSONパースエラー:', response.substring(0, 300))
      return NextResponse.json({ error: 'AIの応答を解析できませんでした。再度お試しください。' }, { status: 500 })
    }
    return NextResponse.json({ [key]: list.slice(0, count) })
  } catch (err) {
    console.error('[DreamSuggest] エラー:', err)
    return NextResponse.json({ error: 'AI提案の取得に失敗しました' }, { status: 500 })
  }
}
