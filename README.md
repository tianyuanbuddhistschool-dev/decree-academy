# 神聖法令集 · 教導中心

四語言（繁體粵語／普通話簡體／English／Tiếng Việt）神聖法令集教學系統，含真人男聲語音朗讀。

## 功能

- **5 個核心教學單元**：認識真我 → 三種工具 → 連結高我 → 紫火焰 → 每日儀軌
- **全書 3223 段**四語言對照 + 白話解釋（「唔識睇都一睇就明」）
- **男聲語音朗讀**：粵語／普通話／英文／越南文（Microsoft Edge 神經網絡語音生成真 MP3，唔使靠瀏覽器）
- **全文搜尋**、語言即時切換、連續朗讀
- 黑金深色主題（金／綠字），手機／桌面響應式

## 技術

- 純靜態：HTML + CSS + Vanilla JS（無框架、無後端）
- 資料：`data/decrees.json`（2MB）、`data/lessons.js`
- 音頻：`audio/lessons/*.mp3`（核心課程）、`audio/verses/*.mp3`（全書段落）
- 語音引擎：`js/voice.js`（Web Speech API fallback）＋ MP3 優先播放

## 部署

Cloudflare Pages 靜態託管。GitHub：`tianyuanbuddhistschool-dev/decree-academy`

## 版權

原書《Essential Affirmations, Mantras and Decrees》版權歸 The Summit Lighthouse 所有。
本系統為私人研讀用途之四語言教學整理，請勿作商業使用或對外發佈原書全文。
