# Custom Proxy Switcher

一个轻量级、无外部依赖的 Firefox 代理分流扩展（Manifest V2），用于在不同代理模式之间快速切换，并支持基于域名和通配符的白名单分流。

## 编写目的与设计思路

在日常使用 Firefox 时，往往希望只让特定网站走代理，或者在直连、全局代理和按需分流之间一键切换，而无需依赖复杂的大型代理管理插件或修改系统级全局代理。

本仓库通过 Firefox 原生 WebExtension `proxy` API（`browser.proxy.onRequest`）在浏览器请求层面直接做实时分流决策：

- **轻量可控**：纯原生 HTML/CSS/JavaScript 实现，无构建工具、无第三方依赖，代码逻辑清晰可读。
- **配置实时生效**：弹窗页面修改配置并写入 `browser.storage.local` 后，后台脚本通过 `browser.storage.onChanged` 立即同步内存状态，无需重启浏览器。
- **防 DNS 泄露**：返回代理配置时默认开启 `proxyDNS: true`，使域名解析交由代理服务器处理。

## 功能特性

- **三种代理模式**
  - **直连模式 (`direct`)**：所有请求均不经过代理，直接连接。
  - **全局代理 (`global`)**：所有 `<all_urls>` 请求均通过已配置的代理服务器转发。
  - **白名单分流 (`whitelist`)**：仅匹配白名单规则的请求走代理，其余请求默认直连。
- **多种代理协议**：支持 `SOCKS5`（`socks`）、`HTTP` 和 `HTTPS` 代理配置（主机/IP 与端口）。
- **灵活的白名单规则**（每行一条，支持 `#` 开头作为注释行，大小写不敏感）：
  - **普通域名模式**：例如 `github.com`，匹配 `github.com` 及其所有子域名（如 `gist.github.com`）。
  - **通配符模式**：支持 `*`（匹配任意字符）和 `?`（匹配单个字符），例如 `*google*`、`*gstatic*`，会同时尝试匹配域名（`hostname`）与完整请求 URL。

## 文件结构

```text
.
├── manifest.json   # 扩展清单（Manifest V2），声明权限、后台脚本与弹窗入口
├── background.js   # 后台脚本：维护内存配置，监听 storage 变更与 browser.proxy.onRequest 分流请求
├── popup.html      # 工具栏弹窗界面与样式
├── popup.js        # 弹窗逻辑：读取并保存模式、代理服务器与白名单配置到 browser.storage.local
└── LICENSE         # Apache License 2.0 开源协议
```

## 权限说明

在 `manifest.json` 中声明了以下权限：

- `proxy`：使用 `browser.proxy.onRequest` 对网络请求进行代理路由控制。
- `storage`：使用 `browser.storage.local` 持久化保存用户的代理与白名单配置。
- `<all_urls>`：配合 `browser.proxy.onRequest` 监听所有协议和域名的网络请求以执行分流判断。
- `data_collection_permissions.required: ["none"]`：本扩展不收集任何用户数据，所有配置仅保存在本地。

## 本地调试与使用

### 1. 临时载入（适合开发与本地调试）

1. 打开 Firefox 地址栏，访问 `about:debugging#/runtime/this-firefox`。
2. 点击 **“临时载入附加组件...”**（Load Temporary Add-on...）。
3. 选择本仓库根目录下的 `manifest.json`（或已打包的 `.zip` / `.xpi` 文件）。
4. 载入后，点击浏览器右上角工具栏中的 **代理设置** 图标即可使用。

> 注：临时载入的扩展会在关闭 Firefox 后自动移除，适合开发测试阶段。

## Firefox 插件打包与安装

Firefox 扩展包（`.xpi`）本质上是一个 **ZIP 压缩包**，核心要求是 **`manifest.json` 必须位于压缩包的根目录**（不能多套一层外层目录），且不包含 `.git` 等无关文件。

### 方式一：使用 `zip` 命令打包

在项目根目录执行：

```bash
zip -r custom-proxy-switcher.xpi manifest.json background.js popup.html popup.js LICENSE
```

### 方式二：使用 Mozilla 官方工具 `web-ext`（推荐）

如果本机安装了 Node.js，可以使用 `web-ext` 进行规范检查、启动测试与打包：

```bash
# 校验 manifest 与代码规范
npx web-ext lint

# 启动一个带该扩展的独立测试 Firefox 实例
npx web-ext run

# 打包输出到 web-ext-artifacts/ 目录（生成 .zip，可重命名为 .xpi）
npx web-ext build
```

### 关于签名与长期安装

- **Firefox 正式版（Release / Beta）**：出于安全策略，正式版 Firefox 要求所有永久安装的扩展必须经过 Mozilla（AMO）数字签名，未签名的 `.xpi` 无法直接拖入安装。可通过 [Mozilla Add-ons (AMO)](https://addons.mozilla.org/) 提交审核（Listed）或作为私有扩展签名（Unlisted，可配合 `web-ext sign` 自动完成）。
- **Firefox Developer Edition / Nightly / ESR**：可在 `about:config` 中将 `xpinstall.signatures.required` 设为 `false`，之后即可直接在 `about:addons` 中“从文件安装附加组件”来安装未签名的 `.xpi` 文件。

## 开源协议

本项目基于 [Apache License 2.0](LICENSE) 开源。
