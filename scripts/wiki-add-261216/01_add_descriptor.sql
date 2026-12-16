-- ブランディング用語wiki: 「ディスクリプター」を1語追加（2026-12-16）
-- scripts/wiki-seed/terms.json の同名エントリと同じ内容。
-- seed-wiki.ts の全件実行はしない（terms.json は 260914 の8語修正が未同期のため、全件実行すると本番の修正が戻る）。
-- 1トランザクション。すでに同じ slug があれば何もせず止まる。
begin;

do $$
begin
  if exists (select 1 from wiki_terms where slug = $q$ディスクリプター$q$) then
    raise exception 'wiki_terms に slug=ディスクリプター が既にあります。中止します。';
  end if;
end $$;

insert into wiki_terms (slug, term, reading, en, aliases, categories, short_def, long_def, status)
values (
  $q$ディスクリプター$q$, $q$ディスクリプター$q$, null, $q$Descriptor$q$,
  array[$q$ディスクリプター$q$, $q$ブランドディスクリプター$q$, $q$ディスクリプタ$q$]::text[],
  array[$q$命名・言語$q$]::text[],
  $q$ブランド名やロゴに添えて、何をしている会社・お店なのかを説明する短い言葉。想いを伝えるスローガンやタグラインと違い、事業の中身を事実として伝える。$q$,
  $q$### 基本的な意味

ディスクリプターとは、ブランド名やロゴに添えて「何をしている会社・お店なのか」を説明する短い言葉のことだ。英語の description（説明）から来た言葉で、直訳すると「説明するもの」になる。社名の下に添える「業務用厨房機器の専門商社」のような一行や、「〇〇コーヒー」の「コーヒー」のように名前と一体で使われる業態名がこれにあたる。製品名の文脈では、ブランド名に続く「マップ」「カード」のようなカテゴリー名を指すこともある。

### なぜ重要か

造語名や抽象名のように、名前だけでは事業の中身が伝わらないブランドは少なくない。初めて接した人は「結局、何屋さんなのか」で立ち止まってしまう。ディスクリプターはその疑問に一瞬で答え、名刺・看板・Webサイトのファーストビューなど、接触時間の短い場面での理解を助ける。名前とカテゴリーを結びつけて覚えてもらう、認知が育つまでの補助輪の役割を担う。

### よくある誤解

スローガンやタグラインと混同されやすいが、役割は異なる。スローガンやタグラインが想いや約束を情緒的に伝えるのに対し、ディスクリプターは「何をしているか」を事実として説明する。気の利いた言い回しにすると、かえって事業の中身が伝わらなくなる点に注意したい。

### 名前が育つと外せる

ブランド名が十分に浸透すると、ディスクリプターを外してシンプルにする企業がある。アップルは2007年、iPhoneの発表と同時に社名を「アップルコンピュータ」から「アップル」に改めた。テスラも2017年に「テスラモーターズ」から「テスラ」へ社名を変えている。スターバックスは2011年、創業40周年を機にロゴから「STARBUCKS COFFEE」の文字を外した。どれも、名前だけで通じるようになったことに加えて、事業の広がりや今後の戦略に合わせた判断だった。説明を外せるのは、ブランドが次の段階へ進んだ証とも言える。

### 中小企業での実践

社名が事業の中身を語らない中小企業では、ロゴとディスクリプターをセットで決め、名刺・Webサイト・SNSのプロフィールまで同じ言葉でそろえるのが効果的だ。ガイドラインに明記して表記ゆれを防ぎ、事業の軸が変わったときに見直す。外すかどうかは、初対面の相手に名前だけで伝わるかどうかを基準に判断するとよい。$q$,
  'published'
);

insert into wiki_term_sources (term_id, source_type, source_id, title, url, excerpt, ordering)
select id, 'ai_supplement', $q$ai$q$, $q$ディスクリプター$q$, '', $q$ブランド名やロゴに添えて、何をしている会社・お店なのかを説明する短い言葉。想いを伝えるスローガンやタグラインと違い、事業の中身を事実として伝える。$q$, 0
from wiki_terms where slug = $q$ディスクリプター$q$;

-- 関連用語（ディスクリプター → 既存語）
insert into wiki_term_relations (from_term_id, to_term_id, strength)
select f.id, r.id, 1
from wiki_terms f join wiki_terms r on r.term = any(array[$q$スローガン$q$, $q$タグライン$q$, $q$バーバルアイデンティティ$q$, $q$ブランドネーム$q$, $q$リブランディング$q$, $q$ロゴ$q$, $q$抽象名$q$, $q$記述名$q$, $q$造語名$q$]::text[])
where f.slug = $q$ディスクリプター$q$;

-- 関連用語（既存語 → ディスクリプター）
insert into wiki_term_relations (from_term_id, to_term_id, strength)
select r.id, f.id, 1
from wiki_terms f join wiki_terms r on r.slug = any(array[$q$スローガン$q$, $q$タグライン$q$, $q$リブランディング$q$, $q$ブランドネーム$q$, $q$記述名$q$]::text[])
where f.slug = $q$ディスクリプター$q$;

-- 確認: 関連 9本 + 逆向き 5本
select
  (select count(*) from wiki_term_relations rel join wiki_terms f on f.id = rel.from_term_id where f.slug = $q$ディスクリプター$q$) as out_relations,
  (select count(*) from wiki_term_relations rel join wiki_terms f on f.id = rel.to_term_id where f.slug = $q$ディスクリプター$q$) as in_relations;

commit;
