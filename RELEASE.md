# V0.4 發布與復原手冊

## 1. 免費沙盒

以只含合成測試資料的新公開 GitHub Project Repository 驗證。從此版本的乾淨來源開始，分支使用 main。GitHub Repository 的 Settings → Pages → Build and deployment → Source 選 GitHub Actions。先走 project 路徑，並確認它和舊站使用不同路徑。GitHub 會提供 hostname 和 base path。

使用 Workers Free 帳戶建立獨立的 OAuth Worker。複製 `workers/decap-oauth/wrangler.example.toml` 為同目錄 `wrangler.toml`，填入 GitHub Pages **origin**、Worker **origin** 和完整 Repository 名稱。兩個 origin 均省略路徑與尾端斜線。GitHub OAuth App 的 callback 填 Worker URL 加 `/callback`。Client ID 和 Client Secret 透過 Cloudflare Worker secret 注入。GitHub Repository 的 Actions variable `PORTFOLIO_OAUTH_URL` 填 Worker origin。勿提交憑證、私稿、測試以外的資料或使用中的公開網站。

Worker 只接受 GitHub provider，使用 state、PKCE、五分鐘安全 Cookie 和固定來源的 Decap popup 握手。OAuth 的 public_repo scope 作用於授權帳號可存取的公開儲存庫。Worker 交付 token 前會確認網站 repo 為公開且帳號具 push 權限。GitHub OAuth App 的註冊、授權和 Worker secrets 由帳號擁有者在各服務介面完成。

[GitHub Pages 工作流程](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages) · [OAuth App 授權](https://docs.github.com/en/apps/oauth-apps/building-oauth-apps/authorizing-oauth-apps) · [Worker secrets](https://developers.cloudflare.com/workers/configuration/secrets/)

## 2. 草稿、預覽與部署

1. 在 Pages 的 `/admin/` 使用 GitHub 登入。在測試項目填資料並儲存草稿。Decap Editorial Workflow 會用分支與 PR 保存草稿。用右側預覽核對版型。
2. 確認要公開的文件勾選「公開顯示」，經審閱再發布。PR 只執行建置檢查。合併到 main 才會部署。建置失敗會阻止 Pages 部署 job。
3. 在「發布狀態與備份」看目前公開的 SHA 和各次 Actions 結果。介面只在成功流程的 SHA 和公開版本標記吻合時顯示該流程「目前上線」。
4. 沙盒分別驗證授權及不具權限的帳號、草稿可見性、發布成功、建置故障、版本還原與媒體。網站設定等固定檔案也要驗證 Decap 草稿與發布，遇到版本限制時可透過 GitHub PR 編輯，而後台固定檔案完整流程仍需驗收。

對外可見的公開 repo 草稿分支及 PR 會留下 Git 紀錄。機密稿件存放在獨立加密工作區。想在本機測試 Git 草稿模式，可在獨立的乾淨 Git 工作副本用 `CMS_MODE=git pnpm dev:cms`。V0.3 的檔案模式仍是本機啟動的預設。

## 3. 歷程與還原

登入後進入「發布狀態與備份」，輸入檔案路徑，例如 `content/works/檔名.md` 或 `src/config/site.json`。按「查詢歷程」，在對應 SHA 點「建立還原 PR」，到 GitHub 檢視差異再合併。還原只改該檔案。需要回復相關媒體時，在同一批審閱處理其引用。工具會拒絕已過期的 main 快照、相同版本和不在 main 歷史內的提交。需另留意 merge 前 main 的後續變更。超過 1 MB 或需要多檔原子還原時，使用 Git 工作副本建立一個還原 PR。意外中止若留下 restore 分支，可到 GitHub 檢查。 [GitHub Contents API](https://docs.github.com/en/rest/repos/contents)

## 4. 備份與復原

管理頁 ZIP 是一個 SHA 的完整來源快照，含已提交的內容與媒體。要完整保存 Git 歷史和本機可見 refs，先備妥含所需遠端分支與標籤的乾淨 Git 工作副本，提交需要保存的資料，再執行以下指令。僅在確認內容符合其公開或私人儲存用途時才提交。

```sh
node scripts/backup.mjs /path/to/portfolio.bundle
git clone --mirror /path/to/portfolio.bundle portfolio-mirror.git
git clone portfolio-mirror.git portfolio-recovered
```

校對 SHA、分支、標籤與媒體，再在復原目錄安裝及建置。快照未包含未提交檔案、獨立私稿、外部媒體原檔與 OAuth secret。私稿及外部原檔依獨立儲存流程備份，secret 從服務帳號重新簽發或注入。GitHub PR 對話、Issues 與服務設定另有其存放位置。

## 5. 開發驗證

執行 `pnpm test` 檢查 OAuth 模擬回應、權限拒絕、PR 還原與部署狀態。這些測試使用合成回應。正式 Pages 部署、實際 OAuth 及 GitHub PR 尚待沙盒驗收。若仍在使用 V0.3 的本機連接埠，可在另一份工作副本執行 `PORTFOLIO_PORT=4324 CMS_PORT=8084 pnpm dev:cms`。
