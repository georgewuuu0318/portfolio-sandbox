# V0.4 發布與復原驗證

日期 2026-11-30。所有實測使用本機隔離副本及合成資料。V0.3 桌面工作目錄未納入這次測試。

| 項目 | 結果 |
| --- | --- |
| 草稿與發布隔離 | 瀏覽器於本機 Git 模式建立並儲存合成頁。草稿存在 cms/pages 分支，main 查無檔案，前台回應 404。以 Git 將草稿合併到隔離 main 後，前台及重新建置產物皆能讀取該頁。 |
| OAuth | 自動測試通過 state 不符、取消授權、PKCE、無寫入權限拒絕與授權成功訊息。GitHub API 使用合成回應。 |
| 建置與狀態 | 帶測試變數的 Pages 子路徑建置通過。靜態後台使用 GitHub 設定，包含版本工具連結及公開 SHA 標記。自動測試確認失敗或 SHA 不相符時不顯示「目前上線」。 |
| 版本還原 | 以合成 GitHub API 回應測試還原分支及單一檔案 PR。測試涵蓋 stale main 和不允許路徑。 |
| 備份復原 | 建立本機 Git bundle 後以 mirror clone 復原，確認合成媒體、草稿分支與標籤存在。 |
| 尚待沙盒 | 真實 Cloudflare Worker、OAuth 授權、GitHub PR、合併後 Actions、Pages 部署失敗保留舊版、GitHub ZIP 下載及固定設定檔的 Editorial Workflow 全流程。 |

測試命令 `pnpm test`，共 5 項。實際設定與沙盒清單見 [RELEASE.md](RELEASE.md)。
