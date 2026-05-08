export const state = {
    ROOM: 'main',
    localStream: null,
    knownUsers: {}, // { userId: { profile, settings, publicKey, inVoice, messages, sharedSecret } }
    audioContext: null,
    isVoiceConnected: false,
    isMuted: false,
    isDeafened: false,
    currentView: 'chat',
    currentDMUserId: null,
    unreadCount: 0,
    myProfile: { username: 'Anonymous', pfp: null, userId: crypto.randomUUID() },
    myKeyPair: null,
    peerConnections: {},  // { socketId: RTCPeerConnection }
    remoteAudios: {}      // { socketId: HTMLAudioElement }
};
