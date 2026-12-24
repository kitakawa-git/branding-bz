'use client'

// 中期ビジョンと、ビジョンの時期。手1（言葉）と手2（「未来への道のり」を選んだとき）の両方に出す
import { FieldHeading } from '@/components/shared/FieldHeading'
import { AutoResizeTextarea } from '@/components/ui/auto-resize-textarea'
import { Input } from '@/components/ui/input'
import type { Overflow } from '@/lib/vision-map/layout'
import type { VisionMapData } from '@/lib/vision-map/types'
import { Over } from './Over'

export function JourneyFields({ map, onChange, overflows, className = '' }: {
  map: VisionMapData
  onChange: (patch: Partial<VisionMapData>) => void
  overflows: Overflow[]
  className?: string
}) {
  return (
    <div className={className}>
      <div>
        <FieldHeading className="mb-3">中期ビジョン</FieldHeading>
        <div className="space-y-2">
          <Input
            aria-label="中期ビジョンの時期"
            value={map.midterm.when}
            onChange={(e) => onChange({ midterm: { ...map.midterm, when: e.target.value } })}
            placeholder="いつまでに（例：3年後）"
            className="h-11"
            maxLength={50}
          />
          <Over overflows={overflows} field="midterm.when" />
          <AutoResizeTextarea
            aria-label="中期ビジョン"
            value={map.midterm.text}
            onChange={(e) => onChange({ midterm: { ...map.midterm, text: e.target.value } })}
            placeholder="どこまで進んでいたいか"
            className="text-base sm:text-sm"
            rows={2}
            maxLength={500}
          />
          <Over overflows={overflows} field="midterm.text" />
        </div>
      </div>
      <div>
        <FieldHeading className="mb-1">ビジョンの時期</FieldHeading>
        <p className="mb-3 text-sm text-muted-foreground">「未来への道のり」の型で、道の終点に出ます。</p>
        <Input
          aria-label="ビジョンの時期"
          value={map.visionWhen}
          onChange={(e) => onChange({ visionWhen: e.target.value })}
          placeholder="いつごろの姿か（例：10年後）"
          className="h-11"
          maxLength={50}
        />
        <Over overflows={overflows} field="visionWhen" />
      </div>
    </div>
  )
}
