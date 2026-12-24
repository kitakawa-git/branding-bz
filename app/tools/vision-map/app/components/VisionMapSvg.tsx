// ビジョンマップのプレビュー（SVG）。PDF と同じ一覧（lib/vision-map/layout.ts）をそのまま描く。
import { memo } from 'react'
import { PAGE_H, PAGE_W, type VisionMapPage } from '@/lib/vision-map/layout'

function VisionMapSvgBase({ page, fontFamily, logoSrc, showMarks = false, label, className }: {
  page: VisionMapPage
  fontFamily: string
  logoSrc: string | null
  /** あふれている場所に赤い枠を出す */
  showMarks?: boolean
  label: string
  className?: string
}) {
  return (
    <svg viewBox={`0 0 ${PAGE_W} ${PAGE_H}`} role="img" aria-label={label} className={className} style={{ fontFamily, fontKerning: 'none' }}>
      {page.ops.map((op, i) => {
        switch (op.k) {
          case 'rect':
            return <rect key={i} x={op.x} y={op.y} width={op.w} height={op.h} rx={op.r} fill={op.fill ?? 'none'} stroke={op.stroke} strokeWidth={op.sw} />
          case 'circle':
            return <circle key={i} cx={op.cx} cy={op.cy} r={op.r} fill={op.fill ?? 'none'} stroke={op.stroke} strokeWidth={op.sw} />
          case 'line':
            return <line key={i} x1={op.x1} y1={op.y1} x2={op.x2} y2={op.y2} stroke={op.stroke} strokeWidth={op.sw} />
          case 'path':
            return <path key={i} d={op.d} fill={op.fill} />
          case 'image':
            return logoSrc ? <image key={i} href={logoSrc} x={op.x} y={op.y} width={op.w} height={op.h} /> : null
          case 'text':
            return (
              <text key={i} x={op.x} y={op.y} fontSize={op.size} fontWeight={op.bold ? 700 : 400} fill={op.fill} textAnchor={op.anchor}>
                {op.text}
              </text>
            )
        }
      })}
      {showMarks &&
        page.marks.map((b, i) => (
          <rect key={`m${i}`} x={b.x - 4} y={b.y - 4} width={b.w + 8} height={b.h + 8} rx={4} fill="none" stroke="#dc2626" strokeWidth={2.5} strokeDasharray="7 5" />
        ))}
    </svg>
  )
}

export const VisionMapSvg = memo(VisionMapSvgBase)
