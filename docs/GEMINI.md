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
*   **概览页 (Dashboard):** 
    *   统计卡片: 接入用户聚合统计 (`/shortlinks/stats/user/overview`)。
    *   流量趋势: 接入 `GET /shortlinks/stats/user/trend`，支持统一时间范围切换。
    *   快捷入口: 接入最近短链接卡片。
*   **链接管理 (Links):** 分页列表 (Grid 10条/页)、搜索、标签筛选、高级排序、状态 Badge、二维码下载。
*   **链接详情 (Details):** 
    *   基础信息：创建/过期时间、点击数、标签。
    *   **分享海报**: html2canvas 生成。
    *   **统计图表**:
        *   概览 (`/overview`): 总点击、今日点击、Top 区域、Top 来源。
        *   流量趋势 (`/trend`): 支持统一时间范围切换。
        *   地理/设备/来源: 已接入 `/provinces`, `/cities`, `/devices`, `/sources`。
        *   访问日志 (`/logs`): 已接入跨月分页查询。
        *   地图视图 (`/map`): 已支持 `列表 / 中国地图 / 世界地图` 切换。
        *   对比分析 (`/compare`): 已支持单链接相对账号整体的表现对比。
        *   容错：`overview` 失败不会再拖垮整个详情页。
    *   **访问日志**: 完整字段表格展示，支持分页。
    *   **编辑弹窗**: 修改短链信息。
*   **数据统计 (Analytics):**
    *   已从占位页改为真实聚合分析页。
    *   展示用户级趋势、地域分布、来源分布、设备分布和 Top 链接。
    *   已支持 `列表 / 中国地图 / 世界地图` 切换。
    *   已支持来源趋势与标签分析。
    *   来源列表已补 favicon/logo 显示与常见来源别名映射。
*   **用户设置:** 个人资料修改、密码修改。

### ⏳ 待开发/待完善功能
1.  **地图联调与优化**:
    *   地图组件已接入，当前待补真实跨国家流量数据联调与名称对齐验证。
    *   视包体情况决定是否对 `Apache ECharts + geojson` 做按需拆包。
2.  **统计增强项**:
    *   日志筛选与导出。
    *   图表导出图片。
    *   同比/环比说明文案。
3.  **忘记密码流程**: 验证码 -> 重置。

## 7. 开发规范与约束
*   **Git 提交信息**: **必须使用中文**。格式: `type(scope): description`.
    *   Example: `feat(auth): 完善退出登录功能`
*   **代码风格**: 严格遵循现有的 TypeScript + Tailwind 规范。
*   **文档操作**: 仅提供内容更新，由用户手动校对后提交 Git。
*   **API 交互**:
    *   优先使用 `src/types/api.ts` 定义的类型。
    *   遇到不确定的接口，先反馈，**不要 Mock** (除非用于 UI 占位并明确标注)。

## 8. 后端接口需求清单 & 确认
*   **用户聚合统计**:
    *   `GET /shortlinks/stats/user/overview`: `{ totalLinks, totalClicks, clicksToday }` (已确认)。
    *   `GET /shortlinks/stats/user/trend`: 需后端实现 (建议参数: `granularity=day`, 响应: `{ trend: [{time, count}] }`)。
*   **单链统计 (详情页)**:
    *   `GET /shortlinks/{code}/stats/overview`: 概览 (Total, Today)。
    *   `GET /shortlinks/{code}/stats/trend`: 趋势。
    *   `GET /shortlinks/{code}/stats/provinces`: 省份分布。
    *   `GET /shortlinks/{code}/stats/cities`: 城市分布 (可选参数 `?province=xxx`)。
    *   `GET /shortlinks/{code}/stats/devices`: 设备分布 (需确认是否含 OS/Browser)。
    *   `GET /shortlinks/{code}/stats/sources` (推测): 来源分析。

---
**最后更新日期:** 2025年12月11日

## 2026-03 统计更新

本节用于覆盖前文中较早的统计状态说明，以当前实现为准。

- Dashboard 已使用真实的用户聚合接口：
  - `GET /shortlinks/stats/user/overview`
  - `GET /shortlinks/stats/user/trend`
- 链接详情页当前已接入：
  - `GET /shortlinks/{code}/stats/overview`
  - `GET /shortlinks/{code}/stats/trend`
  - `GET /shortlinks/{code}/stats/provinces`
  - `GET /shortlinks/{code}/stats/cities`
  - `GET /shortlinks/{code}/stats/devices`
  - `GET /shortlinks/{code}/stats/sources`
  - `GET /shortlinks/{code}/stats/logs`
  - `GET /shortlinks/{code}/stats/map`
  - `GET /shortlinks/{code}/stats/compare`
- Analytics 已不再是占位页，当前可展示用户级趋势、地域、来源、设备、Top 链接、来源趋势、标签分析与地图。
- 详情页与 Analytics 的来源列表已支持 favicon/logo，并对常见来源提供友好名称映射。
- 当前支持的时间范围预设：
  - `today`
  - `24h`
  - `7d`
  - `month`
  - `30d`
  - `90d`
  - `custom`
- 原始日志与来源统计已支持跨月查询。
- 用户级来源统计和小时趋势已按“短链接归属账号”聚合，不再错误依赖 `access_logs.user_id`，匿名访问会被正确计入。
- 演示版默认通过 `lifecycle.enable_log_cleanup=false` 禁用原始日志自动删表，长期归档仍是未来的生产化议题。

推荐演示路径：
1. 登录
2. Dashboard：切换时间范围，观察趋势变化与运营动作卡片
3. 链接列表：打开一个高点击短链接
4. 链接详情：切换时间范围，查看省市联动、地图、设备/来源分布、访问日志和对比 KPI
5. Analytics：展示聚合趋势、地域列表/地图切换、来源趋势、标签分析与 Top 链接

## 2026-03-14 UI / Auth 补充

- 链接详情页：访问日志分页已移动到卡片头部，环境分布卡片已改成“图表 + 摘要 + 排名”布局。
- Analytics：地域卡片支持省份/城市联动，Top 链接已显示 favicon/logo。
- Auth 刷新链路已加固：
  - 请求和 refresh token 读取优先使用 `localStorage`，避免多标签页下使用过期内存 token
  - 通过 `storage` 事件同步 Zustand 登录态
  - 后端 logout 已改为按 `userID` 删除 refresh token key
- 页面职责分工保持不变：
  - Dashboard = 运营总览与动作提醒
  - Analytics = 跨链接聚合分析
- 地图已接入，地图栈固定为 `Apache ECharts + geojson`。

## 2026-03-14 来源 / 地域补充

- 来源展示层已不再依赖前端写死的平台列表。后端仍基于 `Referer` 动态记录来源 host，前端则优先提取可注册域名作为显示名，仅对常见平台做友好名称映射。
- Analytics 地域卡片已支持城市回退：
  - 先按当前选中省份查询城市明细
  - 若该省当前范围内没有城市数据，则自动回退显示当前范围内的全局热门城市

## 2026-03-15 统计二期更新

- Dashboard 已定位为运营总览页：
  - 保留核心 KPI 卡片
  - 保留一张核心流量趋势图
  - 新增 `dashboard-actions` 支撑的运营动作卡片
- Analytics 已定位为用户级聚合分析页：
  - 保留趋势 / 地域 / 来源 / 设备 / Top 链接模块
  - 新增中国地图 / 世界地图、来源趋势、标签分析
- Link Details 继续聚焦单链接统计：
  - 保留趋势 / 地域 / 来源 / 设备 / 日志
  - 新增地图视图与相对账号整体的对比 KPI
- 地图技术栈已固定：
  - `Recharts` 继续负责普通趋势图、环图、排行图
  - `Apache ECharts + geojson` 仅用于地图
- 后端已补齐：
  - `access_logs` 与地域聚合中的 `country` 字段
  - 用户级与单链接的地图接口
  - 单链接对比接口
  - 历史数据回填命令 `backfill-country`
