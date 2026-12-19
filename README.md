# passless

轻量级个人密码管理器，运行在 Cloudflare Workers 上，只需一个 Worker 和一个 KV 命名空间即可部署，无需自建服务器。

采用单管理员设计，无多用户与分享功能。登录后可查看密码卡片、一键复制密码或 TOTP 验证码，并随时新增记录。

## 工作原理

- 所有数据（账户列表、加密后的密码、TOTP 密钥）存储在 KV 的单个条目中。
- 使用平台原生 WebCrypto（AES-256-GCM 认证加密、随机 IV），密文格式带 `v2:` 前缀。加密密钥由环境变量 `KEY` 经 SHA-256 归一化生成，仅存在于 Worker 环境中，不写入代码仓库。
- 旧版 SJCL 加密数据会在部署后首次访问时自动重新加密为新格式；确认迁移完成后可执行 `npm uninstall sjcl`。
- 登录需通过 reCAPTCHA v3 人机验证（评分低于 0.3 的请求会被拒绝），会话通过加密 Cookie 维持，1 小时后过期。
- **安全说明：** 解密在 Worker 服务端完成，再返回给浏览器复制到剪贴板，因此不属于端到端加密。请为 `KEY` 使用高熵随机串，不要与其他密码复用。

## 部署

1. 安装依赖并构建：

   ```sh
   npm install
   npm run build:js
   ```

2. 在 [Cloudflare 控制台](https://dash.cloudflare.com)创建 Worker，粘贴构建产物 `dist/index.worker.js`（或使用 Wrangler 上传）。
3. 绑定一个 KV 命名空间，变量名设为 `KV`。
4. 在 **Settings -> Variables** 中配置以下 Secret：

   | 变量 | 说明 |
   | --- | --- |
   | `USERNAME` | 管理员用户名 |
   | `PASSWORD` | 管理员密码 |
   | `RECAPTCHA` | reCAPTCHA v3 服务端密钥 |
   | `RECAPTCHAPUB` | reCAPTCHA v3 站点密钥（前端使用） |
   | `KEY` | 加密密钥，建议使用 `openssl rand -base64 32` 生成 |

5. 保存并部署，访问 Worker 域名即可登录。

reCAPTCHA 密钥可在 Google reCAPTCHA 控制台申请（选择 v3 类型）。前端通过 `recaptcha.net` 域名加载，以改善国内网络可达性。

## 开发

```sh
npm run build:js
```

Webpack 会将 `index.js` 及其依赖（包括 HTML 模板）打包为单文件 `dist/index.worker.js`。项目无 dev server 与测试套件，构建后直接部署验证。

```text
index.js              Worker 入口与路由
src/js/
  cry.js              加解密（WebCrypto AES-GCM，兼容读取旧版 SJCL 数据）
  checklogin.js       会话 Cookie 校验
  ran.js              随机字符串工具
  recaptcha.js        reCAPTCHA v3 服务端验证
  totp.js             TOTP 验证码生成（RFC 6238）
src/html/             页面模板，经 html-loader 内联至 bundle
config.default.json   首次启动写入 KV 的默认数据
```

## 技术栈

- [Cloudflare Workers](https://workers.cloudflare.com/)：运行时（使用平台原生 WebCrypto，不依赖第三方加密库）
- [Workers KV](https://developers.cloudflare.com/kv/)：数据存储
- [SJCL](https://bitwiseshiftleft.github.io/sjcl/)：仅用于兼容解密历史数据，迁移完成后可移除
- [jsSHA](https://github.com/Caligatio/jsSHA)：TOTP 的 HMAC-SHA1 计算
- [reCAPTCHA v3](https://developers.google.com/recaptcha/intro)：登录人机验证
- [Webpack](https://webpack.js.org/) 与 [html-loader](https://webpack.js.org/loaders/html-loader/)：打包与 HTML 模板内联

## 许可证

[ISC](./LICENSE) © ChenYFan

