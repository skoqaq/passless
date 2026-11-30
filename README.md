# passless

给密码找个安身处。跑在 Cloudflare Workers 上，不用自己维护服务器，一个 Worker 加一个 KV 命名空间就能跑起来，免费套餐对个人来说绰绰有余。

设计上偏自用：整个库只有一个管理员账号，没有用户系统，也没有分享功能。登录进来看到自己的密码卡片，点一下复制密码或 TOTP 验证码，需要就加一条，完事。

## 它是怎么工作的

- 所有数据（账户列表、加密后的密码、TOTP 密钥）存在 KV 的同一个条目里
- 加密用的是平台原生的 WebCrypto：AES-256-GCM 认证加密，随机 IV，密文格式带 `v2:` 前缀。密钥由环境变量 `KEY` 经 SHA-256 归一化得到，只存在于你的 Worker 环境里，不在代码仓库中
- 旧版本 SJCL 加密的数据会在部署后首次访问时自动重新加密成新格式，无需手动迁移；确认迁移完成后可以 `npm uninstall sjcl`
- 登录先过 reCAPTCHA v3 人机验证（评分低于 0.3 的请求直接拒绝），会话是一个加密 Cookie，一小时后过期
- 把话说清楚：解密发生在服务端，取密码时 Worker 解密后发给浏览器复制到剪贴板。所以这不是 Bitwarden 意义上的端到端加密，`KEY` 请设得足够随机，别和别处的密码复用

## 部署

```sh
npm install
npm run build:js
```

构建产物是 `dist/index.worker.js`。到 [Cloudflare 控制台](https://dash.cloudflare.com)建一个 Worker，把产物内容粘进去（或者用 wrangler 上传），然后：

1. 绑定一个 KV 命名空间，变量名必须叫 `KV`
2. 在 Settings → Variables 里设置这几个 Secret：

| 变量 | 说明 |
|------|------|
| `USERNAME` | 管理员用户名 |
| `PASSWORD` | 管理员密码 |
| `RECAPTCHA` | reCAPTCHA v3 服务端密钥 |
| `RECAPTCHAPUB` | reCAPTCHA v3 站点密钥（前端用） |
| `KEY` | 加密密钥，务必用高熵随机串，比如 `openssl rand -base64 32` 的输出 |

3. 保存部署，访问 Worker 域名即可登录

reCAPTCHA 密钥在 Google reCAPTCHA 控制台申请，选 v3 类型。前端走的是 recaptcha.net 镜像域名，国内网络也能加载。

## 开发

```sh
npm run build:js
```

webpack 把 `index.js` 和所有依赖（包括 HTML 模板）打成单文件 `dist/index.worker.js`。没有 dev server，也没有测试，改完构建、贴上去就能验证。

```
index.js              Worker 入口和所有路由
src/js/
  cry.js              加密/解密（WebCrypto AES-GCM，旧数据走 SJCL 兼容读取）
  checklogin.js       会话 Cookie 校验
  ran.js              随机字符串
  recaptcha.js        reCAPTCHA v3 服务端验证
  totp.js             TOTP 验证码生成（RFC 6238）
src/html/             页面模板，经 html-loader 内联进 bundle
config.default.json   首次启动时写入 KV 的种子数据
```

## 技术栈

- [Cloudflare Workers](https://workers.cloudflare.com/) — 运行时，加密用的 WebCrypto 是平台原生能力，不依赖第三方密码学库
- [Workers KV](https://developers.cloudflare.com/kv/) — 存储
- [SJCL](https://bitwiseshiftleft.github.io/sjcl/) — 仅用于解密旧版本加密的历史数据，迁移完成后可移除
- [jsSHA](https://github.com/Caligatio/jsSHA) — TOTP 的 HMAC-SHA1 计算
- [reCAPTCHA v3](https://developers.google.com/recaptcha/intro) — 登录人机验证
- [Webpack](https://webpack.js.org/) + [html-loader](https://webpack.js.org/loaders/html-loader/) — 打包与 HTML 模板内联

## 许可证

[ISC](./LICENSE) © ChenYFan
