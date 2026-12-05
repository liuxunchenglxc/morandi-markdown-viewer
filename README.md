# Morandi Markdown Viewer

一个纯前端、本地优先的 Markdown 阅读器。打开本地 Markdown 文件，使用 MorandiGarden 浅色/暗色样式阅读，并通过浏览器打印功能导出 PDF。

## 特性

- **本地文件**：选择单个 Markdown 文件，或选择整个文件夹以解析相对图片资源；也支持拖放文件。
- **本地处理与刷新恢复**：Markdown 文件及所选文件夹资源保存在浏览器 IndexedDB 中，刷新页面后自动恢复；文件不会上传到服务器。
- **双主题**：太阳/月亮图标切换，阅读器 UI 与文档样式同步切换。
- **渲染**：Markdown-it、Shiki（行/词标注）、Mermaid、KaTeX、脚注、任务列表、行内高亮、Front Matter、Callout。
- **目录**：左侧标题大纲及文档内目录链接，按标题层级自动编号（如 `1`、`1.1`、`1.2.1`）；移动端默认收起侧栏。
- **PDF**：使用浏览器原生打印对话框，选择“另存为 PDF”。打印样式会隐藏应用工具栏，只输出文档。
- **无编辑功能**：专注阅读和导出。

## 本地开发

需要 Node.js 22+。

```bash
npm install
npm run dev
```

## 构建

```bash
npm run build
npm run preview
```

构建产物位于 `dist/`。

### Cloudflare Pages（GitHub Actions Direct Upload）

仓库包含 `.github/workflows/cloudflare-pages.yml`。该工作流会在推送到 `main` 后自动安装依赖、构建 `dist/`，并通过 Wrangler Direct Upload 发布到 Cloudflare Pages。它不使用 Cloudflare Pages 的 Git 集成，因此不依赖 Cloudflare 克隆 Git 仓库，适用于 Git SHA-256 对象格式仓库。

首次配置：

1. 在 Cloudflare Pages 中创建一个 **Direct Upload** 项目，并记下项目名称。初始化项目时如果页面要求先上传文件，可以先上传一个临时的 `index.html`；首次 Actions 部署会用真正的构建产物完整替换该临时内容。
2. 在 Cloudflare 创建 API Token，权限至少包含目标账户的 **Cloudflare Pages: Edit**。
3. 在 GitHub 仓库 Settings → Secrets and variables → Actions 中添加：
   - Repository secret `CLOUDFLARE_API_TOKEN`：Cloudflare API Token。
   - Repository secret `CLOUDFLARE_ACCOUNT_ID`：Cloudflare Account ID。
   - Repository variable `CLOUDFLARE_PAGES_PROJECT_NAME`：上一步创建的 Pages 项目名称。
4. 将部署工作流合并到 `main`。之后每次推送到 `main` 都会自动部署；也可以在 Actions 页面手动运行 **Deploy to Cloudflare Pages**。

`main` 分支会作为生产部署分支。部署完成后，Cloudflare Actions 日志会显示站点地址。

### GitHub Pages

仓库同时包含 GitHub Actions Pages 部署工作流。将仓库 Settings → Pages → Build and deployment → Source 设置为 **GitHub Actions**，之后推送到 main 即自动构建并发布。

## 使用

1. 点击顶部文件夹图标，选择一个 `.md` 文件。
2. 若文档引用同目录图片，建议使用“打开文件夹”选择包含 Markdown 和图片的目录。
3. 使用太阳/月亮图标切换主题。
4. 点击打印图标，在浏览器打印窗口选择“另存为 PDF”。

快捷键：`Ctrl/⌘ + O` 打开文件，`Ctrl/⌘ + P` 导出 PDF。

## 隐私与限制

文件读取通过浏览器 File API 完成，并将当前打开的文件及所选文件夹资源暂存在浏览器 IndexedDB 中，不会自动发送到任何服务端。清除网站数据或浏览器存储可能会删除暂存内容；外链图片和外部链接仍由浏览器按需访问。PDF 导出依赖浏览器打印功能；不同浏览器的页眉页脚选项可能略有区别。


## 字体说明

阅读器为网页端提供阿里巴巴普惠体 3.0 Regular / Bold 与 JetBrains Mono Regular / Bold 字体，浏览器会按需加载并缓存；中文字体基于《通用规范汉字表》精简，未覆盖的生僻字由设备中文字体回退显示。字体文件由 jsDelivr CDN 提供，因此首次加载字体需要网络连接。
