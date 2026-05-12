# passless

无服务器实现的密码管理器，运行在 Cloudflare Workers 上，功能类似 Bitwarden。

## 特点

- **零服务器** — 完全运行在 Cloudflare Workers 上，无需自建后端
- **端到端加密** — 密码使用 SJCL 加密，加密密钥不离开 Workers 环境
- **TOTP 支持** — 内置两步验证码生成 (RFC 6238)
- **reCAPTCHA 保护** — 登录时通过 reCAPTCHA v3 防止暴力破解
- **加密会话** — Cookie 会话有效期 1 小时

## 快速开始

### 前置条件

- Cloudflare 账户
- Cloudflare Workers 订阅（用于 KV 存储）

### 部署

1. 构建 Worker 脚本：

```sh
npm run build:js
```

输出文件为 `dist/index.worker.js`。

2. 在 [Cloudflare Workers 仪表板](https://dash.cloudflare.com) 中：
   - 创建一个新的 Worker
   - 将 `dist/index.worker.js` 的内容粘贴到编辑器中
   - 绑定一个 KV 命名空间，变量名设为 `KV`
   - 设置以下环境变量（Secret）：

| 变量 | 说明 |
|------|------|
| `USERNAME` | 管理员登录用户名 |
| `PASSWORD` | 管理员登录密码 |
| `RECAPTCHA` | reCAPTCHA v3 密钥（服务器端） |
| `RECAPTCHAPUB` | reCAPTCHA v3 公钥（客户端） |
| `KEY` | SJCL 加密密钥（任意字符串，用于加密存储的密码） |

3. 保存并部署。

### 使用

- 访问 Worker 域名，自动跳转到仪表板
- 首次访问会使用 `config.default.json` 初始化 KV 存储
- 登录后可以添加、查看、删除密码条目

## 开发

### 构建

```sh
npm run build:js
```

Webpack 会将 `index.js` 及其依赖打包为 `dist/index.worker.js`。

### 项目结构

```
index.js              — Worker 入口，路由处理
src/js/
  cry.js              — SJCL 加密/解密
  checklogin.js       — Cookie 会话验证
  ran.js              — 随机字符串/数字生成
  recaptcha.js        — reCAPTCHA v3 服务端验证
  totp.js             — TOTP 两步验证码生成
src/html/             — HTML 模板（通过 html-loader 内联）
  login.html, dash.html, dash/add.html, dash/card.html
config.default.json   — KV 初始数据（首次运行时写入）
```

### 技术栈

- [Cloudflare Workers](https://workers.cloudflare.com/) — 运行时
- [Workers KV](https://developers.cloudflare.com/kv/) — 存储
- [SJCL](https://bitwiseshiftleft.github.io/sjcl/) — 前端加密
- [jsSHA](https://github.com/Caligatio/jsSHA) — TOTP (HMAC-SHA1)
- [reCAPTCHA v3](https://developers.google.com/recaptcha/intro) — 人机验证
- [Webpack](https://webpack.js.org/) — 打包
- [html-loader](https://webpack.js.org/loaders/html-loader/) — HTML 模板内联

## 许可证

ISC © ChenYFan
