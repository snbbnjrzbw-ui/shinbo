# ユーザー管理アプリ

Node.js / Express / PostgreSQL / Prisma / EJS で作った、実用的なユーザー管理アプリです。ログイン、権限管理、部署管理、画像アップロード、CSV出力、パスワードリセット、招待、操作ログ、ダッシュボードに対応しています。

## 使用技術

- Node.js
- Express
- PostgreSQL
- Prisma
- EJS
- bcrypt
- Passport
- express-session
- express-validator
- multer
- nodemailer
- json2csv
- Bootstrap

## 機能一覧

- ユーザー登録
- 登録・編集時に既存部署を選択、または新しい部署を作成
- メールアドレスとパスワードによるログイン / ログアウト
- セッションによるログイン状態管理
- admin / user の権限管理
- ユーザー一覧、検索、詳細、編集、削除
- ユーザー一覧のステータス検索、並び替え、ページネーション
- ユーザー一覧でアイコン画像または名前の頭文字を表示
- プロフィール画像のプレビュー、変更、削除
- プロフィール公開 / メール公開の設定
- ユーザーステータス管理（active / inactive / invited / suspended）
- 部署の追加、編集、削除
- 部署ごとの人数カード表示
- jpg / jpeg / png のアイコン画像アップロード
- admin向けCSV出力
- admin向けユーザー招待
- admin向け操作ログ
- ログイン後のダッシュボード
- X風の掲示板タイムライン
- 掲示板へのテキスト投稿、画像付き投稿、いいね、返信、削除
- じょぷこい機能（ラブ傾向・趣味・理想のデートを見ながら、候補ユーザーへLove / Nope、相互Love表示）
- メール送信によるパスワードリセット
- CSRF対策、入力値バリデーション、画像ファイル制限

## セットアップ方法

```bash
npm install
cp .env.example .env
```

`.env` の `DATABASE_URL` やメール設定を自分の環境に合わせて変更してください。

## .env の設定例

```env
DATABASE_URL="postgresql://postgres:password@localhost:5432/user_management_app?schema=public"
SESSION_SECRET="change-this-session-secret"
APP_URL="http://localhost:3000"
PORT=3000

SMTP_HOST="smtp.example.com"
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER="your-smtp-user"
SMTP_PASS="your-smtp-password"
MAIL_FROM="User Management App <no-reply@example.com>"
```

## DBマイグレーション方法

PostgreSQLで `user_management_app` データベースを作成してから実行します。

```bash
npx prisma migrate dev --name init
```

追加機能を入れたあとなど、DB定義が変わった場合は次のように別名でマイグレーションします。

```bash
npx prisma migrate dev --name add_management_features
```

初期データを入れる場合は、次を実行します。

```bash
npx prisma db seed
```

seedを実行すると、以下の管理者ユーザーが作られます。

- メールアドレス: `admin@example.com`
- パスワード: `admin1234`

## 起動方法

開発用:

```bash
npm run dev
```

本番に近い起動:

```bash
npm start
```

ブラウザで `http://localhost:3000` を開いてください。

## ネットに公開する方法

PCをつけっぱなしにせず、外部のブラウザからURLで見られるようにするには、Renderなどのクラウドにデプロイします。

### Renderで公開する流れ

1. このプロジェクトをGitHubにpushします。
2. RenderでPostgreSQLを作成します。
3. RenderでWeb Serviceを作成し、GitHubリポジトリを接続します。
4. Web Serviceの設定を次のようにします。

```text
Build Command: npm install && npm run build
Start Command: npm run start:prod
```

5. Environment Variablesに以下を設定します。

```env
NODE_ENV=production
DATABASE_URL=Render PostgreSQL の External Database URL
SESSION_SECRET=長くて推測されにくい文字列
APP_URL=https://発行されたRenderのURL
SMTP_HOST=smtp.example.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=your-smtp-user
SMTP_PASS=your-smtp-password
MAIL_FROM="User Management App <no-reply@example.com>"
```

`render.yaml` も用意しているので、Render Blueprintとして読み込むこともできます。読み込み後、`APP_URL` とメール設定は自分の環境に合わせて変更してください。

### 公開時の注意

- `uploads/` に保存した画像は、無料クラウド環境では再起動や再デプロイで消える場合があります。本格運用するなら Cloudinary や S3 などの外部画像ストレージに変更してください。
- 公開URLを配る前に、管理者パスワードと `SESSION_SECRET` は必ず強いものに変えてください。
- SMTPを設定しないと、パスワードリセットや招待メールは送れません。

## 主なURL

- `http://localhost:3000/`: 未ログインならホーム、ログイン済みならダッシュボードへ移動します。
- `http://localhost:3000/login`: ログイン画面です。
- `http://localhost:3000/register`: 通常のユーザー登録画面です。
- `http://localhost:3000/dashboard`: ユーザー数、部署人数、最近の操作を見られるダッシュボードです。
- `http://localhost:3000/board`: X風の掲示板タイムラインです。投稿、画像添付、いいね、返信ができます。
- `http://localhost:3000/matching`: じょぷこい画面です。ラブ傾向や趣味を見ながらLove / Nope、マッチ済み確認ができます。
- `http://localhost:3000/users`: ユーザー一覧、検索、並び替え、ページ送りができます。
- `http://localhost:3000/departments`: adminだけが使える部署管理画面です。
- `http://localhost:3000/admin/invitations`: adminだけが使えるユーザー招待画面です。
- `http://localhost:3000/admin/audit-logs`: adminだけが見られる操作ログ画面です。

## 管理者ユーザーの作り方

seedを使う方法:

```bash
npx prisma db seed
```

任意の管理者を作る方法:

```bash
npm run create-admin -- "管理者名" admin@example.com password123
```

同じメールアドレスがある場合は、そのユーザーを管理者に更新します。

## ディレクトリ構成

- `app.js`: Expressアプリの起動、共通ミドルウェア、ルーティングを設定します。
- `config/passport.js`: Passportのログイン認証処理を設定します。
- `controllers/`: 画面ごとの具体的な処理を書いています。ユーザー管理、認証、部署管理、ダッシュボード、招待管理などがあります。
- `routes/`: URLとcontrollerの対応を定義しています。
- `middleware/`: ログイン確認、管理者確認、画像アップロード設定を置いています。
- `views/`: EJSテンプレートです。画面のHTMLを作ります。
- `public/`: CSSや画像プレビュー用JavaScriptなど、ブラウザから直接読む静的ファイルを置きます。
- `lib/audit.js`: ユーザー操作を操作ログとして保存します。
- `lib/mailer.js`: パスワード再設定メールと招待メールを送ります。
- `prisma/schema.prisma`: DBテーブル、リレーション、Role / UserStatus / InvitationStatus enumを定義します。
- `prisma/seed.js`: 初期管理者と部署を作成します。
- `uploads/`: アップロードされたアイコン画像を保存します。
- `scripts/createAdmin.js`: コマンドラインから管理者ユーザーを作ります。

## 初心者向けの処理の流れ

1. ユーザーがURLへアクセスします。
2. `routes/` が、どのcontrollerを動かすか決めます。
3. `controllers/` が、DB取得や保存などの処理を行います。
4. PrismaがPostgreSQLとやり取りします。
5. 処理結果を `views/` のEJSに渡して、HTMLとして表示します。

ログインが必要な画面では `middleware/auth.js` が先に動きます。adminだけが使える画面では、同じファイルの `ensureAdmin` が権限を確認します。
