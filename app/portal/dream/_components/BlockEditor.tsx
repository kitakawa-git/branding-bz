'use client'

// 3×3 ブロックの編集面。中心（夢 or 柱）は読むだけ、周りの8マスを書く。
// スマホ（sm未満）は中心を先頭にした1列のリスト、sm以上は 3×3 のマス目で表示する。
// マスの並びは lib/dream/sheet の PILLAR_POSITIONS（左上から読み順）に合わせる＝9×9 の全体図と同じ位置になる。
import { CheckCircle2, Circle } from 'lucide-react'
import { cn } from '@/lib/utils'
import { slotIndexAt } from '@/lib/dream/sheet'

export function BlockEditor({
  centerLabel,
  centerText,
  centerPlaceholder,
  values,
  onChange,
  itemLabel,
  placeholder,
  done,
  onToggleDone,
  maxLength,
}: {
  centerLabel: string
  centerText: string
  centerPlaceholder: string
  values: string[]
  onChange: (index: number, value: string) => void
  /** マスの見出し（例: i => `柱${i + 1}`） */
  itemLabel: (index: number) => string
  placeholder: (index: number) => string
  /** 行動の達成チェック。柱の編集では渡さない */
  done?: boolean[]
  onToggleDone?: (index: number) => void
  maxLength: number
}) {
  return (
    <div className="grid grid-cols-1 gap-2 sm:grid-cols-3 sm:auto-rows-fr">
      {Array.from({ length: 9 }, (_, cell) => {
        const i = slotIndexAt(cell)
        if (i === null) {
          return (
            <div
              key="center"
              className="order-first flex min-h-[88px] flex-col justify-center rounded-xl bg-foreground px-4 py-3 text-background sm:order-none"
            >
              <p className="m-0 text-sm opacity-70">{centerLabel}</p>
              <p className={cn('m-0 text-base font-bold', !centerText.trim() && 'opacity-60')}>
                {centerText.trim() || centerPlaceholder}
              </p>
            </div>
          )
        }
        const value = values[i] ?? ''
        const isDone = !!done?.[i]
        return (
          <div
            key={cell}
            className={cn(
              'flex flex-col overflow-hidden rounded-xl border bg-white',
              isDone && 'border-emerald-300 bg-emerald-50/60',
            )}
          >
            <label className="flex flex-1 flex-col px-3 pt-2">
              <span className="text-sm font-semibold text-muted-foreground">{itemLabel(i)}</span>
              <textarea
                value={value}
                onChange={(e) => onChange(i, e.target.value)}
                placeholder={placeholder(i)}
                maxLength={maxLength}
                rows={2}
                className="w-full flex-1 resize-none bg-transparent py-1.5 text-base leading-snug text-foreground outline-none placeholder:text-gray-400"
              />
            </label>
            {onToggleDone && (
              <button
                type="button"
                onClick={() => onToggleDone(i)}
                disabled={!value.trim()}
                aria-pressed={isDone}
                className={cn(
                  'flex h-11 items-center gap-2 border-t px-3 text-sm transition-colors disabled:cursor-not-allowed disabled:opacity-40',
                  isDone ? 'border-emerald-200 font-semibold text-emerald-700' : 'text-muted-foreground hover:bg-gray-50',
                )}
              >
                {isDone ? <CheckCircle2 size={18} /> : <Circle size={18} />}
                {isDone ? '達成した' : '達成したらチェック'}
              </button>
            )}
          </div>
        )
      })}
    </div>
  )
}
