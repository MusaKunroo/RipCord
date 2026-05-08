import { state } from './state.js';
import { deriveSecret, decrypt } from './crypto.js';
import { syncParticipantCard, updateLoungePreview, appendMessage, updateDMList, showWelcomeSplash, dom } from './ui.js';
import { initiateCall, handleOffer, handleAnswer, handleCandidate } from './audio.js';

export function setupSocketListeners(socket) {
    socket.on('current-users', async (users) => {
        for (const u of users) {
            if (u.userId !== state.myProfile.userId) {
                // Preserve existing messages when updating
                const existing = state.knownUsers[u.userId];
                state.knownUsers[u.userId] = {
                    profile: u.profile,
                    settings: u.settings,
                    publicKey: u.publicKey,
                    inVoice: u.inVoice,
                    socketId: u.socketId,
                    messages: existing?.messages || [],
                    sharedSecret: existing?.sharedSecret || null
                };
                if (u.publicKey && !state.knownUsers[u.userId].sharedSecret) {
                    state.knownUsers[u.userId].sharedSecret = await deriveSecret(u.publicKey, state);
                }
                syncParticipantCard(u.userId, u.profile, u.inVoice, u.settings);

                // If we're in voice and they're in voice, initiate a call
                if (state.isVoiceConnected && u.inVoice && u.socketId) {
                    initiateCall(socket, u.socketId, u.userId);
                }
            }
        }
        updateLoungePreview();
    });

    socket.on('user-joined', async (data) => {
        if (data.userId !== state.myProfile.userId) {
            // Preserve existing messages
            const existing = state.knownUsers[data.userId];
            state.knownUsers[data.userId] = {
                profile: data.profile,
                settings: data.settings,
                inVoice: data.inVoice,
                socketId: data.socketId,
                messages: existing?.messages || [],
                sharedSecret: existing?.sharedSecret || null
            };
            updateLoungePreview();
        }
    });

    socket.on('public-key-update', async (data) => {
        if (state.knownUsers[data.userId]) {
            state.knownUsers[data.userId].publicKey = data.publicKey;
            state.knownUsers[data.userId].sharedSecret = await deriveSecret(data.publicKey, state);
        }
    });

    socket.on('voice-state-update', (data) => {
        if (data.userId !== state.myProfile.userId) {
            if (state.knownUsers[data.userId]) {
                state.knownUsers[data.userId].inVoice = data.inVoice;
                state.knownUsers[data.userId].socketId = data.socketId;
            }
            syncParticipantCard(data.userId, data.profile, data.inVoice, state.knownUsers[data.userId]?.settings);
            updateLoungePreview();

            // If they joined voice and we're already in voice, initiate a call to them
            if (data.inVoice && state.isVoiceConnected && data.socketId) {
                initiateCall(socket, data.socketId, data.userId);
            }
        }
    });

    // ─── WebRTC Signaling ───
    socket.on('offer', (data) => handleOffer(socket, data));
    socket.on('answer', (data) => handleAnswer(data));
    socket.on('candidate', (data) => handleCandidate(data));

    // ─── Chat ───
    socket.on('room-message', (data) => {
        if (state.currentView === 'chat') appendMessage(data, data.fromUserId === state.myProfile.userId);
        else if (data.fromUserId !== state.myProfile.userId) {
            state.unreadCount++; dom.unreadBadge.style.display = 'block'; dom.unreadBadge.textContent = state.unreadCount;
        }
    });

    socket.on('direct-message', async (data) => {
        const user = state.knownUsers[data.fromUserId];
        if (!user) return;

        let text = null;
        let file = null;

        // Try E2EE decryption first
        if (data.ciphertext && user.sharedSecret) {
            try {
                text = await decrypt(data.ciphertext, data.iv, user.sharedSecret);
            } catch (e) { console.error("E2EE text decrypt failed", e); }
        }
        // Plaintext fallback
        if (!text && data.text) {
            text = data.text;
        }

        // Try E2EE file decryption
        if (data.encryptedFile && user.sharedSecret) {
            try {
                const fileStr = await decrypt(data.encryptedFile.ciphertext, data.encryptedFile.iv, user.sharedSecret);
                file = JSON.parse(fileStr);
            } catch (e) { console.error("E2EE file decrypt failed", e); }
        }
        // Plaintext file fallback
        if (!file && data.file) {
            file = data.file;
        }

        if (!text && !file) {
            console.warn("Discarding empty DM from", data.fromUserId, data);
            return;
        }

        const msg = { fromUserId: data.fromUserId, profile: user.profile, text, file, timestamp: data.timestamp };
        user.messages.push(msg);
        if (state.currentDMUserId === data.fromUserId) appendMessage(msg, false);
        updateDMList();
    });

    socket.on('message-history', (history) => {
        if (state.currentView === 'chat') {
            dom.globalMessages.innerHTML = '';
            if (history.length === 0) showWelcomeSplash();
            else history.forEach(msg => appendMessage(msg, msg.fromUserId === state.myProfile.userId));
        }
    });

    socket.on('user-left', (data) => {
        if (state.knownUsers[data.userId]) {
            state.knownUsers[data.userId].inVoice = false;
            syncParticipantCard(data.userId, null, false);
            updateLoungePreview();
        }
    });

    socket.on('user-settings-update', (data) => {
        if (state.knownUsers[data.userId]) {
            state.knownUsers[data.userId].settings = data.settings;
            syncParticipantCard(data.userId, state.knownUsers[data.userId].profile, state.knownUsers[data.userId].inVoice, data.settings);
        }
    });
}
