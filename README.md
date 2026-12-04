# FlowX 网站

[English](README.en.md) · [FlowX 项目](https://github.com/AIpRoBuilder/FlowX) · [中文文档](https://github.com/AIpRoBuilder/FlowX/blob/main/README.zh-CN.md)

这是 FlowX 的静态介绍网站。FlowX 帮助 AI Agent 构建、调用、交互并演进 **Agent 可调用能力（Agent Capability）**——带有明确步骤、自动检查、版本化产物与本地交互式运行时的可执行工作流，通过 MCP（23 个工具）、Python SDK 与 A2A 适配器对外暴露。本仓库只包含网站，不包含 FlowX 引擎或 MCP 服务。

## 本地预览

使用任意静态文件服务器提供本目录，或直接在浏览器中打开 `index.html`。首页默认显示英文，可在导航中切换至中文；页面无需构建或安装前端依赖。

## 部署

网站可以部署到 GitHub Pages 等静态托管服务。仓库也提供 Nginx 容器配置，可通过 Docker Compose 启动：

```sh
docker compose up --build -d
```

默认监听本机 8080 端口。网站包含中英文首页，以及一一对应的 `why`（设计理念）、`tools`（MCP 工具面）、`showcase`（工作流提示词与示例工作流）和 `manual`（手册）页面；另有 `index.en.html`（旧英文地址的兼容跳转）、`styles.css`、`assets/`、`robots.txt` 和 `sitemap.xml`。

## 搜索与分享

网站的规范地址为 <https://www.flow-x.work/>。每组中英文页面均包含规范地址、语言替代链接、社交分享元数据和结构化数据。首页的示例区链接到 `assets/picture-workflow-demo.html` 交互演示；案例页只列出可复制的工作流提示词与 examples 文件夹中的示例文件；站点地图列出五组中英文页面和该英文示例页；旧英文地址会跳转至首页。

搜索引擎只读取域名根目录下的 `robots.txt`。使用自定义域名部署在根目录时，仓库中的文件会声明站点地图地址。请在搜索引擎站长工具中提交 <https://www.flow-x.work/sitemap.xml>。

如果部署到其他规范域名或路径，请同步更新 HTML 元数据和结构化数据、`sitemap.xml`、`robots.txt` 以及 SEO 测试中的绝对地址，并确保分享图片可公开访问。可编辑源文件为 `assets/social-card.svg`；修改后需重新生成 `assets/social-card.png`（例如使用 `rsvg-convert`）。

可使用 Node.js 18 或更高版本运行 SEO 检查：`node --test tests/seo.test.cjs`。网站部署本身无需安装依赖。

## 了解 FlowX

有关安装、模型配置、MCP 接入、Python SDK、A2A 和许可证的最新信息，请参阅 [FlowX 项目文档](https://github.com/AIpRoBuilder/FlowX/blob/main/README.zh-CN.md)。

联系：<peterxcx@gmail.com>