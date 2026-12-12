# 部署文档

## 1. 前置要求

- Node.js 22.13+（22.x）或 24.x，测试与基准使用 `node:sqlite`
- npm 10+
- Cloudflare 账号
- 已安装并登录 Wrangler

```bash
npm ci
npx wrangler login
```

## 2. Cloudflare 资源

### D1

```bash
npx wrangler d1 create issue-board-db
npx wrangler d1 create issue-board-db-preview
```

将返回的 `database_id` 填入 `wrangler.toml` 对应环境。

### KV

```bash
npx wrangler kv namespace create RATE_LIMIT_KV
```

JWT 登出黑名单使用 KV。限流优先使用 D1，KV 作为回退。健康检查从 D1 的 `request_observations` 汇总趋势和近期错误，并单独探测 KV 连通性。

## 3. 环境变量

### 本地 `.dev.vars`

```bash
ADMIN_SECRET_KEY="replace-with-real-secret"
ADMIN_JWT_SECRET="replace-with-real-jwt-secret"
ADMIN_RESET_EMAIL="admin@example.edu"
RESEND_API_KEY="re_xxxxxxxxx"
ENVIRONMENT="local"
PUBLIC_BASE_URL="http://localhost:8788"
```

### Pages Dashboard

生产与预发环境至少配置：

- `ADMIN_SECRET_KEY`
- `ADMIN_JWT_SECRET`
- `ENVIRONMENT`
- `RESEND_API_KEY`

可选配置：

- `PUBLIC_BASE_URL`
- `ADMIN_RESET_EMAIL`

说明：

- `ADMIN_SECRET_KEY` 仍用于共享密钥备用登录。
- `ADMIN_JWT_SECRET` 用于 HMAC-SHA256 JWT 签名，生产环境应与共享密钥不同且至少 32 字符。
- `ADMIN_RESET_EMAIL` 是管理员密码重置邮件收件人；当前 `admin_users` 表不保存邮箱，未配置时会发送到 `support@calvin-xia.cn`。

## 4. 本地开发与迁移

以下迁移命令适用于空库或拥有完整迁移记录的库。`0001` 会删除并重建业务表，已有数据时先备份并核对迁移历史。通过 `schema.sql` 初始化的库不能再从 `0001` 开始回放。

```bash
npm run d1:migrate:local
npm run dev
```

`npm run dev` 和 `npm run pages:dev` 启动前会构建 `dist/`。开发期间修改 HTML 或脚本后重新运行 `npm run build`，样式可单独运行 `npm run dev:css` 监听。

默认访问：

- `http://localhost:8788/`
- `http://localhost:8788/login.html`
- `http://localhost:8788/admin.html`
- `http://localhost:8788/tracking.html`
- `http://localhost:8788/health.html`
- `http://localhost:8788/docs/api.html`
- `http://localhost:8788/docs/swagger/index.html`

本地检查首页与后台页时，同时确认桌面端左侧菜单常驻、移动端左下角圆形菜单按钮可打开左侧抽屉，且后台问题详情抽屉仍从右侧覆盖。

## 5. 测试与覆盖率

```bash
npm run lint
npm test
npm run test:coverage
npm run benchmark:reads
npm run validate:openapi
```

覆盖率输出目录：`output/coverage/`

## 6. 生产部署

```bash
npm run d1:migrate
npm run deploy
```

如果校园 GeoJSON 源数据有变化，先运行 `npm run build:map -- <geojson>` 并提交生成的 `storage/campus-care-map.json`。如果没有新的地图源数据，可以沿用仓库中已提交的静态资产。

当前迁移说明：

- `0006_add_counseling_insights_fields.sql` 新增心理咨询扩展字段，并为新初始化环境创建复合索引。
- `0007_bound_public_insights_indexes.sql` 为公开心理热区接口补充带公开与时间范围约束的聚合索引。
- `0008_replace_counseling_single_column_indexes.sql` 是已运行旧版 `0006` 环境的前向修复迁移，会替换早期单列索引为 `(category, distress_type)` 与 `(category, scene_tag)` 复合索引。
- `0009_add_knowledge_items.sql` 新增动态公开知识库表、索引与三条初始心理支持建议。
- `0010_add_admin_auth.sql` 新增 `admin_users` 与 `admin_password_reset_tokens`，并插入初始管理员。开放访问前应通过受控流程更新初始密码。
- `0011_phase2_efficiency_sla_assignment.sql` 新增 `sla_rules` 表（含四个优先级初始规则）、`assign_rules` 表，以及 `issues` 表的 `assigned_at`、`sla_response_deadline`、`sla_resolution_deadline` 三列与对应索引。
- `0012_issue_read_indexes.sql` 增加公开列表、热区日期和公开回复索引。索引会增加存储和写入维护成本。在目标环境核对迁移记录及读写延迟。
- 先发布兼容两种 `updatedAt` 格式的 API，再更新后台页面，或使用同一次 Pages 部署。回滚时一起回滚页面和函数。

预发数据库迁移：

```bash
npm run d1:migrate:preview
```

## 7. CI

仓库已提供 `.github/workflows/ci.yml`，包含：

1. `npm ci`
2. `npm run build`
3. `npm run lint`
4. `npm test`
5. `npm run test:coverage`
6. 上传 `output/coverage/` 作为 artifact

## 8. 发布检查建议

- 确认本次发布前已经重新生成 `styles.css`。使用 `npm run build`，或直接运行带有自动预编译的 `npm run deploy` / `npm run pages:deploy`。
- 确认 `npm run build` 已重新生成 `assets/` 下的压缩 ESM 入口与 `assets/chunks/` 哈希共享模块；页面不应直接引用未压缩的根目录应用脚本。
- 确认 `npm run build` 已复制 `swagger-ui-dist` 静态资源到 `docs/swagger/`，并通过 OpenAPI 校验。
- 访问 `/docs/api.html`，确认 36 个 API 操作可见、Try it out 可用，后台登录后认证状态正确。
- 确认 `/v1/api/health` 正常返回，旧 `/api/health` 返回指向 v1 的 `308`。
- 如果校园 GeoJSON 源数据有变化，确认已经执行 `npm run build:map -- <geojson>` 并提交更新后的 `storage/campus-care-map.json`
- 确认 `ADMIN_SECRET_KEY` 与 `ADMIN_JWT_SECRET` 已在目标环境配置
- 确认 `RESEND_API_KEY` 已在目标环境配置，且 `support@calvin-xia.cn` 可作为 Resend 发件人与回复地址
- 如需密码重置邮件投递到指定收件箱，确认 `ADMIN_RESET_EMAIL` 已配置
- 确认 D1 与 KV 绑定存在
- 执行 `0010_add_admin_auth.sql` 后，确认初始管理员已更换默认密码
- 执行 `0011_phase2_efficiency_sla_assignment.sql` 后，在后台 SLA 规则页确认四条默认规则已创建，并按需调整响应与解决时间
- `jieba-wasm` 为自动分配功能的中文分词依赖，首次调用时自动加载；加载失败会降级为 n-gram 分词，不影响服务可用性
- 访问 `/health.html` 检查 D1 / KV 状态
- 使用移动端视口检查 `/` 与 `/admin.html` 的侧边菜单：左下角圆形菜单按钮可打开抽屉，点击遮罩、按 `Escape` 或点击导航链接后可关闭，后台详情抽屉层级不被左侧菜单遮挡
- 在后台分别执行 CSV 与 JSON 导出，确认审计日志、下载文件和 JSON 嵌套备注/回复正常
- 检查 CI 最新一次通过后再切换流量

## 9. 样式构建说明

- 页面依赖根目录的 `styles.css`，它由 `src/input.css` 编译生成；浏览器应用入口由根目录源码通过 `npm run build:js` 生成到 `assets/`。
- Swagger UI 的 CSS、bundle 与 preset 由 `scripts/build-swagger.mjs` 从 `swagger-ui-dist` 复制生成，不直接提交到 Git。
- `docs/openapi.yaml` 在构建时由 `scripts/validate-openapi.mjs` 和 `@apidevtools/swagger-parser` 校验。
- 如果修改了 `src/input.css`、侧边菜单布局样式，或者新增了页面里使用的 Tailwind 类名，发布前必须重新执行 `npm run build`。
- 如果通过 Cloudflare Pages Dashboard 配置 Git 自动部署，建议将 Build command 设置为 `npm run build`，Build output directory 设置为 `dist`。仅发布 `dist/`，不要上传仓库根目录。
- 构建会重建 `dist/`，将页面引用的 JS 和 CSS 加上内容版本参数，并只复制公开资源。保持 `functions/` 在仓库根目录供 Pages 单独构建

## 10. 校园地图资产

- 原始 GeoJSON 不在运行时加载，也不需要部署到公开路径。
- 预处理脚本会过滤行政边界、异常城市要素和校园范围外要素，并只输出前端需要的几何、场景、名称和少量标签。
- `storage/campus-care-map.json` 是固定路径静态文件；构建时仅去掉 JSON 排版空白。首页首次展开地图时加载，后续展开复用已生成的 SVG。
- 该文件会随 Pages 静态资源部署；不要把原始 `export.geojson` 放入公开路径或作为运行时依赖。
- 如果未来给地图资产配置长缓存，建议先引入带版本或哈希的文件名，避免固定路径缓存导致地图更新滞后。
