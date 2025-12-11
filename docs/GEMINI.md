# GEMINI 上下文与记忆

本文档作为 Gemini CLI Agent 在 **SLINK** 项目中的持久化上下文和记忆文件。它总结了核心目标、架构决策、设计指南和 API 结构，以确保开发会话的一致性。

## 1. 项目身份
*   **名称:** SLINK
*   **类型:** SaaS 短链接管理平台
*   **目标:** 构建一个高性能、美观的“现代极简”(Vercel/Dub.co 风格) 短链接管理器。
*   **角色:** 高级前端架构师 & UI/UX 专家。

## 2. 技术栈与基础设施
*   **核心:** React 19, Vite, TypeScript.
*   **样式:** Tailwind CSS, Shadcn/ui (Radix Primitives).
*   **图标:** Lucide React (强制: `stroke-width={1.5}`).
*   **状态管理:**
    *   服务端状态: TanStack Query (v5).
    *   客户端状态: Zustand (auth, ui).
*   **路由:** React Router v6.
*   **表单:** React Hook Form + Zod.
*   **图表:** Recharts (高度定制，无默认网格/样式).
*   **HTTP:** Axios (已配置拦截器与 Token 刷新).
*   **其他:** html2canvas (用于生成分享海报).
*   **环境:** 
    *   开发服务器代理: `/api/v1` -> `http://localhost:8080` (解决跨域).
    *   Strict Mode: 已关闭 (避免重复请求).

## 3. 设计语言 (现代极简)
*   **主题:** 黑/白/灰 (Zinc/Slate) 主色调。
    *   *亮色模式:* 白底，近黑文字。
    *   *暗色模式:* 深灰底 (非纯黑)，灰白文字。
*   **边框:** 细微边框 (`border-zinc-200`/`800`) 代替厚重背景色。
*   **视觉:**
    *   毛玻璃效果 (`backdrop-blur`) 用于头部/浮动元素。
    *   微交互 (点击缩放 `scale-95`，平滑悬停状态)。
*   **组件:**
    *   **按钮:** 实心黑主按钮，幽灵/轮廓次按钮。
    *   **加载:** 骨架屏 (Skeleton) 为主。
    *   **输入框:** 大点击区域，微妙聚焦状态。

## 4. 架构与目录结构
*   **`src/components/ui`**: Shadcn 基础组件。
*   **`src/lib`**: 工具库 (`http.ts` 封装 Axios, `utils.ts`).
*   **`src/types`**: TypeScript 定义 (核心文件 `api.ts`).
*   **`src/pages`**: 页面级组件 (Dashboard, Links, Details, Auth, etc.).
*   **`src/store`**: Zustand 状态 (auth.ts, ui.ts).

## 5. API 概览 (后端: Go)
*   **Base URL:** `/api/v1` (通过 Vite Proxy 转发到 localhost:8080).
*   **Auth:** Bearer Token (JWT).
    *   `POST /login` -> 返回 `accessToken` + `refreshToken`.
    *   `POST /users/token/refresh` -> 刷新 Token.
    *   `POST /users/logout` -> 退出登录.

## 6. 功能进度与状态

### ✅ 已完成功能
*   **认证:** 登录、注册、退出登录 (含后端调用)、Token 自动刷新。
*   **布局:** 响应式 Dashboard 布局 (Sidebar + Header + Scrollable Main)、Auth 布局。
*   **概览页 (Dashboard):** 统计卡片 (待接入聚合接口)、最近链接 (Grid 布局, limit=4)。
*   **链接管理 (Links):** 分页列表 (Grid 8条/页)、搜索、标签筛选、高级排序 (最新/最早/最高/最低)、状态 Badge、二维码下载。
*   **链接详情 (Details):** 
    *   基础信息：创建/过期时间、点击数、标签。
    *   **分享海报**: 自动生成包含 Favicon、标题、描述、二维码的高清海报下载 (基于 html2canvas)。
    *   **统计图表**: 流量趋势 (AreaChart)、地理分布 (List)、设备分布 (PieChart)。
    *   **访问日志**: 完整字段表格展示 (IP/UA/Device/OS/Browser/Geo/Channel/Time)，支持分页。
    *   **编辑弹窗**: 修改短链信息、有效期、标签 (UI预留)。
*   **用户设置:** 个人资料修改 (昵称)、密码修改 (成功后自动登出)。

### ⏳ 待开发/待完善功能
1.  **忘记密码流程**:
    *   页面开发：发送验证码 -> 验证 -> 重置密码 (三步走)。
2.  **短链接高级操作**:
    *   **标签管理**: 在创建/编辑时支持添加/移除标签 (接口需后端支持 `POST /shortlinks` 带 `tags`)。
3.  **分享配置 (Share/OG)**:
    *   前端配置界面已就绪 (`CreateEditLinkDialog` Tabs)，待用户使用。
4.  **AI 分析功能 (新需求)**:
    *   设置页：配置 API Key 和 模型。
    *   详情页：调用后端 AI 接口分析统计数据，给出建议。

## 7. 开发规范与约束
*   **Git 提交信息**: **必须使用中文**。格式: `type(scope): description`.
    *   Example: `feat(auth): 完善退出登录功能`
*   **代码风格**: 严格遵循现有的 TypeScript + Tailwind 规范。
*   **文档操作**: 仅提供内容更新，由用户手动校对后提交 Git。
*   **API 交互**:
    *   优先使用 `src/types/api.ts` 定义的类型。
    *   遇到不确定的接口，先反馈，**不要 Mock** (除非用于 UI 占位并明确标注)。

## 8. 后端接口需求清单 (需用户开发)
*   **统计模块**:
    *   `GET /stats/user/overview`: 用户级聚合统计。
        *   响应: `{"totalLinks": int, "totalClicks": int, "clicksToday": int}`
*   **AI 模块**:
    *   `POST /ai/analyze`: 接收统计数据或短链接 ID，返回分析建议。
*   **其他**:
    *   `POST /shortlinks` 需要支持 `tags` 字段。

---
**最后更新日期:** 2025年12月11日
