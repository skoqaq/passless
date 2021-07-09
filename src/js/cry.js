import sjcl from 'sjcl'
export const encry = (msg) =>{
   return btoa(sjcl.encrypt(KEY,msg))
}

export const decry = (msg) =>{
    return sjcl.decrypt(KEY,atob(msg))
}