# InkLift 签名提取工具

| 本地预览 | 主关键词 | 主要功能 |
| --- | --- | --- |
| [首页](http://127.0.0.1:4184/) | extract signature from image、signature extractor | 扫描、图片提取、裁剪、免费导出 |
| [PDF 提取](http://127.0.0.1:4184/extract-signature-from-pdf/) | extract signature from pdf | 任意页手动选择、跨页批量提取 |
| [去背景](http://127.0.0.1:4184/signature-background-remover/) | signature background remover | 清理笔迹、阴影处理、透明 PNG |

三个页面均有独立标题、说明和问答。首页同时承接 scan signature from image、crop signature from image 和 signature extractor online free，去背景页兼顾 clean up signature online 和 signature to transparent png。左侧 Examples 下拉菜单保留此前全部示例，脚本配置在 scripts/tasks.cjs 与 scripts/sample-sets.cjs。

静态站默认使用 https://extractsignature.com 作为 canonical 和站点地图的目标域名，可用 SITE_URL 覆盖。public/_redirects 提供旧网址的 301 规则，静态服务器若不支持这些规则会使用 noindex 跳转文件。GeFeiSites 版见 redirects.json，部署时需应用重定向配置。独立的隐私与使用条款不计入工具页。当前未发布。

上线后在 Google Search Console 的搜索结果报告中筛选首页，分别查看 extract signature from image 和 signature extractor 的展示及点击，再按同一查询比较不同网址。去背景和 PDF 词分别检查落地页。暂时没有展示时，先查收录和规范网址。

## 免费编辑与批量提取

- 所有工具页都能从首屏进入 Batch extraction，点 Try sample files 即可试用。PDF 选页时可点 Find signatures across pages，返回后保留原来的页码和选区。手动选取任意页和重复导出始终免费。
- Day Pass 拟定 $2.99／24 小时。当前为免费预览，未配置支付、授权有效期或订阅。单次预览最多 10 个文件，每个 20 MB，合计 50 页与 100 个结果。批量导出使用编辑器当前墨色，按最长边 2400 像素处理，下载 ZIP 时只包含选中的透明 PNG。
- public/batch.js 在浏览器里筛选可能的笔迹区域，并生成 ZIP。规则根据相邻笔画和连通区域判断，遇到复杂表格、断开的字迹或手写注释可能误判。请核对裁切结果，必要时用手动编辑器重新选取。
- scripts/pages/pricing.html、batch.html 和 compare.html 管理定价、批量对话框和竞品对比。npm test 包括 20 页 PDF 手动下载、自动查找、ZIP 内容检查和移动端测试。

## 本地预览

- [GeFeiSites 本地预览](http://127.0.0.1:4184/) 使用 dist/engine-2，可用 npm run preview:phase2 重新启动。保留的 4183 端口使用相同页面。
- public 是可直接托管的静态版。在项目目录运行 python3 -m http.server 4185 --bind 127.0.0.1 --directory public 后打开 [静态版](http://127.0.0.1:4185/)。
- 浏览器通过 HTTP 或 HTTPS 加载扫描图、PDF.js 模块和 Worker。静态服务器应以 JavaScript 类型返回 .mjs 文件。
- previews/engine-home-full.png 是整页长图，previews/engine-home-1440.png 和 previews/engine-home-390.png 为首屏截图。

## 开发

使用 Node 22.13+，安装依赖用 npm ci。浏览器测试需要 npx playwright install chromium。

- scripts/template.html 定义编辑器和页脚。scripts/pages.cjs 定义标题、摘要和问答。scripts/pages/ 下的 home.html、examples.html、guide.html 和 selection.html 分别对应图文说明、场景、操作步骤、PDF 选区。
- public 下维护交互脚本、样式、文本说明和素材。纸张照片来自 [Wulan Sari](https://unsplash.com/photos/black-pen-on-white-paper-_8Av8gw79UY)，叠加的虚构签名由编辑器实际提取。
- npm run build 更新静态版。提供 SITE_URL 时构建正式 canonical 和站点地图。未设置时使用上面的目标域名。
- npm test 检查工具、模块顺序、移动端、下载、PDF 和链接。剪贴板使用模拟接口。npm run screenshots 生成静态版截图。
- npm run gefeisites 生成 dist/gefeisites 本地草稿，详见 scripts/GeFeiSites.md。两套目录用于兼容原有预览地址，均包含全部工具页。npm run test:gefeisites 检查本地模板拼装结果。
- scripts/pages/pdf.html 与 remover.html 定义两张内页，backdrops.html 提供透明度预览控件。运行 node scripts/sample-pdf.cjs 可重新生成 public/assets/sample.pdf。
- 当前未绑定域名，未发布。历史版本保留在 dist/archive-multipage。dist/held-assets 仅供本地留存，不属于网站交付目录。
