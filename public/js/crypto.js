export async function initCrypto(state) {
    state.myKeyPair = await window.crypto.subtle.generateKey({ name: "ECDH", namedCurve: "P-256" }, false, ["deriveKey"]);
    const pubKeyRaw = await window.crypto.subtle.exportKey("spki", state.myKeyPair.publicKey);
    return btoa(String.fromCharCode(...new Uint8Array(pubKeyRaw)));
}

export async function deriveSecret(otherPubKeyB64, state) {
    const pubKeyRaw = new Uint8Array(atob(otherPubKeyB64).split("").map(c => c.charCodeAt(0)));
    const otherPubKey = await window.crypto.subtle.importKey("spki", pubKeyRaw, { name: "ECDH", namedCurve: "P-256" }, false, []);
    return await window.crypto.subtle.deriveKey({ name: "ECDH", public: otherPubKey }, state.myKeyPair.privateKey, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
}

export async function encrypt(text, sharedSecret) {
    const iv = window.crypto.getRandomValues(new Uint8Array(12));
    const encoded = new TextEncoder().encode(text);
    const ciphertext = await window.crypto.subtle.encrypt({ name: "AES-GCM", iv }, sharedSecret, encoded);
    return { ciphertext: btoa(String.fromCharCode(...new Uint8Array(ciphertext))), iv: btoa(String.fromCharCode(...iv)) };
}

export async function decrypt(ciphertextB64, ivB64, sharedSecret) {
    const ciphertext = new Uint8Array(atob(ciphertextB64).split("").map(c => c.charCodeAt(0)));
    const iv = new Uint8Array(atob(ivB64).split("").map(c => c.charCodeAt(0)));
    const decrypted = await window.crypto.subtle.decrypt({ name: "AES-GCM", iv }, sharedSecret, ciphertext);
    return new TextDecoder().decode(decrypted);
}
