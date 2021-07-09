import totp from './src/js/totp'
addEventListener('fetch', event => {
    event.respondWith(handle(event.request))
})

const handle = async (req) => {

    return new Response(totp('YPGSXW3K2JLMNVPXN54EPPIYKHMJWMG3XLOH3QZXLHXPXID3FAGBSBNTC4FKHKOF'))
}