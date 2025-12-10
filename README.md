# SLINK - 现代短链接管理平台

SLINK 是一个基于现代 Web 技术栈构建的高性能短链接管理 SaaS 平台。它摒弃了传统后台管理系统的沉闷设计，采用“现代极简风 (Modern Minimal)”的设计语言，致力于提供极致的用户体验和美观的数据可视化功能。

## ✨ 核心特性

*   **极简美学**: 采用黑白灰为主的色彩体系，结合玻璃拟态与细腻的微交互，打造消费级产品的视觉体验。
*   **高性能**: 基于 React 19 + Vite 构建，秒级加载，丝滑流畅。
*   **数据可视化**: 深度定制的 Recharts 图表，提供平滑曲线、渐变填充和交互式 Tooltip，让数据一目了然。
*   **智能分析**: 提供地理分布、设备来源、时间趋势等多维度流量分析。
*   **个性化定制**: 支持自定义短码、有效期设置、标签管理以及社交分享卡片（OG Card）预览配置。

## 🛠️ 技术栈

本项目采用目前前端领域最前沿且稳定的技术组合：

*   **核心框架**: [React 19](https://react.dev/) + [Vite](https://vitejs.dev/) + [TypeScript](https://www.typescriptlang.org/)
*   **UI 组件库**: [Tailwind CSS](https://tailwindcss.com/) + [Shadcn/ui](https://ui.shadcn.com/) (Radix Primitives)
*   **图标库**: [Lucide React](https://lucide.dev/) (统一配置 `stroke-width={1.5}`)
*   **状态管理**:
    *   服务端状态: [TanStack Query v5](https://tanstack.com/query/latest)
    *   客户端状态: [Zustand](https://github.com/pmndrs/zustand)
*   **路由**: [React Router](https://reactrouter.com/)
*   **表单处理**: [React Hook Form](https://react-hook-form.com/) + [Zod](https://zod.dev/)
*   **图表**: [Recharts](https://recharts.org/)
*   **HTTP 请求**: [Axios](https://axios-http.com/)
*   **动画**: [Framer Motion](https://www.framer.com/motion/)

## 📂 目录结构

```
E:\WebProject\slink-web\
├── public/              # 静态资源
├── src/
│   ├── assets/          # 项目资源 (图片, SVG)
│   ├── components/      # UI 组件
│   │   ├── ui/          # Shadcn 基础组件
│   │   └── ...          # 业务组件
│   ├── lib/             # 工具函数 (utils.ts, axios 封装)
│   ├── hooks/           # 自定义 React Hooks (待创建)
│   ├── pages/           # 页面组件 (待创建)
│   ├── types/           # TypeScript 类型定义 (待创建)
│   ├── store/           # Zustand 状态存储 (待创建)
│   ├── App.tsx          # 根组件
│   └── main.tsx         # 入口文件
├── docs/                # 项目文档
│   ├── AI_PROMPT.md     # AI 开发指令与 UI 规范
│   ├── API_REFERENCE.md # 后端 API 接口文档
│   └── GEMINI.md        # AI 助手上下文记忆
└── ...配置文件
```

## 🚀 快速开始

### 环境要求
*   Node.js >= 18
*   npm 或 pnpm, yarn

### 安装依赖

```bash
npm install
```

### 启动开发服务器

```bash
npm run dev
```

启动后访问: `http://localhost:5173`

### 构建生产版本

```bash
npm run build
```

## 📖 文档说明

*   **API 接口**: 详见 `docs/API_REFERENCE.md`，包含了完整的后端接口定义。
*   **设计规范**: 详见 `docs/AI_PROMPT.md`，定义了项目的 UI/UX 规范和页面结构。
*   **AI 助手**: 本项目包含 `docs/GEMINI.md`，用于维护 AI 助手的上下文记忆。

## 🤝 贡献

本项目为私有开发项目。

