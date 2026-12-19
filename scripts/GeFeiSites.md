# InkLift 的 GeFeiSites 草稿材料

目标域名为 extractsignature.com。此包没有站点 ID 或令牌。所有页面均为本地草稿。没有在远程后台建站、上传素材、绑定域名或发布。

## 文件

- site.json 是站点简报和设置建议。创建时使用 name、type、locale、brief 和经确认的域名。settings 单独合并，勿覆盖远端其他配置。
- brand.json 对应 brand_set 的图标、分享图、替代文本。assets.json 是本地预览资产映射。
- theme 目录含工具模板、隐私与使用说明模板、共享样式。
- phase-1 和 phase-2 兼容之前的本地预览地址，内容一样，任选一份。pages.json 包含图片签名提取首页、PDF 提取页、去背景页及隐私说明，状态均为 draft。tools 下的三个 JSON 对应各自的编辑器与使用说明。PDF 工具内嵌练习文档。
- settings.json 提供 llms_full_txt 和 llms_txt_extra。平台原生提供 /llms.txt、/llms-full.txt 和已发布页面的 Markdown。根目录 redirects.json 给出通过 redirect_put 配置的六条旧路径转向及三个别名，托管版的 /pricing.md 指向含价格表的完整说明。本地预览直接提供所有文本文件。
- static/_a 存放项目用到的字体、图片和图标，static/assets/pdfjs 为本机预览的 PDF 依赖。GeFeiSites 托管版按需从 jsDelivr 加载锁定版本的 PDF.js 模块和资源，文件在访客浏览器中处理。独立静态站仍使用本地 PDF.js。

## 有域名后

1. 读取最新 get_guide、list_sites。确认域名及 Cloudflare 绑定意愿。新建站点会触发绑定。已有线上网站的域名要先按平台流程评估迁移。
2. 只改目标站点。读取 get_site、theme_read、page_read 与 site_tool_get 并核对已有内容。实际素材路径由 asset_put 返回。用素材原文件名到返回路径的 JSON 映射设置 GFS_ASSET_MAP，再运行 npm run gefeisites。
3. 用 brand_set 和 update_site 准备品牌及站点设置。按次序写入主题、工具、页面草稿。保留版本检查，避免覆盖其他修改。合并 settings.json 并核对文档别名。
4. 在后台调用 preview、check 复核域名、素材、隐私说明、移动端、导出、CDN 和多页 PDF。草稿状态会影响线上发布检查。未经授权不切换 ready，不执行发布。
