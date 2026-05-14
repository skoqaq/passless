import jsSHA from "jssha";

const BASE32_CHARS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";

const leftpad = (str, len, pad = "0") => str.padStart(len, pad);

const base32tohex = (secret) => {
    const normalized = secret.toUpperCase().replace(/[\s=]/g, "");
    let bits = "";
    let hex = "";

    for (const char of normalized) {
        const val = BASE32_CHARS.indexOf(char);
        if (val === -1) {
            throw new Error("Invalid base32 secret");
        }
        bits += val.toString(2).padStart(5, "0");
    }

    for (let i = 0; i + 4 <= bits.length; i += 4) {
        hex += parseInt(bits.slice(i, i + 4), 2).toString(16);
    }

    return hex;
};

const totp = (secret) => {
    const keyHex = base32tohex(secret);
    const epoch = Math.floor(Date.now() / 1000);
    const time = leftpad(Math.floor(epoch / 30).toString(16), 16);

    const shaObj = new jsSHA("SHA-1", "HEX");
    shaObj.setHMACKey(keyHex, "HEX");
    shaObj.update(time);

    const hmac = shaObj.getHMAC("HEX");
    const offset = parseInt(hmac.slice(-1), 16);
    const binary = parseInt(hmac.slice(offset * 2, offset * 2 + 8), 16) & 0x7fffffff;

    return String(binary % 1000000).padStart(6, "0");
};

export default totp;
