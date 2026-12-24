// ビジョンマップ PDF（@react-pdf/renderer）。A3 横・1ページ。
// 紙面は lib/vision-map/layout.ts が組み終えている。ここでは図形と1行ずつの文字を置くだけで、折り返しはしない。
import { Circle, Document, Font, G, Image, Line, Page, Path, Rect, Svg, Text, View } from '@react-pdf/renderer'
import path from 'path'
import { getFontDef } from '@/lib/brand-fonts'
import { resolveMapFont } from '@/lib/vision-map/fonts'
import { PAGE_H, PAGE_W, type Op } from '@/lib/vision-map/layout'

const registered = new Set<string>()

function registerMapFont(id: string): string {
  const def = getFontDef(resolveMapFont(id))
  const family = `VisionMap-${def.ttfRegularFile.replace('-Regular.ttf', '')}`
  if (!registered.has(family)) {
    const src = (file: string) => path.join(process.cwd(), 'public', 'fonts', file)
    Font.register({
      family,
      fonts: [
        { src: src(def.ttfRegularFile), fontWeight: 400 },
        { src: src(def.ttfBoldFile), fontWeight: 700 },
      ],
    })
    registered.add(family)
  }
  return family
}

function PdfOp({ op, family }: { op: Op; family: string }) {
  switch (op.k) {
    case 'rect':
      return <Rect x={op.x} y={op.y} width={op.w} height={op.h} rx={op.r ?? 0} ry={op.r ?? 0} fill={op.fill ?? 'none'} stroke={op.stroke} strokeWidth={op.stroke ? op.sw : 0} />
    case 'circle':
      return <Circle cx={op.cx} cy={op.cy} r={op.r} fill={op.fill ?? 'none'} stroke={op.stroke} strokeWidth={op.stroke ? op.sw : 0} />
    case 'line':
      return <Line x1={op.x1} y1={op.y1} x2={op.x2} y2={op.y2} stroke={op.stroke} strokeWidth={op.sw} />
    case 'path':
      return <Path d={op.d} fill={op.fill} />
    case 'text':
      return (
        <Text x={op.x} y={op.y} fill={op.fill} textAnchor={op.anchor} style={{ fontFamily: family, fontSize: op.size, fontWeight: op.bold ? 700 : 400 }}>
          {op.text}
        </Text>
      )
    default:
      return null
  }
}

export function VisionMapPdfDocument({ ops, font, logoSrc, title }: { ops: Op[]; font: string; logoSrc: string | null; title: string }) {
  const family = registerMapFont(font)
  return (
    <Document title={title} creator="branding.bz" producer="branding.bz">
      <Page size={[PAGE_W, PAGE_H]}>
        <View style={{ position: 'absolute', left: 0, top: 0, width: PAGE_W, height: PAGE_H }}>
          <Svg width={PAGE_W} height={PAGE_H} viewBox={`0 0 ${PAGE_W} ${PAGE_H}`}>
            <G>
              {ops.map((op, i) => (op.k === 'image' ? null : <PdfOp key={i} op={op} family={family} />))}
            </G>
          </Svg>
        </View>
        {logoSrc &&
          ops.map((op, i) =>
            op.k === 'image' ? (
              // eslint-disable-next-line jsx-a11y/alt-text -- react-pdf の Image は alt を持たない
              <Image key={i} src={logoSrc} style={{ position: 'absolute', left: op.x, top: op.y, width: op.w, height: op.h }} />
            ) : null,
          )}
      </Page>
    </Document>
  )
}
