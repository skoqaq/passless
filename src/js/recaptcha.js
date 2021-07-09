/*const recaptcha = async (secret, code, action, low) => {
    const n = await (await fetch(`https://www.recaptcha.net/recaptcha/api/siteverify?secret=${secret}&response=${code}`)).json()
    if (n.success && n.score >= low && n.action == action) {
        return true
    } else {
        return false
    }
}*/
const recaptcha = async()=>{return true}
//暂时不写
export default recaptcha