import sjcl from 'sjcl'
const checklogin = async (req, info) => {
    try {
        const de = JSON.parse(sjcl.decrypt(KEY, atob(getCookie(req, "key"))))
        for (var i in de["info"]) {
            if (de["info"][i] !== info[i]) { return false }
        }
        return true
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