import { decry } from './cry'

const SESSION_TTL = 60 * 60 * 1000
const SESSION_INFO_KEYS = ['USERNAME', 'PASSWORD', 'RECAPTCHA', 'RECAPTCHAPUB', 'KEY', 'VER']

const checklogin = async (req, info) => {
    try {
        const key = getCookie(req, "key")
        if (!key) { return false }

        const session = JSON.parse(await decry(key))
        if (!session || !session.info || !Number.isFinite(session.date)) {
            return false
        }

        for (const key of SESSION_INFO_KEYS) {
            if (session.info[key] !== info[key]) { return false }
        }

        const now = Date.now()
        return session.date <= now && now - session.date <= SESSION_TTL
    } catch (p) { return false }
}

function getCookie(request, name) {
    let result = ""
    const cookieString = request.headers.get("Cookie")
    if (cookieString) {
        const cookies = cookieString.split(";")
        cookies.forEach(cookie => {
            const separatorIndex = cookie.indexOf("=")
            if (separatorIndex === -1) { return }

            const cookieName = cookie.slice(0, separatorIndex).trim()
            if (cookieName === name) {
                const cookieVal = cookie.slice(separatorIndex + 1).trim()
                try {
                    result = decodeURIComponent(cookieVal)
                } catch (p) {
                    result = cookieVal
                }
            }
        })
    }
    return result
}

export default checklogin
