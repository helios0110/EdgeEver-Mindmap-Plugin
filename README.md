# Mermaid MindMap Preview（EdgeEver 插件）

将笔记中 mermaid `mindmap` 代码块渲染为**标准放射状思维导图**的 EdgeEver 社区插件。

## 背景

EdgeEver 内置 mermaid 12.3.0 渲染，但全局 `layout: "dagre"` 会让 mindmap 画成上下层级树而非放射状脑图。本插件在独立面板中用 mermaid 官方推荐的 `cose-bilkent` 布局重新渲染，得到标准脑图形态。

## 安装

### 方式 A：GitHub 仓库安装（推荐）

1. 把本目录三个文件（`manifest.json` / `main.js` / `styles.css`）推送到你的 GitHub 仓库根目录；
2. 创建 Release，tag 填 `1.0.0`（或 `v1.0.0`），把三个文件作为 Release 资产上传；
3. EdgeEver → 设置 → 插件与主题 → 从 GitHub 安装，输入 `https://github.com/<你>/<仓库名>`。

### 方式 B：Manifest URL 安装（本地/快速）

1. 把三个文件放到任何支持 HTTPS + CORS 的静态托管（GitHub Pages / jsDelivr 仓库）；
2. EdgeEver → 插件市场 → Manifest URL 安装，填 `manifest.json` 的 URL。

## 使用

1. 打开含 ` ```mermaid ` `mindmap` 代码块的笔记；
2. 可选中代码块文字（可选），不选则自动取笔记中第一个 mindmap 块；
3. 笔记工具栏菜单 → 「Mermaid MindMap Preview / Mermaid 思维导图预览」；
4. 弹窗面板中查看放射状脑图，可直接另存 SVG。

## 技术说明

- mermaid v11 ESM 从 jsDelivr CDN 懒加载（manifest `networkHosts` 已声明 `cdn.jsdelivr.net`）；
- 渲染配置：`securityLevel: "strict"`，布局不强制（mindmap 默认即 cose-bilkent），作者代码块内已有 frontmatter/init 配置时不覆盖；
- 无任何宿主 DOM 越权操作，权限仅声明 `editor:read / notes:read / ui:commands / ui:panels / ui:notices`。

## 文件

- `manifest.json` — 插件清单（apiVersion 2）
- `main.js` — 入口（单文件 ESM，命令 + 面板）
- `styles.css` — 面板样式（≤1MB，自动注入）
