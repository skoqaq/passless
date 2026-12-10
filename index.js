import login from 'html-loader!./src/html/login.html'
import dash from 'html-loader!./src/html/dash.html'
import add from 'html-loader!./src/html/dash/add.html'
import card from 'html-loader!./src/html/dash/card.html'

import pkg from './package.json'
import defaultconfig from './config.default.json'

import checklogin from './src/js/checklogin.js'
import { encry, decry } from './src/js/cry'
import { ranS, ranN } from './src/js/ran'
import recaptcha from './src/js/recaptcha'
import totp from './src/js/totp'

const PASSLESS_CONFIG_KEY = 'passless'
const HTML_HEADERS = { "content-type": "text/html; charset=UTF-8" }
const LOGIN_ROUTE = '/login'
const DASH_ROUTE = '/dash'

addEventListener('fetch', event => {
    event.respondWith(handle(event.request))
})

const htmlResponse = (html) => new Response(html, { headers: HTML_HEADERS })

const redirectTo = (domain, path) => Response.redirect(`https://${domain}${path}`, 301)

const readRoute = (urlStr, urlObj) => urlObj.href.substr(urlObj.origin.length).split('?')[0]

const readDomain = (urlStr) => urlStr.split('/')[2]

const createQueryReader = (urlObj) => (key) => urlObj.searchParams.get(key)

const readRuntimeInfo = () => {
    return {
        USERNAME: USERNAME,
        PASSWORD: PASSWORD,
        RECAPTCHA: RECAPTCHA,
        RECAPTCHAPUB: RECAPTCHAPUB,
        KEY: KEY,
        VER: pkg.version
    }
}

const loadConfig = async () => {
    let conf = {}
    try {
        conf = await KV.get(PASSLESS_CONFIG_KEY, { type: "json" })
        if (conf === null || typeof conf !== 'object') {
            conf = { ...defaultconfig, ACCOUNT: { ...(defaultconfig.ACCOUNT || {}) } }
            await KV.put(PASSLESS_CONFIG_KEY, JSON.stringify(conf))
        }
        for (const key in defaultconfig) {
            if (!conf[key]) {
                conf[key] = defaultconfig[key]
            }
        }
    } catch (p1) {
        try {
            conf = { ...defaultconfig, ACCOUNT: { ...(defaultconfig.ACCOUNT || {}) } }
            await KV.put(PASSLESS_CONFIG_KEY, JSON.stringify(conf))
        } catch (p2) {
            throw new Error('KV_NOT_BOUND')
        }
    }
    return conf
}

const escapeHtml = (value) => String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')

const renderDashboard = (conf) => {
    const safeColor = escapeHtml(conf.COLOR)
    return dash.replace(/::COLOR::/g, safeColor).replace(/::BODY::/g, () => {
        let body = ""
        for (const id in conf.ACCOUNT) {
            body += card.replace(/::ID::/g, escapeHtml(id))
                .replace(/::USERNAME::/g, escapeHtml(conf.ACCOUNT[id].USERNAME))
                .replace(/::NAME::/g, escapeHtml(conf.ACCOUNT[id].NAME))
                .replace(/::TOTPSTYLE::/g, conf.ACCOUNT[id].TOTP ? "" : 'style="display:none"')
                .replace(/::COLOR::/g, safeColor)
        }
        body += add.replace(/::COLOR::/g, safeColor)
        return body
    })
}

const createSessionKey = async (info) => {
    return encry(JSON.stringify({
        salt: ranS(ranN(10, 30)),
        info: info,
        date: (new Date()).valueOf()
    }))
}

const handleCheck = async (info, sq) => {
    if (
        sq('username') === info.USERNAME &&
        sq('password') === info.PASSWORD &&
        await recaptcha(info.RECAPTCHA, sq('recap'), 'pass', 0.3)
    ) {
        return new Response(JSON.stringify({
            success: true,
            key: await createSessionKey(info)
        }))
    }

    return new Response(JSON.stringify({
        success: false
    }))
}

const handleAdd = async (req, info, conf) => {
    if (!await checklogin(req, info)) {
        return new Response(JSON.stringify({
            success: false,
            msg: "尚未登陆！"
        }))
    }

    try {
        const payload = await req.json()
        if (!payload.USERNAME || !payload.PASSWORD || !payload.NAME || (payload.TOTP && !payload.TOTP_SERCET)) {
            throw new Error('信息缺失')
        }

        const nextAccount = {
            USERNAME: payload.USERNAME,
            PASSWORD: await encry(payload.PASSWORD),
            NAME: payload.NAME,
            TOTP: payload.TOTP ? true : false
        }

        if (payload.TOTP) {
            nextAccount.TOTP_SERCET = await encry(payload.TOTP_SERCET)
        }

        conf.ACCOUNTID += 1
        conf.ACCOUNT[conf.ACCOUNTID] = nextAccount
        await KV.put(PASSLESS_CONFIG_KEY, JSON.stringify(conf))

        return new Response(JSON.stringify({
            success: true,
            msg: "写入成功！"
        }))
    } catch (p) {
        return new Response(JSON.stringify({
            success: false,
            msg: "意外的错误！"
        }))
    }
}

const handleGetPass = async (req, info, conf, sq) => {
    if (!await checklogin(req, info)) {
        return new Response(JSON.stringify({
            success: false,
            code: "",
            msg: "未登录"
        }))
    }

    if (!sq('id')) {
        return new Response(JSON.stringify({
            success: false,
            code: "无id！"
        }))
    }

    const account = conf.ACCOUNT[Number(sq('id'))]
    if (account == undefined || account.PASSWORD == undefined) {
        return new Response(JSON.stringify({
            success: false,
            code: "此id无对应值！"
        }))
    }

    if (sq('type') === 'TOTP') {
        if (!account.TOTP_SERCET) {
            return new Response(JSON.stringify({
                success: false,
                code: "此id无TOTP！"
            }))
        }
        return new Response(JSON.stringify({
            success: true,
            code: totp(await decry(account.TOTP_SERCET))
        }))
    }

    return new Response(JSON.stringify({
        success: true,
        code: await decry(account.PASSWORD)
    }))
}

const handleDelete = async (req, info, conf, sq) => {
    if (!await checklogin(req, info)) {
        return new Response(JSON.stringify({
            success: false,
            code: "",
            msg: "未登录"
        }))
    }

    delete conf.ACCOUNT[Number(sq('id'))]
    await KV.put(PASSLESS_CONFIG_KEY, JSON.stringify(conf))

    return new Response(JSON.stringify({
        success: true
    }))
}

// Re-encrypt legacy SJCL payloads (no prefix) into the v2 WebCrypto format.
// Runs opportunistically on authenticated KV reads; per-field errors are
// skipped so a bad entry never blocks the request.
const migrateConfig = async (conf) => {
    let changed = false
    for (const id in conf.ACCOUNT) {
        const account = conf.ACCOUNT[id]
        try {
            if (account.PASSWORD && !account.PASSWORD.startsWith('v2:')) {
                account.PASSWORD = await encry(await decry(account.PASSWORD))
                changed = true
            }
            if (account.TOTP && account.TOTP_SERCET && !account.TOTP_SERCET.startsWith('v2:')) {
                account.TOTP_SERCET = await encry(await decry(account.TOTP_SERCET))
                changed = true
            }
        } catch (p) { }
    }
    if (changed) {
        await KV.put(PASSLESS_CONFIG_KEY, JSON.stringify(conf))
    }
}

const handle = async (req) => {
    const urlStr = req.url
    const urlObj = new URL(urlStr)
    const route = readRoute(urlStr, urlObj)
    const domain = readDomain(urlStr)
    const sq = createQueryReader(urlObj)

    let info = {}
    try {
        info = readRuntimeInfo()
    } catch (p) {
        return new Response('没有设置账户、密码、人机验证key、或盐！')
    }

    let conf = {}
    try {
        conf = await loadConfig()
        await migrateConfig(conf)
    } catch (p) {
        return new Response('没有绑定KV！')
    }

    switch (route) {
        case '/check':
            return handleCheck(info, sq)
        case '/add':
            return handleAdd(req, info, conf)
        case '/getpass':
            return handleGetPass(req, info, conf, sq)
        case '/delete':
            return handleDelete(req, info, conf, sq)
        case DASH_ROUTE:
            if (!await checklogin(req, info)) {
                return redirectTo(domain, LOGIN_ROUTE)
            }
            return htmlResponse(renderDashboard(conf))
        case LOGIN_ROUTE:
            return htmlResponse(login.replace(/::COLOR::/g, conf.COLOR).replace(/::PUB::/g, info.RECAPTCHAPUB))
        default:
            return redirectTo(domain, DASH_ROUTE)
    }
}
