// ビジョンマップ（構築ツール）のデータと、受け取った値の整形。
// 画面・PDF・反映の3か所が同じ形を使う。React や DB に依存しない。

export type VisionMapItem = {
  /** 登録済みのブランド方針から読み込んだ行の ID。反映のとき同じ行を更新するために持ち回る */
  id?: string
  title: string
  body: string
}

export const LAYOUT_IDS = ['A', 'B', 'C', 'D'] as const
export type VisionMapLayoutId = (typeof LAYOUT_IDS)[number]

export type VisionMapData = {
  company: string
  mission: { copy: string; body: string }
  vision: { copy: string; body: string }
  values: VisionMapItem[]
  actions: VisionMapItem[]
  /** 要素と要素をつなぐ問い。行動指針 → バリュー → ミッション → ビジョン の矢印に添える */
  questions: { value: string; mission: string; vision: string }
  /** 掛け算（A × B ＝ C）。factors が2つ以上そろったときだけ紙面に出る */
  formula: { factors: string[]; result: string }
  /** 期限つきの中期ビジョン。text があるときだけ紙面に出る */
  midterm: { when: string; text: string }
  /** ビジョンの時期（例: 10年後）。型 D の終点にだけ出る */
  visionWhen: string
  layout: VisionMapLayoutId
  mainColor: string
  accentColor: string
  /** lib/vision-map/fonts.ts の id */
  font: string
  /** ブラウザで PNG に直したロゴ。サーバーは外部 URL を取りに行かない */
  logo: { src: string; width: number; height: number } | null
}

export const MAX_ACTIONS = 12
export const MAX_VALUES = 6
export const MAX_FACTORS = 4
/** ロゴの data URL の上限（文字数）。Vercel の本文上限 4.5MB に収める */
export const MAX_LOGO_CHARS = 1_500_000

export const DEFAULT_QUESTIONS = {
  value: 'どんな価値観で行動する？',
  mission: '何を実現する？',
  vision: 'どんな未来を目指す？',
} as const

export function emptyVisionMap(): VisionMapData {
  return {
    company: '',
    mission: { copy: '', body: '' },
    vision: { copy: '', body: '' },
    values: Array.from({ length: 3 }, () => ({ title: '', body: '' })),
    actions: Array.from({ length: 5 }, () => ({ title: '', body: '' })),
    questions: { ...DEFAULT_QUESTIONS },
    formula: { factors: ['', '', ''], result: '' },
    midterm: { when: '', text: '' },
    visionWhen: '',
    layout: 'A',
    mainColor: '#17191f',
    accentColor: '#d9432a',
    font: 'Zen Kaku Gothic New',
    logo: null,
  }
}

const asRecord = (v: unknown): Record<string, unknown> =>
  v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : {}

function str(v: unknown, max: number): string {
  if (typeof v !== 'string') return ''
  // 改行以外の制御文字は、PDF で豆腐になるので落とす
  return v.replace(/\r\n?/g, '\n').replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, '').slice(0, max)
}

function items(v: unknown, max: number): VisionMapItem[] {
  if (!Array.isArray(v)) return []
  return v.slice(0, max).map((raw) => {
    const r = asRecord(raw)
    const id = typeof r.id === 'string' && /^[0-9a-f-]{36}$/i.test(r.id) ? r.id : undefined
    return { ...(id ? { id } : {}), title: str(r.title, 200), body: str(r.body, 1000) }
  })
}

export const isHexColor = (v: unknown): v is string => typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v)

/**
 * 外から来た値（ブラウザの保存データ・API の本文）を VisionMapData に整える。
 * 壊れた値は既定値に落とし、長すぎる値は切る。ここを通した値だけを紙面と DB に使う。
 */
export function normalizeVisionMap(input: unknown): VisionMapData {
  const base = emptyVisionMap()
  const r = asRecord(input)
  const mission = asRecord(r.mission)
  const vision = asRecord(r.vision)
  const questions = asRecord(r.questions)
  const formula = asRecord(r.formula)
  const midterm = asRecord(r.midterm)
  const logo = asRecord(r.logo)
  const logoOk =
    typeof logo.src === 'string' &&
    logo.src.length <= MAX_LOGO_CHARS &&
    /^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(logo.src) &&
    typeof logo.width === 'number' && logo.width > 0 && Number.isFinite(logo.width) &&
    typeof logo.height === 'number' && logo.height > 0 && Number.isFinite(logo.height)
  return {
    company: str(r.company, 100),
    mission: { copy: str(mission.copy, 300), body: str(mission.body, 1500) },
    vision: { copy: str(vision.copy, 300), body: str(vision.body, 1500) },
    values: Array.isArray(r.values) ? items(r.values, MAX_VALUES) : base.values,
    actions: Array.isArray(r.actions) ? items(r.actions, MAX_ACTIONS) : base.actions,
    questions: {
      value: typeof questions.value === 'string' ? str(questions.value, 100) : base.questions.value,
      mission: typeof questions.mission === 'string' ? str(questions.mission, 100) : base.questions.mission,
      vision: typeof questions.vision === 'string' ? str(questions.vision, 100) : base.questions.vision,
    },
    formula: {
      factors: Array.isArray(formula.factors)
        ? formula.factors.slice(0, MAX_FACTORS).map((f) => str(f, 100))
        : base.formula.factors,
      result: str(formula.result, 100),
    },
    midterm: { when: str(midterm.when, 50), text: str(midterm.text, 500) },
    visionWhen: str(r.visionWhen, 50),
    layout: LAYOUT_IDS.find((id) => id === r.layout) ?? 'A',
    mainColor: isHexColor(r.mainColor) ? r.mainColor : base.mainColor,
    accentColor: isHexColor(r.accentColor) ? r.accentColor : base.accentColor,
    font: typeof r.font === 'string' ? str(r.font, 60) : base.font,
    logo: logoOk ? { src: logo.src as string, width: logo.width as number, height: logo.height as number } : null,
  }
}

/** 言葉が1つも入っていないか（見本を出すかどうかの判定） */
export function isBlankVisionMap(d: VisionMapData): boolean {
  const has = (s: string) => s.trim() !== ''
  return !(
    has(d.mission.copy) || has(d.mission.body) || has(d.vision.copy) || has(d.vision.body) ||
    d.values.some((v) => has(v.title) || has(v.body)) ||
    d.actions.some((a) => has(a.title) || has(a.body)) ||
    d.formula.factors.some(has) || has(d.formula.result) || has(d.midterm.text)
  )
}

/** PDF にする前に最低限そろっていてほしい要素のうち、まだ空のもの */
export function missingParts(d: VisionMapData): string[] {
  const out: string[] = []
  if (!d.actions.some((a) => a.title.trim())) out.push('行動指針')
  if (!d.values.some((v) => v.title.trim())) out.push('バリュー')
  if (!d.mission.copy.trim()) out.push('ミッション')
  if (!d.vision.copy.trim()) out.push('ビジョン')
  return out
}
