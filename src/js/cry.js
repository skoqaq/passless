import sjcl from 'sjcl'

// v2 format: "v2:" + base64(iv(12 bytes) || AES-GCM ciphertext+tag)
// Key material: SHA-256 of the KEY passphrase string, used as an AES-256-GCM key.
// KEY is expected to be a high-entropy random string (see README); SHA-256 is
// used only to normalize arbitrary-length input to 32 key bytes.
// Legacy payloads written by the old SJCL implementation (no prefix) are still
// decrypted for backwards compatibility; all new writes use v2.

const IV_BYTES = 12

let keyPromise = null

const getKey = () => {
    if (!keyPromise) {
        keyPromise = crypto.subtle.digest('SHA-256', new TextEncoder().encode(KEY))
            .then(raw => crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['encrypt', 'decrypt']))
    }
    return keyPromise
}

const bytesToBase64 = (bytes) => {
    let bin = ''
    const CHUNK = 0x8000
    for (let i = 0; i < bytes.length; i += CHUNK) {
        bin += String.fromCharCode(...bytes.subarray(i, i + CHUNK))
    }
    return btoa(bin)
}

const base64ToBytes = (b64) => Uint8Array.from(atob(b64), (c) => c.charCodeAt(0))

export const encry = async (msg) => {
    const key = await getKey()
    const iv = crypto.getRandomValues(new Uint8Array(IV_BYTES))
    const cipher = new Uint8Array(
        await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(msg))
    )
    const blob = new Uint8Array(iv.length + cipher.length)
    blob.set(iv, 0)
    blob.set(cipher, iv.length)
    return 'v2:' + bytesToBase64(blob)
}

export const decry = async (msg) => {
    if (typeof msg === 'string' && msg.startsWith('v2:')) {
        const key = await getKey()
        const blob = base64ToBytes(msg.slice(3))
        const plain = await crypto.subtle.decrypt(
            { name: 'AES-GCM', iv: blob.slice(0, IV_BYTES) },
            key,
            blob.slice(IV_BYTES)
        )
        return new TextDecoder().decode(plain)
    }
    return sjcl.decrypt(KEY, atob(msg))
}
