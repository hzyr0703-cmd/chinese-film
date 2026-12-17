# 一镜一卡

在 projects/ink 下为每期准备一个 UTF-8 JSON。现成范例为项目内的 projects/ink/一篙红.cards.json。图像路径相对 JSON 所在目录。跨目录使用绝对路径也可。

根字段用 title、series、season 和 shots。每镜填 name、scale、duration（秒）、camera、image、lead、colors 和 notes。脚本按数组顺序编号。

- lead 是一句能从这张图读出的情节。写一句，约 18 字以内。
- colors 用三组色值与中文名。取本镜的主色、点色和亮色。
- notes 用四组三元数组。每组为两字标签和两行文字，每行约 16 至 26 字。写具体位置、时机、取舍和可见结果。结尾镜把「剪接」换成「收尾」。
- 黑底、思源宋体、正文 27 像素，单张横幅等比完整显示。剧照中保留人物和关键前景，卡片上只排这一镜。

项目根目录运行示例

~~~powershell
node "C:/Users/Administrator/.codex/skills/chinese-film/scripts/cards.cjs" "projects/ink/一篙红.cards.json" "tmp/试排-一篙红"
~~~

第二个参数传入全新的目标目录。正式稿用 output/YYYY-MM-DD/片名/创作卡，重排用新版本目录。先看预览中的字距、标题、色名与正文，再打开原图查细节。校验失败按提示改短文字，优先保留动作细节。

本机使用 Node.js、Codex 自带的 Playwright、Edge 和思源宋体。图片文件随项目保留。脚本只排版，视频时长采用传入的数据。
