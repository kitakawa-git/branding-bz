# 用語「ディスクリプター」の追加（2026-12-16）

『育てるブランディング』第58話（しまむらの「ファッションセンター」表記の話）で北川が解説した用語を、
ブランディング用語wikiに1語追加する。

| ファイル | 内容 | 変更 |
|---|---|---|
| `01_add_descriptor.sql` | `wiki_terms` に1語（status=`published`）、参考ソース1件、関連用語（自→既存9本／既存→自5本） | **あり** |

- `scripts/wiki-seed/terms.json` にも同じ内容を追記済み（末尾の1件＋5語の `related` に「ディスクリプター」）。
- **`seed-wiki.ts` の全件実行で入れないこと。** terms.json は 260914 の8語修正（`scripts/wiki-fix-260914/TERMS-JSON-SYNC.md`）が未同期で、全件実行すると本番の修正が古い文面に戻る。
- 同じ slug が既にあると SQL は中止する（二重投入しない）。
- 北川の発言引用（第58話）は、放送後にタイトル確定と Spotify URL がそろってから `wiki_term_quotes` に追加する。

## 戻すとき

```sql
delete from wiki_terms where slug = 'ディスクリプター'; -- 子テーブル（sources/quotes/relations）は FK の on delete cascade で消える
```
