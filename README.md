# Soil-Modeling

液状化解析用の一次元地盤モデルを作成する静的 Web アプリを `site/` 配下に実装しています。
GitHub Pages で公開する前提で、入力テーブル、地下水位による層分割、N値の層別割当、候補層抽出、JSON/CSV 出力、簡易レポート生成までをブラウザ内で完結させます。

## 構成

- `site/index.html`
  アプリ本体。入力UI、結果表示、可視化、出力ボタンを含みます。
- `site/styles.css`
  画面全体のスタイル定義です。
- `site/app.js`
  地盤モデル生成ロジック、バリデーション、可視化、JSON/CSV 出力を実装しています。
- `.github/workflows/deploy-pages.yml`
  `site/` ディレクトリを GitHub Pages にデプロイする GitHub Actions ワークフローです。

## ローカル確認

ビルドは不要です。`site/index.html` をブラウザで開くか、簡易サーバーで確認できます。

```bash
cd /Users/mina25/WorkSpace/Soil-Modeling
python3 -m http.server 4173
```

その後、ブラウザで `http://localhost:4173/site/` を開いて確認してください。

## GitHub Pages 公開

1. GitHub リポジトリの Pages 設定で公開元を `GitHub Actions` にします。
2. `main` または `master` へ push すると `.github/workflows/deploy-pages.yml` が実行されます。
3. ワークフローは `site/` ディレクトリのみをアップロードして公開します。

## 注意

- この初期版は「液状化解析用モデルの整理」と「候補層抽出」が主目的です。
- FC、IP、D50、D10、地震動条件が不足している場合、正式な FL / PL / H1 / Dcy の計算は行いません。
- 最終的な液状化判定や設計判断は、地盤技術者または設計者による確認が必要です。
