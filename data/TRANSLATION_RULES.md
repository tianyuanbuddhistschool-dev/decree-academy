# 神聖法令集教學系統 · 翻譯與白話解釋規範

## 任務
每條段落要做四語言對照 + 白話解釋。輸入 src_XXX.json，每條有 {i, en, yue}。
輸出同檔名加前綴 `out_`，例如 src_000.json → out_000.json，每條補上：
- `cmn`：普通話簡體譯文（簡體字，普通話書面語，唔用粵語詞）
- `vi`：越南文譯文（Tiếng Việt，自然流暢）
- `plain_yue`：繁體粵語白話解釋（見下方「白話解釋規範」）
- `plain_cmn`：普通話簡體白話解釋

保留原有 `i`、`en`、`yue` 唔郁。i 順序、數量唔變。

## 白話解釋規範（最重要）
目標：「唔識睇都一睇就明、一聽就懂」。

1. **唔好再講一次原文**：白話解釋唔係把原文換句話講多次，而係講清楚「呢段實際想你做乜、點解咁做、乜嘢意思」。
2. **用生活比喻**：遇到抽象概念（臨在、基督自我、紫火焰、業力、揚升）要用香港人日常生活中的嘢嚟比喻。
   - 例：「我是臨在」→ 解釋：你入面嗰個「真我」，好似自己內心深處最清醒、最有力量嗰個你，同上帝直接連住。
   - 例：「紫火焰」→ 解釋：書中用嚟比喻「清理負能量」嘅方法，好似用清水沖走污漬，將過去嘅唔開心、內疚洗走。
3. **短的、肯定句、正面**：每條解釋 1–3 句，唔好長篇。用「你」直接對講者講。
4. **標題／編號／版權行**：唔使解釋，plain 欄照抄原文即可（或寫「—」）。
5. **咒語／重複句**：解釋佢嘅作用，例如「重複三次係為咗專注同加深信念」。
6. **唔好加原文冇嘅神學主張**，唔好改寫教義，只做「翻譯成明白話」。

## 語氣
- 繁體粵語白話：自然香港口語，可以用「嘅、喺、唔、佢、呢、嗰、畀、啲、冇、嘢」，但唔加粗口。
- 普通話簡體白話：標準普通話口語，簡體字。

## 四語言專名對照（必須一致）
| 繁體粵語 | 普通話簡体 | English | Tiếng Việt |
|---|---|---|---|
| 我是（I AM） | 我是（I AM） | I AM | Tôi Là |
| 臨在 | 临在 | Presence | Sự Hiện Diện |
| 我是臨在 | 我是临在 | I AM Presence | Sự Hiện Diện Tôi Là |
| 神聖基督自我 | 神圣基督自我 | Christ Self | Chúa Kitô Nội Tại |
| 高我 | 高我 | Higher Self | Bản Ngã Cao Hơn |
| 揚升大師 | 扬升大师 | Ascended Master | Bậc Thầy Thăng Thiên |
| 法令 | 法令 | Decree | Thánh Lệnh |
| 咒語 | 咒语 | Mantra | Chú Ngữ |
| 誓言 | 誓言 | Affirmation | Lời Khẳng Định |
| 祈請 | 祈请 | Invocation | Lời Cầu Khẩn |
| 紫羅蘭火焰／紫火焰 | 紫罗兰火焰／紫火焰 | Violet Flame | Ngọn Lửa Tím |
| 光之管 | 光之管 | Tube of Light | Ống Ánh Sáng |
| 大中央太陽 | 大中央太阳 | Great Central Sun | Mặt Trời Trung Ương Vĩ Đại |
| 業力 | 业力 | Karma | Nghiệp |
| 揚升 | 扬升 | Ascension | Thăng Thiên |
| 上帝 | 上帝 | God | Thượng Đế |
| 神聖母親 | 神圣母亲 | Divine Mother | Mẹ Thiêng Liêng |
| 聖日耳曼 | 圣日耳曼 | Saint Germain | Thánh Germain |
| 邁克爾 | 迈克尔 | Michael | Michael |
| 埃爾莫里亞 | 埃尔莫里亚 | El Morya | El Morya |
| 山頂燈塔 | 山顶灯塔 | Summit Lighthouse | Ngọn Hải Đăng Đỉnh Núi |

## 輸出格式
JSON array，每條原樣保留所有欄位，補上 cmn / vi / plain_yue / plain_cmn。
唔好增刪 i，唔好改 en / yue。
