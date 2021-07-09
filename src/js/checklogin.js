import { decry } from './cry'
const checklogin = async (req, info) => {
    try {
        const de = JSON.parse(decry(getCookie(req, "key")))
        for (var i in de["info"]) {
            if (de["info"][i] !== info[i]) { return false ;}

        }
        if (de["date"] <= (new Date()).valueOf() + 60 * 60 * 1000 && de["date"] >= (new Date()).valueOf() - 60 * 60 * 1000) {
            return true
        }
        return false
    } catch (p) { return false }
}

function getCookie(request, name) {
    let result = ""
    const cookieString = request.headers.get("Cookie")
    if (cookieString) {
        const cookies = cookieString.split(";")
        cookies.forEach(cookie => {
            const cookiePair = cookie.split("=", 2)
            const cookieName = cookiePair[0].trim()
            if (cookieName === name) {
                const cookieVal = cookiePair[1]
                result = cookieVal
            }
        })
    }
    return result
}

export default checklogin