import sjcl from 'sjcl'
import login from 'html-loader!./src/html/login.html'
import { ranS, ranN } from './src/js/ran'
import recaptcha from './src/js/recaptcha'
import { verison } from './package.json'
import defaultconfig from './config.default.json'
import checklogin from './src/js/checklogin.js'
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
            KEY: KEY,
            VER: verison
        }
    } catch (p) {
        return new Response('没有设置账户、密码、或盐！')
    }
    let conf = {}
    try {
        conf = await KV.get('nopass', { type: "json" })
        if (conf === null) {
            await KV.put('nopass', JSON.stringify(defaultconfig))
        }
        for (var i in defaultconfig) {
            if (!conf[i]) {
                conf[i] = defaultconfig[i]
            }
        }
    } catch (p1) {
        try {
            await KV.put('nopass', JSON.stringify(defaultconfig))
        } catch (p2) {
            return new Response('没有绑定KV！')
        }
    }
    switch (path.split('?')[0]) {
        case '/check':
            if (sq('username') === info.USERNAME && sq('password') === info.PASSWORD && await recaptcha(sq('recap'))) {
                return new Response(JSON.stringify({
                    success: true,
                    key: btoa(sjcl.encrypt(KEY, JSON.stringify({
                        salt: ranS(ranN(10, 30)),
                        info: info
                    })))
                }))
            } else {
                return new Response(JSON.stringify({
                    success: false
                }))
            }
        case '/dash':
            if (!await checklogin(req,info)) { return Response.redirect(`https://${domain}/login`, 301) }
            return new Response('后台界面', { headers: { "content-type": "text/html; charset=UTF-8" } })
       

        case '/login':
            return new Response(login.replace(/::COLOR::/g, conf.COLOR), { headers: { "content-type": "text/html; charset=UTF-8" } })
        default:
            return Response.redirect(`https://${domain}/dash`, 301)
    }

}