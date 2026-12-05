# Morandi Markdown Viewer

一个纯前端、本地优先的 Markdown 阅读器。打开本地 Markdown 文件，使用 MorandiGarden 浅色/暗色样式阅读，并通过浏览器打印功能导出 PDF。

## 特性

- **本地文件**：选择单个 Markdown 文件，或选择整个文件夹以解析相对图片资源；也支持拖放文件。
- **本地处理**：Markdown 内容不会上传到服务器；文件只保存在当前页面内存中。
- **双主题**：太阳/月亮图标切换，阅读器 UI 与文档样式同步切换。
- **渲染**：Markdown-it、Shiki（行/词标注）、Mermaid、KaTeX、脚注、任务列表、行内高亮、Front Matter、Callout。
- **目录**：左侧标题大纲及文档内目录链接。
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

构建产物位于 `dist/`，可直接部署到 Cloudflare Pages 或 GitHub Pages。

### Cloudflare Pages

- Framework preset: **Vite**
- Build command: `npm run build`
- Build output directory: `dist`
- Node version: 22

### GitHub Pages

仓库包含 GitHub Actions Pages 部署工作流。将仓库 Settings → Pages → Build and deployment → Source 设置为 **GitHub Actions**，之后推送到 main 即自动构建并发布。

## 使用

1. 点击顶部文件夹图标，选择一个 `.md` 文件。
2. 若文档引用同目录图片，建议使用“打开文件夹”选择包含 Markdown 和图片的目录。
3. 使用太阳/月亮图标切换主题。
4. 点击打印图标，在浏览器打印窗口选择“另存为 PDF”。

快捷键：`Ctrl/⌘ + O` 打开文件，`Ctrl/⌘ + P` 导出 PDF。

## 隐私与限制

文件读取通过浏览器 File API 完成，不会自动发送到任何服务端。外链图片和外部链接仍由浏览器按需访问。PDF 导出依赖浏览器打印功能；不同浏览器的页眉页脚选项可能略有区别。
