let keyPromise

function openDeviceStore() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('new-api-browser-device', 1)
    request.onupgradeneeded = () => request.result.createObjectStore('keys')
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
}

function readDeviceKey(db, candidate) {
  return new Promise((resolve, reject) => {
    const transaction = db.transaction('keys', candidate ? 'readwrite' : 'readonly')
    const keys = transaction.objectStore('keys')
    const request = keys.get('device')
    let key
    request.onsuccess = () => {
      key = request.result ?? candidate
      if (!request.result && candidate) keys.add(candidate, 'device')
    }
    transaction.oncomplete = () => resolve(key)
    transaction.onabort = () => reject(transaction.error)
  })
}

async function loadDeviceKey() {
  const db = await openDeviceStore()
  try {
    const existing = await readDeviceKey(db)
    if (existing) return existing
    const candidate = await crypto.subtle.generateKey(
      { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign', 'verify']
    )
    // A second tab may have enrolled while this tab was generating its key.
    return await readDeviceKey(db, candidate)
  } finally {
    db.close()
  }
}

function base64url(bytes) {
  return btoa(String.fromCharCode(...new Uint8Array(bytes)))
    .replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

export async function browserDeviceHeaders(method, target) {
  const url = new URL(target, window.location.href)
  if (url.origin !== window.location.origin || !globalThis.crypto?.subtle || !globalThis.indexedDB) return {}
  try {
    keyPromise ??= loadDeviceKey()
    const key = await keyPromise
    const issuedAt = Math.floor(Date.now() / 1000)
    const nonce = Array.from(crypto.getRandomValues(new Uint8Array(16)), byte => byte.toString(16).padStart(2, '0')).join('')
    const message = ['new-api browser device v1', method.toUpperCase(), url.pathname + url.search, issuedAt, nonce].join('\n')
    const signature = await crypto.subtle.sign(
      { name: 'ECDSA', hash: 'SHA-256' }, key.privateKey, new TextEncoder().encode(message)
    )
    const publicKey = await crypto.subtle.exportKey('raw', key.publicKey)
    const headers = {
      'X-Browser-Public-Key': base64url(publicKey),
      'X-Browser-Proof': `${issuedAt}.${nonce}.${base64url(signature)}`,
    }
    if (url.pathname.startsWith('/api/user/login') || url.pathname.startsWith('/api/oauth/') ||
        url.pathname === '/api/user/passkey/login/finish' || (url.pathname.endsWith('/browser-devices') && method.toUpperCase() === 'PUT')) {
      const hints = await navigator.userAgentData?.getHighEntropyValues?.(['model']).catch(() => undefined)
      if (hints?.model && /^[\x20-\x7e]{1,80}$/.test(hints.model)) headers['X-Browser-Model'] = hints.model
    }
    return headers
  } catch {
    keyPromise = undefined
    return {}
  }
}
