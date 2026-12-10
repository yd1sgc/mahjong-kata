# AI_HANDOVER.md - 麻雀形 プロジェクト引き継ぎ書

## プロジェクト概要

**名称**: 麻雀形（まじゃんがた）  
**目的**: 牌の種類・枚数・手出し履歴から、数学的に作成可能な手牌パターンおよび最終形・最終待ちの出現確率を計算・可視化するWebアプリ。  
**ローカルパス**: `C:\Users\segu1\MyFiles\開発\repos\麻雀形`  
**GitHubリポジトリ**: `https://github.com/yd1sgc/mahjong-kata` (Public)

## 技術スタック

- **フレームワーク**: Vite 6 + React 19 + TypeScript
- **スタイリング**: Tailwind CSS v4（`@tailwindcss/vite`プラグイン）
- **グラフ**: Recharts
- **アイコン**: Lucide React
- **テスト**: Vitest v5（カバレッジ対象: `src/lib/**`）
- **Lint**: ESLint v9 flat config

## ディレクトリ構成

```
麻雀形/
├── src/
│   ├── components/
│   │   ├── tamenmati/
│   │   │   ├── TamenmatiInputPanel.tsx    # 多面待ちモード入力・検索・フィルター
│   │   │   ├── TamenmatiRankingChart.tsx  # 聴牌メトリクス・上位分布グラフ
│   │   │   ├── TamenmatiRankingTable.tsx  # ソート・ページング対応ランキング表
│   │   │   └── TamenmatiSearchCard.tsx    # 手牌検索・何切る比較カード
│   │   ├── tedashi/
│   │   │   ├── TedashiInputPanel.tsx  # 手出し読みモード入力パネル
│   │   │   ├── TedashiWaitChart.tsx   # 最終待ちランキンググラフ・サマリー
│   │   │   └── TedashiRouteTable.tsx  # 遷移ルート一覧テーブル
│   │   ├── FilterPanel.tsx            # 消去法フィルター（牌姿網羅モード）
│   │   ├── Header.tsx                 # ヘッダー・モード切替タブ
│   │   ├── InputPanel.tsx             # 牌・枚数入力（牌姿網羅モード）
│   │   ├── PatternTable.tsx           # パターン一覧テーブル
│   │   ├── ProbabilityChart.tsx       # 確率分布グラフ
│   │   ├── SummaryCard.tsx            # 概要カード
│   │   └── TileChip.tsx               # 共通牌チップ・待ち牌表示コンポーネント
│   ├── lib/                           # 計算ロジック（テスト対象）
│   │   ├── analyzer.ts                # 全パターン列挙・消去法再計算
│   │   ├── combinatorics.ts           # 組み合わせ計算（C(n,k)、bigint対応）
│   │   ├── mahjong.ts                 # 麻雀的解釈ラベル付与
│   │   ├── partitions.ts              # 自然数分割の列挙
│   │   ├── suitEvaluator.ts           # 1色局所シャンテン・待ち評価エンジン
│   │   ├── tamenmatiAnalyzer.ts       # 多面待ち（4/7/10/13枚清一色・何切る）エンジン
│   │   ├── tedashiAnalyzer.ts         # 手出し読み（13枚イーシャンテン競争）エンジン
│   │   └── tiles.ts                   # 牌定義・プリセット
│   ├── types/
│   │   ├── index.ts                   # 型定義集約
│   │   ├── tamenmati.ts               # 多面待ちモード用型定義
│   │   └── tedashi.ts                 # 手出し読みモード用型定義
│   ├── App.tsx                        # メインアプリ（3モード切替統合）
│   ├── main.tsx                       # Reactエントリー
│   └── index.css                      # Tailwind v4 import
├── tests/
│   ├── analyzer.test.ts               # 全パターン・消去法テスト
│   ├── combinatorics.test.ts          # 組み合わせ計算テスト
│   ├── partitions.test.ts             # 自然数分割テスト
│   ├── tamenmatiAnalyzer.test.ts      # 多面待ち・何切るエンジンテスト
│   └── tedashiAnalyzer.test.ts        # 1色評価・手出し読みエンジンテスト
├── docs/
│   └── AI_HANDOVER.md                 # 本ファイル
├── scripts/
│   └── safety_hook.py                 # Antigravityフックスクリプト
├── .gemini/
│   ├── hooks.json
│   └── rules/user_global.md
├── AGENTS.md
├── CLAUDE.md
├── wrangler.jsonc
├── index.html
├── package.json
├── vite.config.ts
├── vitest.config.ts
├── tsconfig.json
└── eslint.config.mjs
```

## 実装済み機能

### 1. 牌姿網羅モード
- 指定した牌種・各残枚数と手牌枚数 N から全組み合わせ（多項係数の総和）を列挙。
- 麻雀的特徴タグ（順子・刻子・対子・両面・ペンチャン・カンチャン・孤立牌）の自動付与。
- タグ・特定牌による消去法絞り込みと生存確率の再計算。

### 2. 手出し読みモード（13枚イーシャンテン競争モデル）
- 対象色（萬子/筒子/索子）、手出し履歴（1回手出し / 2回手出し）、1〜9の現時点未知残り枚数、相方ブロック有効牌枚数 `U_other` を入力。
- `suitEvaluator.ts` により1色の局所シャンテン数・有効牌残り枚数・最終待ち分類（両面多面張 / ノベタン亜両面 / カンペンシャボ / 純粋単騎）・連結塊判定 (`isConnectedBlock`) を厳密判定。
- `tedashiAnalyzer.ts` により超幾何重み（14枚配分）、同率最適打牌のベイズ分岐重み (`1/k`)、中間形での埋まり競争（相方先埋まり＝同色待ち vs 同色先埋まり＝完成）を算出。1回手出し時の完成面子崩し除外にも対応。
- 雀頭配置フィルタ（すべて / 他色頭 P=0 / 同色頭 P=1）、許容ロス（0枚 / 2枚）、純粋単騎除外、関連連結ブロック限定、間隔保持理由判定 (`requireKeepReason`: `u(H1) > u(H1 - X2)`)、完成ブロック表示切替、プリセット（`2p` 間隔 / `1p` 間隔 / 単発 `4p`）に対応。

### 3. 多面待ちモード（4/7/10/13枚清一色・何切る）
- `tamenmatiAnalyzer.ts` による27bitパック和了形逆算生成＋メモリキャッシュで、4枚（495通り）/ 7枚（6,030通り）/ 10枚（32,211通り）/ 13枚（93,600通り）の全聴牌形を4枚使い制限込みで算出。
- 13枚形では相異なる7種の対子のみを認める七対子トグル（デフォルト OFF）に対応。
- 待ち枚数・待ち種類数での上位分布グラフ（上位15形 / 待ち種類数分布）とソート・ページング（50件/ページ）対応ランキング一覧。
- 待ち種類数下限・連結塊限定（`isConnectedBlock`）・含む牌/除外牌/待ち牌による絞り込み。
- 数字列の正規化入力による手牌検索（4/7/10/13枚）および何切る比較（5/8/11/14枚：切牌見え控除後の実質残り待ち枚数・フリテン判定・和了判定）。

## 現在のステータス

- [x] 環境構築完了（Vite + React 19 + TypeScript + Tailwind v4 + Recharts + Vitest）
- [x] Antigravity制御ルール導入（AGENTS.md, CLAUDE.md, .gemini/rules/user_global.md, scripts/safety_hook.py）
- [x] 牌姿網羅モード実装・テスト・ビルド検証完了
- [x] GitHub Publicリポジトリ作成・プッシュ完了（`yd1sgc/mahjong-kata`）
- [x] Cloudflare Workers Builds用設定（`wrangler.jsonc`）追加・デプロイ競合解消完了
- [x] 手出し読みモード（型・1色評価・競争モデルエンジン・UI・Vitestテスト）実装
- [x] 多面待ちモード（4/7/10/13枚清一色・七対子トグル・何切る・ランキングUI・Vitestテスト）実装
- [x] 全テスト（Vitest 34件）・ESLint（エラー0件）・本番ビルド（`tsc -b && vite build`）検証完了

## 直近TODO

1. 必要に応じた追加機能の要望検討（役・ドラ考慮、他巡目モデル拡張、牌表示の画像化など）
2. 公開環境（Cloudflare Workers等）での動作確認
