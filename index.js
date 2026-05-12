
import login from 'html-loader!./src/html/login.html'
import { ranS, ranN } from './src/js/ran'
import recaptcha from './src/js/recaptcha'
import pkg from './package.json'
import defaultconfig from './config.default.json'
import checklogin from './src/js/checklogin.js'

import dash from 'html-loader!./src/html/dash.html'

import add from 'html-loader!./src/html/dash/add.html'

import card from 'html-loader!./src/html/dash/card.html'

import { encry, decry } from './src/js/cry'

import totp from './src/js/totp'
addEventListener('fetch', event => {
    event.respondWith(handle(event.request))
})

const handle = async (req) => {
    const urlStr = req.url
    const urlObj = new URL(urlStr)
    const path = urlObj.href.substr(urlObj.origin.length)
    const domain = (urlStr.split('/'))[2]
    const sq = (key) => {
        return urlObj.searchParams.get(key)
    }
    let info = {}
    try {
        info = {
            USERNAME: USERNAME,
            PASSWORD: PASSWORD,
            RECAPTCHA: RECAPTCHA,
            RECAPTCHAPUB: RECAPTCHAPUB,
            KEY: KEY,
            VER: pkg.version

        }
    } catch (p) {
        return new Response('没有设置账户、密码、人机验证key、或盐！')
    }
    let conf = {}
    try {
        conf = await KV.get('passless', { type: "json" })
        if (conf === null) {
            await KV.put('passless', JSON.stringify(defaultconfig))
        }
        for (var i in defaultconfig) {
            if (!conf[i]) {
                conf[i] = defaultconfig[i]
            }
        }
    } catch (p1) {
        try {
            await KV.put('passless', JSON.stringify(defaultconfig))
        } catch (p2) {
            return new Response('没有绑定KV！')
        }
    }
    switch (path.split('?')[0]) {
        case '/check':
            if (sq('username') === info.USERNAME && sq('password') === info.PASSWORD && await recaptcha(info.RECAPTCHA, sq('recap'), 'pass', 0.3)) {
                return new Response(JSON.stringify({
                    success: true,
                    key: encry(JSON.stringify({
                        salt: ranS(ranN(10, 30)),
                        info: info,
                        date: (new Date()).valueOf()
                    }))
                }))
            } else {
                return new Response(JSON.stringify({
                    success: false
                }))
            }
        case '/add':
            if (!await checklogin(req, info)) {
                return new Response(JSON.stringify({
                    success: false,
                    msg: "尚未登陆！"
                }))
            }
            let p = ""
            try {

                p = await req.json()
                if (!p.USERNAME || !p.PASSWORD || !p.NAME || (p.TOTP && !p.TOTP_SERCET)) {
                    throw new Error('信息缺失')
                }
                let addp = {
                    USERNAME: p.USERNAME,
                    PASSWORD: encry(p.PASSWORD),
                    NAME: p.NAME,
                    TOTP: p.TOTP ? true : false
                }
                if (p.TOTP) { addp.TOTP_SERCET = encry(p.TOTP_SERCET) }
                conf.ACCOUNTID += 1
                conf.ACCOUNT[conf.ACCOUNTID] = addp
                await KV.put("passless", JSON.stringify(conf))
                return new Response(JSON.stringify({
                    success: true,
                    msg: "写入成功！"
                }))
            } catch (n) {
                return new Response(JSON.stringify({
                    success: false,
                    msg: "意外的错误！"
                }))
            }
        case '/getpass':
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
            if (conf.ACCOUNT[Number(sq('id'))] == undefined || conf.ACCOUNT[Number(sq('id'))].PASSWORD == undefined) {
                return new Response(JSON.stringify({
                    success: false,
                    code: "此id无对应值！"
                }))
            }
            if (sq('type') === 'TOTP') {
                console.log(conf.ACCOUNT[Number(sq('id'))].TOTP_SERCET)
                return new Response(JSON.stringify({
                    success: true,
                    code: totp(decry(conf.ACCOUNT[Number(sq('id'))].TOTP_SERCET))
                }))
            } else {
                return new Response(JSON.stringify({
                    success: true,
                    code: decry(conf.ACCOUNT[Number(sq('id'))].PASSWORD)
                }))
            }
        case '/delete':
            if (!await checklogin(req, info)) {
                return new Response(JSON.stringify({
                    success: false,
                    code: "",
                    msg: "未登录"
                }))
            }
            delete conf.ACCOUNT[Number(sq('id'))]
            await KV.put("passless", JSON.stringify(conf))
            return new Response(JSON.stringify({
                success: true
            }))
        case '/dash':
            if (!await checklogin(req, info)) { return Response.redirect(`https://${domain}/login`, 301) }
            return new Response(dash.replace(/::COLOR::/g, conf.COLOR).replace(/::BODY::/g, () => {
                let n = ""
                for (var i in conf.ACCOUNT) {
                    n += card.replace(/::ID::/g, i)
                        .replace(/::USERNAME::/g, conf.ACCOUNT[i].USERNAME)
                        .replace(/::NAME::/g, conf.ACCOUNT[i].NAME)
                        .replace(/::TOTPSTYLE::/g, conf.ACCOUNT[i].TOTP ? "" : 'style="display:none"')
                        .replace(/::COLOR::/g, conf.COLOR)

                }
                n += add.replace(/::COLOR::/g, conf.COLOR)
                return n
            }), { headers: { "content-type": "text/html; charset=UTF-8" } })


        case '/login':
            return new Response(login.replace(/::COLOR::/g, conf.COLOR).replace(/::PUB::/g, info.RECAPTCHAPUB), { headers: { "content-type": "text/html; charset=UTF-8" } })
        default:
            return Response.redirect(`https://${domain}/dash`, 301)
    }

}