# 问题反馈系统

基于 Cloudflare Pages Functions、D1 和 KV 的校园问题反馈系统。浏览器使用原生 JavaScript 和 Tailwind CSS，静态发布目录为 `dist/`。

## 核心能力

- 公开用户提交问题并生成追踪编号
- 公开追踪页查看状态、时间线与公开回复
- 公开知识库按心理困扰类别动态展示自助建议
- 公开心理咨询热区展示，支持校园矢量地图悬停查看公开聚合数据
- 首页与后台运营台提供侧边分区导航，移动端使用菜单抽屉访问页面入口
- 后台运营台支持筛选、状态流转、备注、回复、知识库管理、导出与统计
- 后台支持 SLA 规则管理、自动分配规则管理、批量更新与分配统计
- 后台支持管理员账号登录、登出、用户创建/编辑/禁用与角色权限
- 健康检查 API 与可视化健康面板
- 限流、输入验证、日志脱敏、安全响应头与运维文档

## 架构图

```mermaid
flowchart LR
    User["公开用户"] --> Static["Pages 静态页面\nindex / tracking / health"]
    Admin["管理员"] --> LoginUI["login.html + login-app.js"]
    LoginUI --> AdminUI["admin.html + admin-app.js"]
    Static --> SideNav["side-nav.js\nshared sidebar behavior"]
    AdminUI --> SideNav
    Static --> API["Pages Functions /v1/api/*"]
    Static --> MapAsset["/storage/campus-care-map.json\npreprocessed campus vector data"]
    AdminUI --> API
    API --> D1["Cloudflare D1\nissues / updates / notes / knowledge_items / admin_actions / sla_rules / assign_rules / rate limits / observations"]
    API --> KV["Cloudflare KV\nJWT blacklist + rate limit fallback"]
    API --> Health["/v1/api/health\nservices + metrics + alerts"]
```

## 主要页面与接口

### 页面

- `/`：公开提交页、公开问题列表与校园心理压力热区
- `/tracking.html`：追踪页
- `/login.html`：管理员账号登录、忘记密码、共享密钥备用入口
- `/admin.html`：后台运营台
- `/health.html`：健康检查面板
- `/docs/api.html`：开发者文档与嵌入式 Swagger UI
- `/docs/swagger/index.html`：独立 Swagger UI

### 前端导航

- `/` 与 `/admin.html` 使用统一页面壳：`aside.side-nav` 作为侧边菜单，原有 `header`、`main`、`footer` 保留在内容区。
- 桌面端侧边菜单固定在左侧并随页面滚动保持可见；移动端通过左下角圆形菜单按钮打开左侧抽屉，避免遮挡页首标题。
- `side-nav.js` 负责移动端打开/关闭、遮罩关闭、`Escape` 关闭、链接点击后关闭，以及用视口中线计算当前分区；桌面端滚动到两个分区交界附近时，主菜单项保持深蓝高亮，相邻菜单项进入浅色过渡高亮。
- 后台页登录前隐藏后台分区导航，登录后再显示运营面板、知识库管理和问题列表入口；现有右侧问题详情抽屉保持独立层级。
- `/tracking.html` 与 `/health.html` 仍保持原布局，仅作为侧边菜单里的辅助入口。

### API

当前规范版本为 v1，canonical 前缀为 `/v1/api`。旧 `/api/*` 请求通过 `308` 跳转兼容，OPTIONS 保留原路径。

详细契约见 [docs/API.md](./docs/API.md) 与 [docs/openapi.yaml](./docs/openapi.yaml)。

## 环境变量

| 变量 | 必填 | 用途 |
| --- | --- | --- |
| `ADMIN_SECRET_KEY` | 是 | 共享密钥备用 Bearer 鉴权 |
| `ADMIN_JWT_SECRET` | 是 | 后台 JWT HMAC-SHA256 签名密钥 |
| `ENVIRONMENT` | 是 | 环境标识：`local` / `preview` / `production` |
| `RESEND_API_KEY` | 通知功能需要 | 邮件通知投递密钥；未配置时邮件发送会失败并记录错误 |
| `ADMIN_RESET_EMAIL` | 密码重置建议配置 | 管理员密码重置邮件收件人；未配置时退回支持邮箱 |
| `PUBLIC_BASE_URL` | 否 | 邮件中的追踪链接基准地址；未配置时按请求来源或默认生产域名推断 |

本地示例见 `.dev.vars.example`。

## 本地开发

使用 Node.js 22.13+（CI 使用 22.x）或 24.x。运行 `npm ci` 后按 [部署文档](./docs/DEPLOYMENT.md) 配置本地变量。空库使用 `npm run d1:migrate:local`，然后运行 `npm run dev`。已有库先核对迁移历史，首个迁移会重建业务表。

## 构建与验证

- `npm run build` 同步页面、样式、脚本、地图和 API 文档到 `dist/`。Pages Functions 仍位于根目录的 `functions/`。
- `npm run lint` 检查源码。
- `npm run benchmark:reads` 在内存 SQLite 上比较启用 0012 索引前后的实际列表和热区 SQL。使用 10 万条合成数据，校验结果相同后报告 21 次热运行的中位耗时。该基准不包含网络、限流或浏览器渲染。
- `npm test`：执行全部 Vitest 用例
- `npm run test:coverage`：输出 `output/coverage/` 覆盖率报告
- `npm run build:js`：生成 `assets/` 下的压缩页面入口与哈希共享 ESM chunk
- `npm run build:swagger`：复制本地 Swagger UI 静态资源
- `npm run validate:openapi`：校验 OpenAPI 3.0.3 规范
- `test/sideNavPage.test.js`：覆盖首页与后台侧边菜单结构、移动端按钮、层级关系、桌面滚动过渡高亮和首页表单分组间距。
- `npm run build:map -- <geojson>`：从校园 GeoJSON 导出生成 `storage/campus-care-map.json`，仅地图源数据变化时需要重新运行

## 文档结构

- `docs/API.md`：当前 API 与公开静态资产契约。
- `docs/openapi.yaml`：完整 OpenAPI 3.0.3 规范与示例。
- `docs/api.html`、`docs/swagger/`：开发者入口与 Swagger UI。
- `docs/DEPLOYMENT.md`：Cloudflare 资源、迁移、部署与发布检查。
- `docs/SECURITY.md`：公开/后台数据边界与运行安全约束。
- `AGENTS.md`：仓库内编码代理使用的命令、约定和代码边界。

## 部署

部署说明、数据库迁移、Pages 绑定配置与 CI 说明见 [docs/DEPLOYMENT.md](./docs/DEPLOYMENT.md)。

## 安全说明

输入验证、CORS、HTTPS/HSTS、安全响应头、JWT/备用共享密钥、日志脱敏与“无 Cookie”策略见 [docs/SECURITY.md](./docs/SECURITY.md)。
