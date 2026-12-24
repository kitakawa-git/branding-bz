'use client'

// 手1: 言葉を入れる
import { useId, useState } from 'react'
import Link from 'next/link'
import { ArrowUp, ChevronDown, Plus, Trash2 } from 'lucide-react'
import { sendGAEvent } from '@next/third-parties/google'
import { toast } from 'sonner'
import { FieldHeading } from '@/components/shared/FieldHeading'
import { AutoResizeTextarea } from '@/components/ui/auto-resize-textarea'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import type { Overflow } from '@/lib/vision-map/layout'
import { parsePastedList } from '@/lib/vision-map/parse-list'
import {
  DEFAULT_QUESTIONS, MAX_ACTIONS, MAX_FACTORS, MAX_VALUES,
  type VisionMapData, type VisionMapItem,
} from '@/lib/vision-map/types'

export type StepProps = {
  map: VisionMapData
  onChange: (patch: Partial<VisionMapData>) => void
  overflows: Overflow[]
}

const INPUT = 'h-11'
const AREA = 'text-base sm:text-sm'

/** 入力欄のすぐ下に出す「あと○字」。文字は自動で縮めないので、削る量をここで伝える */
function Over({ overflows, field }: { overflows: Overflow[]; field: string }) {
  const hit = overflows.find((o) => o.field === field)
  if (!hit) return null
  return (
    <p role="status" className="mt-1 text-sm font-bold text-red-600">
      紙面に入りきりません。あと{hit.over}字削ってください
    </p>
  )
}

export function WordsStep({ map, onChange, overflows }: StepProps) {
  const [extraOpen, setExtraOpen] = useState(
    () => map.formula.factors.some((f) => f.trim()) || !!map.midterm.text.trim(),
  )
  const extraId = useId()
  const area = (key: 'mission' | 'vision', label: string, copyHint: string, bodyHint: string) => (
    <section>
      <FieldHeading required className="mb-3">{label}</FieldHeading>
      <div className="space-y-2">
        <Input
          aria-label={`${label}のコピー`}
          value={map[key].copy}
          onChange={(e) => onChange({ [key]: { ...map[key], copy: e.target.value } })}
          placeholder={copyHint}
          className={INPUT}
          maxLength={300}
        />
        <Over overflows={overflows} field={`${key}.copy`} />
        <AutoResizeTextarea
          aria-label={`${label}の説明`}
          value={map[key].body}
          onChange={(e) => onChange({ [key]: { ...map[key], body: e.target.value } })}
          placeholder={bodyHint}
          className={AREA}
          rows={2}
          maxLength={1500}
        />
        <Over overflows={overflows} field={`${key}.body`} />
      </div>
    </section>
  )

  return (
    <div className="rounded-xl border bg-[hsl(0_0%_97%)] p-5">
      <FieldHeading optional className="mb-3 mt-0">会社名</FieldHeading>
      <Input
        aria-label="会社名"
        value={map.company}
        onChange={(e) => onChange({ company: e.target.value })}
        placeholder="株式会社○○"
        className={INPUT}
        maxLength={100}
      />
      <Over overflows={overflows} field="company" />

      {area('vision', 'ビジョン', '目指す未来を、ひとことで', '説明（任意）。どんな未来を、だれと実現したいか')}
      {area('mission', 'ミッション', '果たす役割を、ひとことで', '説明（任意）。だれに、何を、どのように届けるか')}
      <ItemList
        field="values" label="バリュー" max={MAX_VALUES} addLabel="バリューを追加"
        titleHint="大切にする価値観" bodyHint="説明（任意）"
        items={map.values} onChange={(values) => onChange({ values })} overflows={overflows}
      />
      <ItemList
        field="actions" label="行動指針" max={MAX_ACTIONS} addLabel="行動指針を追加"
        titleHint="日々の行動を、動詞で" bodyHint="説明（任意）"
        items={map.actions} onChange={(actions) => onChange({ actions })} overflows={overflows}
      />

      <div className="mt-8 border-t border-border pt-2">
        <button
          type="button"
          aria-expanded={extraOpen}
          aria-controls={extraId}
          onClick={() => setExtraOpen((v) => !v)}
          className="flex min-h-11 w-full items-center justify-between gap-2 text-left text-sm font-bold"
        >
          <span>問い・掛け算・中期ビジョン<span className="font-normal text-muted-foreground">（任意）</span></span>
          <ChevronDown size={18} className={`shrink-0 transition-transform ${extraOpen ? 'rotate-180' : ''}`} />
        </button>
        {extraOpen && (
          <div id={extraId} className="pb-1">
            <FieldHeading className="mb-1 mt-3">矢印に添える問い</FieldHeading>
            <p className="mb-3 text-sm text-muted-foreground">空にすると、紙面から消えます。</p>
            <div className="space-y-3">
              {([['value', '行動指針とバリューの間'], ['mission', 'バリューとミッションの間'], ['vision', 'ミッションとビジョンの間']] as const).map(([key, label]) => (
                <label key={key} className="block">
                  <span className="mb-1 block text-sm text-gray-600">{label}</span>
                  <Input
                    value={map.questions[key]}
                    onChange={(e) => onChange({ questions: { ...map.questions, [key]: e.target.value } })}
                    placeholder={DEFAULT_QUESTIONS[key]}
                    className={INPUT}
                    maxLength={100}
                  />
                  <Over overflows={overflows} field={`questions.${key}`} />
                </label>
              ))}
            </div>

            <FieldHeading className="mb-1">掛け算</FieldHeading>
            <p className="mb-3 text-sm text-muted-foreground">バリューを「A × B ＝ C」の形で見せます。2つ以上入れると出ます。</p>
            <div className="space-y-2">
              {map.formula.factors.map((f, i) => (
                <div key={i}>
                  <Input
                    aria-label={`掛け算の${i + 1}つ目`}
                    value={f}
                    onChange={(e) => onChange({ formula: { ...map.formula, factors: map.formula.factors.map((v, j) => (j === i ? e.target.value : v)) } })}
                    placeholder={`${i + 1}つ目の言葉`}
                    className={INPUT}
                    maxLength={100}
                  />
                  <Over overflows={overflows} field={`formula.factors.${i}`} />
                </div>
              ))}
              {map.formula.factors.length < MAX_FACTORS && (
                <Button type="button" variant="outline" className="h-11" onClick={() => onChange({ formula: { ...map.formula, factors: [...map.formula.factors, ''] } })}>
                  <Plus size={16} />言葉を追加
                </Button>
              )}
              <Input
                aria-label="掛け算の答え"
                value={map.formula.result}
                onChange={(e) => onChange({ formula: { ...map.formula, result: e.target.value } })}
                placeholder="答え（＝ のあとに入る言葉）"
                className={INPUT}
                maxLength={100}
              />
              <Over overflows={overflows} field="formula.result" />
            </div>

            <FieldHeading className="mb-3">中期ビジョン</FieldHeading>
            <div className="space-y-2">
              <Input
                aria-label="中期ビジョンの時期"
                value={map.midterm.when}
                onChange={(e) => onChange({ midterm: { ...map.midterm, when: e.target.value } })}
                placeholder="いつまでに（例：2030年）"
                className={INPUT}
                maxLength={50}
              />
              <Over overflows={overflows} field="midterm.when" />
              <AutoResizeTextarea
                aria-label="中期ビジョン"
                value={map.midterm.text}
                onChange={(e) => onChange({ midterm: { ...map.midterm, text: e.target.value } })}
                placeholder="どこまで進んでいたいか"
                className={AREA}
                rows={2}
                maxLength={500}
              />
              <Over overflows={overflows} field="midterm.text" />
            </div>
          </div>
        )}
      </div>

      <p className="mt-6 text-sm leading-relaxed text-muted-foreground">
        言葉がまだ決まっていないときは、
        <Link
          href="/contact"
          onClick={() => sendGAEvent('event', 'vision_map_contact_click', {})}
          className="font-bold text-ds-app-accent underline underline-offset-2"
        >
          理念づくりを ID INC. に相談する
        </Link>
        こともできます。
      </p>
    </div>
  )
}

function ItemList({ field, label, items, onChange, max, addLabel, titleHint, bodyHint, overflows }: {
  field: 'values' | 'actions'
  label: string
  items: VisionMapItem[]
  onChange: (items: VisionMapItem[]) => void
  max: number
  addLabel: string
  titleHint: string
  bodyHint: string
  overflows: Overflow[]
}) {
  const update = (i: number, patch: Partial<VisionMapItem>) => onChange(items.map((it, j) => (j === i ? { ...it, ...patch } : it)))
  const blank = (it: VisionMapItem) => !it.title.trim() && !it.body.trim()

  // 空の欄に一覧を貼ったら、1件ずつに分ける。文字の入っている欄への貼り付けは、ふつうの貼り付けのまま
  const handlePaste = (i: number, e: React.ClipboardEvent<HTMLInputElement>) => {
    if (!blank(items[i])) return
    const pasted = parsePastedList(e.clipboardData.getData('text'))
    if (!pasted) return
    e.preventDefault()
    const next = [...items.slice(0, i), ...pasted, ...items.slice(i + 1).filter((it) => !blank(it))]
    onChange(next.slice(0, max))
    if (next.length > max) toast.warning(`${label}は${max}件までです。${next.length - max}件は入れていません`)
    else toast.success(`${pasted.length}件に分けて入れました`)
  }

  return (
    <section>
      <FieldHeading required className="mb-1">{label}</FieldHeading>
      <p className="mb-3 text-sm text-muted-foreground">一覧をまとめて貼ると、1行ずつに分かれます（{max}件まで）。</p>
      <div className="space-y-2">
        {items.map((it, i) => (
          <div key={i} className="rounded-lg border border-border bg-background px-3 py-2.5">
            <div className="flex items-center gap-2">
              <Input
                aria-label={`${label}${i + 1}の題名`}
                value={it.title}
                onChange={(e) => update(i, { title: e.target.value })}
                onPaste={(e) => handlePaste(i, e)}
                placeholder={titleHint}
                className={`${INPUT} min-w-0 flex-1`}
                maxLength={200}
              />
              {i > 0 && (
                <Button
                  type="button" variant="outline" size="icon" aria-label={`${label}${i + 1}を上へ`} title="上へ"
                  onClick={() => onChange(items.map((v, j) => (j === i - 1 ? items[i] : j === i ? items[i - 1] : v)))}
                  className="size-11 shrink-0"
                >
                  <ArrowUp size={16} />
                </Button>
              )}
              {items.length > 1 && (
                <Button
                  type="button" variant="outline" size="icon" aria-label={`${label}${i + 1}を削除`} title="削除"
                  onClick={() => onChange(items.filter((_, j) => j !== i))}
                  className="size-11 shrink-0 border-destructive/30 text-destructive hover:bg-destructive/10 hover:text-destructive"
                >
                  <Trash2 size={16} />
                </Button>
              )}
            </div>
            <Over overflows={overflows} field={`${field}.${i}.title`} />
            <AutoResizeTextarea
              aria-label={`${label}${i + 1}の説明`}
              value={it.body}
              onChange={(e) => update(i, { body: e.target.value })}
              placeholder={bodyHint}
              className={`${AREA} mt-2`}
              rows={1}
              maxLength={1000}
            />
            <Over overflows={overflows} field={`${field}.${i}.body`} />
          </div>
        ))}
        {items.length < max && (
          <Button type="button" variant="outline" className="!mt-3 h-11" onClick={() => onChange([...items, { title: '', body: '' }])}>
            <Plus size={16} />{addLabel}
          </Button>
        )}
      </div>
    </section>
  )
}
