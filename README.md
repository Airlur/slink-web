# SLINK Web - 现代短链接管理平台

SLINK Web 是面向运营与增长团队的短链接管理前端，覆盖运营总览、统计分析、单链洞察与 AI 洞察。设计上强调极简与高密度数据呈现，适配日常运营与决策场景。

## ✨ 核心特性

* **短链管理**：创建/编辑/删除、状态管理、自定义短码、标签筛选与排序。
* **运营总览**：Dashboard 聚焦 KPI、核心趋势与运营动作卡片（即将过期 / 增长最快 / 零点击）。
* **聚合分析**：Analytics 提供趋势、地域（列表/中国/世界地图）、来源分布与来源趋势、设备、Top 链接、标签分析。
* **单链洞察**：详情页覆盖趋势、地域、来源、设备、访问日志、地图视图与账号对比 KPI。
* **AI 洞察**：Dashboard / Analytics / 链接详情提供悬浮入口，支持模块勾选、补充提示、Markdown 输出、3 轮上下文压缩与一键复制。
* **AI 服务商配置**：多服务商并存、启用/停用、排序、测试连接、拉取模型、设置默认模型。
* **统一时间范围**：today / 24h / 7d / month / 30d / 90d / custom 统一驱动所有统计模块。
* **分享与导出**：二维码与分享卡片生成，支持下载分享图（html2canvas）。

## 🛠️ 技术栈

* **核心框架**：React 19 + Vite + TypeScript
* **UI**：Tailwind CSS + Shadcn UI
* **图表**：Recharts + Apache ECharts（地图）
* **状态管理**：TanStack Query v5 + Zustand
* **表单**：React Hook Form + Zod
* **动画**：Framer Motion
* **Markdown 渲染**：react-markdown + remark-gfm
* **其他**：Lucide React、html2canvas、Sonner

## 📂 目录结构

```
slink-web/
├── public/               # 静态资源
├── functions/            # Cloudflare Pages Functions（AI 代理）
├── src/
│   ├── assets/           # 项目资源（图片、SVG）
│   ├── components/       # 业务与基础组件
│   │   ├── ui/           # Shadcn 基础组件
│   │   └── ...
│   ├── lib/              # 工具函数与请求封装
│   ├── pages/            # 页面组件（Dashboard/Analytics/Details/Auth 等）
│   ├── store/            # Zustand 状态
│   ├── types/            # TypeScript 类型
│   ├── App.tsx           # 根组件
│   └── main.tsx          # 入口文件
├── docs/                 # 项目文档
│   ├── AI_PROMPT.md      # AI 开发指令与 UI 规范
│   ├── API_REFERENCE.md  # 后端 API 接口文档
│   ├── GEMINI.md         # AI 助手上下文记忆
│   └── STATS_REFACTOR_PLAN.md # 重构计划文档
└── ...配置文件
```

## 🚀 快速开始

### 环境要求
* Node.js >= 18
* npm / pnpm / yarn

### 安装依赖

```bash
npm install
```

### 启动开发服务器

```bash
npm run dev
```

访问：`http://localhost:5173`

### 构建生产版本

```bash
npm run build
```

## 📖 文档说明

* **API 接口**：详见 `docs/API_REFERENCE.md`，包含完整的后端接口定义。
* **设计规范**：详见 `docs/AI_PROMPT.md`，定义了项目的 UI/UX 规范和页面结构。
* **AI 助手**：详见 `docs/GEMINI.md`，用于维护 AI 助手的上下文记忆。

## 🔗 相关仓库

* 后端 API：`https://github.com/Airlur/slink-api`

## 📄 License

本项目采用 `Apache-2.0` 协议，详见 `LICENSE`。
