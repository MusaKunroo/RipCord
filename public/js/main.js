import { state } from './state.js';
import { dom, updateAvatarUI, showWelcomeSplash, appendMessage, updateLoungePreview, SVG_MIC, SVG_MIC_OFF, SVG_HEADPHONES, SVG_HEADPHONES_OFF } from './ui.js';
import { initCrypto, encrypt } from './crypto.js';
import { startAudio, disconnectVoice, setDeafenState } from './audio.js';
import { setupSocketListeners } from './socket.js';

const socket = io();
setupSocketListeners(socket);

function loadSavedProfile() {
    const saved = localStorage.getItem('ripcord_profile');
    if (saved) {
        const parsed = JSON.parse(saved);
        dom.usernameInput.value = parsed.username;
        if (!parsed.userId) parsed.userId = state.myProfile.userId;
        state.myProfile = parsed;
        updateAvatarUI(dom.avatarPreview, state.myProfile);
        if (dom.uploadHint && state.myProfile.pfp) dom.uploadHint.style.display = 'none';
    }
}
loadSavedProfile();

// Avatar Upload
dom.avatarPreview.onclick = () => dom.pfpInput.click();
dom.pfpInput.onchange = (e) => {
    const file = e.target.files[0];
    if (file) {
        const reader = new FileReader();
        reader.onload = (e) => {
            state.myProfile.pfp = e.target.result;
            updateAvatarUI(dom.avatarPreview, state.myProfile);
            if (dom.uploadHint) dom.uploadHint.style.display = 'none';
        };
        reader.readAsDataURL(file);
    }
};

async function performJoin() {
    try {
        const name = dom.usernameInput.value.trim() || 'Anonymous';
        state.myProfile.username = name;
        
        if (dom.rememberMeCheckbox.checked) localStorage.setItem('ripcord_profile', JSON.stringify(state.myProfile));
        else localStorage.removeItem('ripcord_profile');

        let pubKey = null;
        if (window.crypto && window.crypto.subtle) {
            try { pubKey = await initCrypto(state); }
            catch (e) { console.error("Crypto init failed:", e); }
        } else {
            console.warn("Web Crypto API not available. E2EE disabled.");
        }

        dom.localUsernameBar.textContent = state.myProfile.username;
        dom.localUsernameMain.textContent = state.myProfile.username;
        updateAvatarUI(dom.localAvatarBar, state.myProfile);
        updateAvatarUI(dom.localAvatarMain, state.myProfile);

        dom.loginOverlay.style.opacity = '0';
        setTimeout(() => dom.loginOverlay.style.display = 'none', 500);
        
        socket.emit('join', { room: state.ROOM, profile: state.myProfile });
        if (pubKey) socket.emit('public-key-update', { room: state.ROOM, publicKey: pubKey });
        
        showWelcomeSplash();
    } catch (err) {
        console.error("Error during join:", err);
        alert("Failed to join. Check console for details.");
    }
}

dom.joinBtn.onclick = performJoin;
dom.usernameInput.onkeydown = (e) => { if (e.key === 'Enter') performJoin(); };

function closeSidebarOnMobile() {
    if (window.innerWidth <= 768) {
        document.querySelector('.sidebar').classList.remove('open');
        const backdrop = document.querySelector('.sidebar-backdrop');
        if (backdrop) backdrop.style.display = 'none';
    }
}

async function switchView(view) {
    state.currentView = view;
    if (view === 'chat') {
        dom.chatView.style.display = 'flex'; dom.voiceView.style.display = 'none';
        dom.btnGeneral.classList.add('active'); state.currentDMUserId = null;
        dom.chatHeaderTitle.textContent = 'general';
        state.unreadCount = 0; dom.unreadBadge.style.display = 'none';
        socket.emit('join', { room: state.ROOM, profile: state.myProfile });
    } else if (view === 'voice') {
        dom.chatView.style.display = 'none'; dom.voiceView.style.display = 'flex';
        dom.btnGeneral.classList.remove('active');
        if (!state.isVoiceConnected) {
            await startAudio(socket);
            socket.emit('voice-state-update', { room: state.ROOM, inVoice: true });
            dom.voiceStatusBar.style.display = 'flex';
            updateLoungePreview(); // Update to include self
        }
    }
    closeSidebarOnMobile();
}
dom.btnGeneral.onclick = () => switchView('chat');
dom.btnLoungeToggle.onclick = () => {
    dom.btnLoungeToggle.classList.toggle('expanded');
    dom.loungeUserList.style.maxHeight = dom.btnLoungeToggle.classList.contains('expanded') ? '300px' : '0';
    switchView('voice');
};

async function sendGlobalMessage(fileData = null) {
    const text = dom.globalChatInput.value.trim();
    if (!text && !fileData) return;
    
    if (state.currentView.startsWith('dm:')) {
        const targetId = state.currentDMUserId;
        const target = state.knownUsers[targetId];
        if (!target) return;

        if (target.sharedSecret) {
            // E2EE path — also include plaintext as fallback
            let encrypted = { ciphertext: null, iv: null };
            let encryptedFile = null;

            if (text) encrypted = await encrypt(text, target.sharedSecret);
            if (fileData) encryptedFile = await encrypt(JSON.stringify(fileData), target.sharedSecret);

            socket.emit('direct-message', {
                room: state.ROOM,
                toUserId: targetId,
                ciphertext: encrypted.ciphertext,
                iv: encrypted.iv,
                encryptedFile: encryptedFile,
                text: text || null,
                file: fileData || null
            });
        } else {
            // Plaintext fallback
            socket.emit('direct-message', {
                room: state.ROOM,
                toUserId: targetId,
                text: text || null,
                file: fileData || null
            });
        }

        const myMsg = { fromUserId: state.myProfile.userId, profile: state.myProfile, text, file: fileData, timestamp: Date.now() };
        target.messages.push(myMsg);
        appendMessage(myMsg, true);
    } else {
        socket.emit('room-message', { room: state.ROOM, text, profile: state.myProfile, file: fileData });
    }
    dom.globalChatInput.value = '';
}

dom.globalSendBtn.onclick = () => sendGlobalMessage();
dom.globalChatInput.onkeydown = (e) => { if (e.key === 'Enter') sendGlobalMessage(); };

// File Attachments
dom.btnAttach.onclick = () => dom.chatFileInput.click();
dom.chatFileInput.onchange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (e) => {
        const fileData = {
            name: file.name,
            size: file.size,
            type: file.type,
            data: e.target.result
        };
        sendGlobalMessage(fileData);
        dom.chatFileInput.value = '';
    };
    reader.readAsDataURL(file);
};

// Audio Controls — Mute
dom.btnMute.onclick = () => {
    if (!state.localStream) return;
    state.isMuted = !state.isMuted;
    state.localStream.getAudioTracks().forEach(track => track.enabled = !state.isMuted);
    dom.btnMute.classList.toggle('active', state.isMuted);
    dom.btnMute.innerHTML = state.isMuted ? SVG_MIC_OFF : SVG_MIC;
    dom.btnMute.title = state.isMuted ? 'Unmute' : 'Mute';
    updateLoungePreview();
    socket.emit('user-settings-update', { room: state.ROOM, settings: { mute: state.isMuted, deafen: state.isDeafened } });
};

// Audio Controls — Deafen
dom.btnDeafen.onclick = () => {
    state.isDeafened = !state.isDeafened;
    dom.btnDeafen.classList.toggle('active', state.isDeafened);
    dom.btnDeafen.innerHTML = state.isDeafened ? SVG_HEADPHONES_OFF : SVG_HEADPHONES;
    dom.btnDeafen.title = state.isDeafened ? 'Undeafen' : 'Deafen';
    setDeafenState(state.isDeafened);
    updateLoungePreview();
    socket.emit('user-settings-update', { room: state.ROOM, settings: { mute: state.isMuted, deafen: state.isDeafened } });
};

dom.btnDisconnect.onclick = () => disconnectVoice(socket);
dom.btnQuickDisconnect.onclick = () => disconnectVoice(socket);

// Mobile Sidebar Toggles
const toggleSidebar = () => {
    const sidebar = document.querySelector('.sidebar');
    const backdrop = dom.sidebarBackdrop;
    const isOpen = sidebar.classList.toggle('open');
    if (isOpen) {
        backdrop.style.display = 'block';
        backdrop.style.left = '280px';
    } else {
        backdrop.style.display = 'none';
        backdrop.style.left = '0';
    }
};

if (dom.mobileMenuChat) dom.mobileMenuChat.onclick = toggleSidebar;
if (dom.mobileMenuVoice) dom.mobileMenuVoice.onclick = toggleSidebar;
if (dom.sidebarBackdrop) dom.sidebarBackdrop.onclick = toggleSidebar;

