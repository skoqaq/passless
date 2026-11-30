# passless

给密码找个安身处。跑在 Cloudflare Workers 上，不用自己维护服务器，一个 Worker 加一个 KV 命名空间就能跑起来，免费套餐对个人来说绰绰有余。

设计上偏自用：整个库只有一个管理员账号，没有用户系统，也没有分享功能。登录进来看到自己的密码卡片，点一下复制密码或 TOTP 验证码，需要就加一条，完事。

## 它是怎么工作的

- 所有数据（账户列表、加密后的密码、TOTP 密钥）存在 KV 的同一个条目里
- 密码写入前用 SJCL 加密，密钥是你自己设的环境变量 `KEY`，只存在于你的 Worker 环境里，不在代码仓库中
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
| `KEY` | 加密密钥，任意长随机字符串 |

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
  cry.js              SJCL 加密/解密
  checklogin.js       会话 Cookie 校验
  ran.js              随机字符串
  recaptcha.js        reCAPTCHA v3 服务端验证
  totp.js             TOTP 验证码生成（RFC 6238）
src/html/             页面模板，经 html-loader 内联进 bundle
config.default.json   首次启动时写入 KV 的种子数据
```

## 许可证

[ISC](./LICENSE) © ChenYFan
