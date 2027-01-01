# naive-mobile

基于 Vue 3 和 Naive UI 的移动端组件库。安装与使用方法见[组件包 README](./packages/mobile/README.md)。

## 目录

| 路径 | 内容 |
| --- | --- |
| `packages/mobile` | 组件库，发布到 npm 的 `naive-mobile` |
| `apps/docs` | 文档与交互示例站 |

## 本地开发

环境：Node.js >= 20.19（或 >= 22.12），pnpm 10。

```sh
pnpm install
pnpm dev          # 启动文档站

pnpm lint
pnpm test
pnpm typecheck
pnpm build        # 构建组件库和文档站
```

## 工作流

| 文件 | 触发条件 | 作用 |
| --- | --- | --- |
| `.github/workflows/ci.yml` | 推送到 `develop`，以及 Pull Request | 测试、类型检查、构建 |
| `.github/workflows/pages.yml` | 推送到 `main`，或手动运行 | 部署文档站到 GitHub Pages |
| `.github/workflows/publish.yml` | `v*` 标签，或手动运行 | 发布 npm 包 |

发布前先提高 `packages/mobile/package.json` 的 `version`，标签必须与版本一致（`v<version>`）。手动运行发布工作流时默认 `dry_run=true`，只验证和打包。
