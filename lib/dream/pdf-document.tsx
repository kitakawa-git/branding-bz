// 夢実現シート PDFテンプレート（@react-pdf/renderer）
// A4横1枚。左に夢・理由・期限、右に 9×9 のシート。マスの並びは lib/dream/sheet の buildGrid に従う（画面と同じ）。
import { Document, Page, View, Text, StyleSheet, Font } from '@react-pdf/renderer'
import path from 'path'
import { buildGrid, type DreamCore, type DreamPillar, type GridCell } from './sheet'

// NotoSansJP フォント登録（他ツールの PDF と同パターン）
const fontSrc = (file: string) =>
  typeof window === 'undefined'
    ? path.join(process.cwd(), 'public', 'fonts', file)
    : `/fonts/${file}`

Font.register({
  family: 'NotoSansJP',
  fonts: [
    { src: fontSrc('NotoSansJP-Regular.ttf'), fontWeight: 400 },
    { src: fontSrc('NotoSansJP-Bold.ttf'), fontWeight: 700 },
  ],
})
Font.registerHyphenationCallback((word) => [word])

const FONT = 'NotoSansJP'

// 日本語は語の切れ目に空白が無く、react-pdf が1語とみなして途中に「-」を入れて折り返す。
// 1文字ずつを区切りにし、間に空の区切りを挟むとハイフンなしで折り返せる。
// Font.registerHyphenationCallback は全 PDF 共通の設定なので変えず、この PDF の Text にだけ渡す。
const jaBreak = (word: string) => (word.length <= 1 ? [word] : Array.from(word).flatMap((c) => [c, '']))
const GRID = 510 // シートの一辺（pt）
const CELL = GRID / 9

export interface DreamPdfData {
  dream: DreamCore
  pillars: DreamPillar[]
  generatedDate: string
  /** 達成チェックの付いた行動の数／入力済みの行動の数 */
  doneCount: number
  actionCount: number
}

const styles = StyleSheet.create({
  page: { padding: 36, fontFamily: FONT, color: '#333333', flexDirection: 'row', gap: 24 },
  side: { flex: 1, paddingTop: 4 },
  label: { fontSize: 8, color: '#6B7280', marginBottom: 3 },
  dream: { fontSize: 16, fontWeight: 700, color: '#111827', marginBottom: 14, lineHeight: 1.4 },
  body: { fontSize: 9, color: '#374151', marginBottom: 12, lineHeight: 1.6 },
  footer: { marginTop: 'auto', fontSize: 7, color: '#9CA3AF' },
  grid: { width: GRID, height: GRID, borderWidth: 1.5, borderColor: '#111827' },
  row: { flexDirection: 'row' },
  cell: {
    width: CELL,
    height: CELL,
    padding: 3,
    justifyContent: 'center',
    alignItems: 'center',
    borderColor: '#D1D5DB',
  },
  cellText: { fontSize: 6.5, textAlign: 'center', lineHeight: 1.3 },
})

function cellStyle(cell: GridCell) {
  if (cell.kind === 'dream') return { backgroundColor: '#111827' }
  if (cell.kind === 'pillar') return { backgroundColor: '#EEF2FF' }
  if (cell.done) return { backgroundColor: '#ECFDF5' }
  return { backgroundColor: '#FFFFFF' }
}

function textStyle(cell: GridCell) {
  if (cell.kind === 'action' && cell.done) return { color: '#047857', fontWeight: 700 }
  if (cell.kind === 'dream') return { color: '#FFFFFF', fontWeight: 700, fontSize: 7.5 }
  if (cell.kind === 'pillar') return { color: '#1E3A8A', fontWeight: 700 }
  return { color: '#374151' }
}

export function DreamPdfDocument({ data }: { data: DreamPdfData }) {
  const rows = buildGrid(data.dream, data.pillars)
  return (
    <Document>
      <Page size="A4" orientation="landscape" style={styles.page}>
        <View style={styles.side}>
          <Text hyphenationCallback={jaBreak} style={styles.label}>中心の夢</Text>
          <Text hyphenationCallback={jaBreak} style={styles.dream}>{data.dream.title}</Text>
          {data.dream.deadline.trim() ? (
            <>
              <Text hyphenationCallback={jaBreak} style={styles.label}>いつまでに</Text>
              <Text hyphenationCallback={jaBreak} style={styles.body}>{data.dream.deadline}</Text>
            </>
          ) : null}
          {data.dream.why.trim() ? (
            <>
              <Text hyphenationCallback={jaBreak} style={styles.label}>なぜ叶えたいか</Text>
              <Text hyphenationCallback={jaBreak} style={styles.body}>{data.dream.why}</Text>
            </>
          ) : null}
          <Text hyphenationCallback={jaBreak} style={styles.label}>達成した行動</Text>
          <Text hyphenationCallback={jaBreak} style={styles.body}>{data.doneCount} / {data.actionCount}</Text>
          <Text hyphenationCallback={jaBreak} style={styles.footer}>{data.generatedDate} ／ branding.bz 夢実現シート</Text>
        </View>

        <View style={styles.grid}>
          {rows.map((row, r) => (
            <View key={r} style={styles.row}>
              {row.map((cell, c) => (
                <View
                  key={c}
                  style={[
                    styles.cell,
                    cellStyle(cell),
                    {
                      // 3×3 ブロックの境目だけ太線にする
                      borderRightWidth: c === 8 ? 0 : c % 3 === 2 ? 1.5 : 0.5,
                      borderBottomWidth: r === 8 ? 0 : r % 3 === 2 ? 1.5 : 0.5,
                      borderRightColor: c % 3 === 2 ? '#111827' : '#D1D5DB',
                      borderBottomColor: r % 3 === 2 ? '#111827' : '#D1D5DB',
                    },
                  ]}
                >
                  <Text hyphenationCallback={jaBreak} style={[styles.cellText, textStyle(cell)]}>
                    {cell.kind === 'action' && cell.done ? `✓ ${cell.text}` : cell.text}
                  </Text>
                </View>
              ))}
            </View>
          ))}
        </View>
      </Page>
    </Document>
  )
}
