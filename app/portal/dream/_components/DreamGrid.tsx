'use client'

// 9×9 の全体図（読むだけ）。マスを押すと、その柱の編集へ移る。
// 並びは lib/dream/sheet の buildGrid（PDF と同じ）。
// スマホでは横スクロール（9マスを潰して読めなくするより、横に送って読めるほうを取る）。
import { CheckCircle2 } from 'lucide-react'
import { cn } from '@/lib/utils'
import { buildGrid, type DreamCore, type DreamPillar } from '@/lib/dream/sheet'

export function DreamGrid({
  dream,
  pillars,
  onSelectPillar,
}: {
  dream: DreamCore
  pillars: DreamPillar[]
  onSelectPillar: (pillar: number) => void
}) {
  const rows = buildGrid(dream, pillars)
  return (
    <div className="-mx-5 overflow-x-auto px-5 pb-2 sm:mx-0 sm:px-0">
      <div className="grid min-w-[720px] grid-cols-9 overflow-hidden rounded-xl border-2 border-foreground bg-white">
        {rows.flatMap((row, r) =>
          row.map((cell, c) => {
            const pillar = cell.kind === 'dream' ? null : cell.pillar
            const isDone = cell.kind === 'action' && cell.done
            return (
              <button
                key={`${r}-${c}`}
                type="button"
                disabled={pillar === null}
                onClick={() => pillar !== null && onSelectPillar(pillar)}
                title={cell.text || undefined}
                className={cn(
                  'relative flex aspect-square items-center justify-center overflow-hidden p-1 text-center text-xs leading-tight break-all',
                  // 3×3 ブロックの境目だけ太線
                  c < 8 && (c % 3 === 2 ? 'border-r-2 border-r-foreground' : 'border-r border-r-gray-200'),
                  r < 8 && (r % 3 === 2 ? 'border-b-2 border-b-foreground' : 'border-b border-b-gray-200'),
                  cell.kind === 'dream' && 'bg-foreground font-bold text-background',
                  cell.kind === 'pillar' && 'bg-blue-50 font-bold text-ds-app-accent-hover hover:bg-blue-100',
                  cell.kind === 'action' && (isDone ? 'bg-emerald-50 text-emerald-800 hover:bg-emerald-100' : 'text-foreground hover:bg-gray-50'),
                )}
              >
                {isDone && <CheckCircle2 size={14} className="absolute top-1 right-1 text-emerald-600" />}
                <span className="line-clamp-5">{cell.text}</span>
              </button>
            )
          }),
        )}
      </div>
    </div>
  )
}
