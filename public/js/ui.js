import { stringToColor, formatTime, linkify, formatBytes, escapeHtml } from './utils.js';
import { state } from './state.js';

// SVG Constants
export const SVG_MIC = `<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"></path><path d="M19 10v2a7 7 0 0 1-14 0v-2"></path><line x1="12" y1="19" x2="12" y2="23"></line><line x1="8" y1="23" x2="16" y2="23"></line></svg>`;
export const SVG_MIC_OFF = `<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="1" y1="1" x2="23" y2="23"></line><path d="M9 9v3a3 3 0 0 0 5.12 2.12M15 9.34V4a3 3 0 0 0-5.94-.6"></path><path d="M17 16.95A7 7 0 0 1 5 12v-2m14 0v2a7 7 0 0 1-.11 1.23"></path><line x1="12" y1="19" x2="12" y2="23"></line><line x1="8" y1="23" x2="16" y2="23"></line></svg>`;
export const SVG_HEADPHONES = `<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 18v-6a9 9 0 0 1 18 0v6"></path><path d="M21 19a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3zM3 19a2 2 0 0 0 2 2h1a2 2 0 0 0 2-2v-3a2 2 0 0 0-2-2H3z"></path></svg>`;
export const SVG_HEADPHONES_OFF = `<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="1" y1="1" x2="23" y2="23"></line><path d="M21 12.79A9 9 0 0 0 5.64 5.64"></path><path d="M3 11v1a9 9 0 0 0 2.04 5.45"></path><path d="M21 19a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3zM3 19a2 2 0 0 0 2 2h1a2 2 0 0 0 2-2v-3a2 2 0 0 0-2-2H3z"></path></svg>`;
export const SVG_FILE = `<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M13 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"></path><polyline points="13 2 13 9 20 9"></polyline></svg>`;

export const dom = {
    loginOverlay: document.getElementById('login-overlay'),
    usernameInput: document.getElementById('username-input'),
    pfpInput: document.getElementById('pfp-input'),
    avatarPreview: document.getElementById('avatar-preview'),
    uploadHint: document.getElementById('upload-hint'),
    joinBtn: document.getElementById('join-btn'),
    rememberMeCheckbox: document.getElementById('remember-me'),

    btnLoungeToggle: document.getElementById('btn-lounge-toggle'),
    loungeUserList: document.getElementById('lounge-user-list'),
    btnGeneral: document.getElementById('btn-general'),
    dmList: document.getElementById('dm-list'),
    voiceStatusBar: document.getElementById('voice-status-bar'),
    btnQuickDisconnect: document.getElementById('btn-quick-disconnect'),

    chatView: document.getElementById('chat-view'),
    voiceView: document.getElementById('voice-view'),
    unreadBadge: document.getElementById('unread-badge'),
    chatHeaderTitle: document.getElementById('chat-header-title'),

    globalMessages: document.getElementById('global-messages'),
    globalChatInput: document.getElementById('global-chat-input'),
    globalSendBtn: document.getElementById('global-send-btn'),
    btnAttach: document.getElementById('btn-attach'),
    chatFileInput: document.getElementById('chat-file-input'),

    localAvatarBar: document.getElementById('local-avatar-bar'),
    localUsernameBar: document.getElementById('local-username-bar'),
    localAvatarMain: document.getElementById('local-avatar'),
    localUsernameMain: document.getElementById('local-username'),
    localVisualizer: document.getElementById('local-visualizer'),
    participantsGrid: document.getElementById('participants-grid'),

    btnMute: document.getElementById('btn-mute'),
    btnDeafen: document.getElementById('btn-deafen'),
    btnDisconnect: document.getElementById('btn-disconnect'),
    btnEditProfile: document.getElementById('btn-edit-profile'),
    
    mobileMenuChat: document.getElementById('mobile-menu-chat'),
    mobileMenuVoice: document.getElementById('mobile-menu-voice'),
    sidebarBackdrop: document.getElementById('sidebar-backdrop')
};

export function updateAvatarUI(element, profile) {
    if (!profile || !element) return;
    if (profile.pfp) {
        element.style.backgroundImage = `url(${profile.pfp})`;
        element.style.backgroundColor = 'transparent';
        element.textContent = '';
    } else {
        element.style.backgroundImage = 'none';
        element.style.backgroundColor = stringToColor(profile.username);
        element.textContent = (profile.username || '?').charAt(0).toUpperCase();
    }
}

export function showWelcomeSplash() {
    dom.globalMessages.innerHTML = `
        <div class="welcome-splash">
            <div class="signal-wave-container">
                <div class="wave-circle"></div>
                <div class="wave-circle"></div>
                <div class="wave-circle"></div>
            </div>
            <h2>Signal Connected</h2>
            <p>Welcome to RipCord. This is the beginning of the end-to-end encrypted general channel.</p>
        </div>
    `;
}

export function updateLoungePreview() {
    if (!dom.loungeUserList) return;
    dom.loungeUserList.innerHTML = '';

    // Helper to generate status indicators HTML
    const getStatusIcons = (settings) => {
        let icons = '';
        if (settings?.mute) icons += `<div class="status-icon muted" title="Muted">${SVG_MIC_OFF}</div>`;
        if (settings?.deafen) icons += `<div class="status-icon deafened" title="Deafened">${SVG_HEADPHONES_OFF}</div>`;
        return icons;
    };

    // Include the local user if they're in voice
    if (state.isVoiceConnected) {
        const selfDiv = document.createElement('div');
        selfDiv.className = 'sub-item';
        const statusIcons = getStatusIcons({ mute: state.isMuted, deafen: state.isDeafened });
        selfDiv.innerHTML = `<div class="status-dot"></div><span>${escapeHtml(state.myProfile.username)} (you)</span>${statusIcons}`;
        dom.loungeUserList.appendChild(selfDiv);
    }

    // Include all remote users in voice
    Object.values(state.knownUsers).forEach(u => {
        if (u.inVoice) {
            const div = document.createElement('div');
            div.className = 'sub-item';
            div.style.cursor = 'pointer';
            const statusIcons = getStatusIcons(u.settings);
            div.innerHTML = `<div class="status-dot"></div><span>${escapeHtml(u.profile.username)}</span>${statusIcons}`;
            div.onclick = (e) => {
                e.stopPropagation();
                if (u.userId) {
                    openDM(u.userId);
                } else {
                    console.error("Cannot open DM: userId is missing for user", u);
                }
            };
            dom.loungeUserList.appendChild(div);
        }
    });
}

export function syncParticipantCard(userId, profile, inVoice, settings) {
    if (userId === state.myProfile.userId) return;
    let card = document.getElementById(`card-${userId}`);
    if (!inVoice) { if (card) card.remove(); return; }
    if (!card) {
        card = document.createElement('div');
        card.className = 'user-card';
        card.id = `card-${userId}`;
        card.innerHTML = `
            <div class="status-badges" id="badges-${userId}"></div>
            <div class="user-info">
                <div class="avatar-circle small" id="avatar-${userId}"></div>
                <h3>${escapeHtml(profile.username)}</h3>
            </div>
            <canvas id="viz-${userId}" class="mini-viz"></canvas>
        `;
        // Double-click on voice card → open DM
        card.addEventListener('dblclick', () => {
            openDM(userId);
            // Switch to chat view to show the DM
            dom.chatView.style.display = 'flex';
            dom.voiceView.style.display = 'none';
            dom.btnGeneral.classList.remove('active');
        });
        dom.participantsGrid.appendChild(card);
        updateAvatarUI(document.getElementById(`avatar-${userId}`), profile);
    }
    const badges = document.getElementById(`badges-${userId}`);
    if (badges) {
        badges.innerHTML = '';
        if (settings?.mute) badges.innerHTML += `<div class="status-badge">${SVG_MIC_OFF}</div>`;
        if (settings?.deafen) badges.innerHTML += `<div class="status-badge">${SVG_HEADPHONES_OFF}</div>`;
    }
}

export function openDM(userId, fallbackProfile = null) {
    let user = state.knownUsers[userId];
    
    // If the user isn't in knownUsers yet (rare now due to harvesting, but possible), create a skeleton
    if (!user && fallbackProfile) {
        state.knownUsers[userId] = {
            userId: userId,
            profile: fallbackProfile,
            messages: [],
            inVoice: false,
            settings: { mute: false, deafen: false },
            publicKey: null,
            sharedSecret: null
        };
        user = state.knownUsers[userId];
    }

    if (!user) {
        console.error("Cannot open DM: user not found and no fallback profile provided", userId);
        return;
    }
    
    state.currentView = 'dm:' + userId;
    state.currentDMUserId = userId;
    dom.chatHeaderTitle.textContent = '@' + user.profile.username;
    dom.globalMessages.innerHTML = '';
    
    // Add a welcome message if no history
    if (user.messages.length === 0) {
        dom.globalMessages.innerHTML = `
            <div class="welcome-splash">
                <h2>Secure DM with ${user.profile.username}</h2>
                <p>Messages here are end-to-end encrypted. Only you and ${user.profile.username} can read them.</p>
                ${!user.publicKey ? '<p style="color: var(--text-muted); font-size: 0.8rem;">Note: This user is offline. E2EE will be established when they return.</p>' : ''}
            </div>
        `;
    } else {
        user.messages.forEach(m => appendMessage(m, m.fromUserId === state.myProfile.userId));
    }
    
    dom.btnGeneral.classList.remove('active');
    
    // Switch to chat view
    dom.chatView.style.display = 'flex';
    dom.voiceView.style.display = 'none';
    
    updateDMList();
    
    // Mobile: close sidebar on selection
    if (window.innerWidth <= 768) {
        document.querySelector('.sidebar').classList.remove('open');
        const backdrop = document.querySelector('.sidebar-backdrop');
        if (backdrop) backdrop.style.display = 'none';
    }
}

export function updateDMList() {
    if (!dom.dmList) return;
    dom.dmList.innerHTML = '';
    
    // Get unique list of users who have messages OR are currently being messaged
    const dmUserIds = new Set(Object.keys(state.knownUsers).filter(uid => {
        const u = state.knownUsers[uid];
        return (u.messages && u.messages.length > 0) || state.currentDMUserId === uid;
    }));

    Array.from(dmUserIds).forEach(uid => {
        const u = state.knownUsers[uid];
        const div = document.createElement('div');
        div.className = `sub-item ${state.currentDMUserId === uid ? 'active' : ''}`;
        div.innerHTML = `<span>@ ${escapeHtml(u.profile.username)}</span>`;
        div.onclick = () => openDM(uid);
        dom.dmList.appendChild(div);
    });
}

export function appendMessage(data, isSent) {
    if (document.querySelector('.welcome-splash')) dom.globalMessages.innerHTML = '';
    const div = document.createElement('div');
    const isImageOnly = !data.text && data.file && data.file.type && data.file.type.startsWith('image/');
    div.className = `message ${isSent ? 'sent' : 'received'} ${isImageOnly ? 'image-only' : ''}`;
    
    // Only show header (name/timestamp) if it's not an image-only message
    if (!isImageOnly) {
        const header = document.createElement('div');
        header.className = 'message-header';
        if (!isSent) {
            const nameSpan = document.createElement('span');
            nameSpan.className = 'message-author';
            nameSpan.style.color = stringToColor(data.profile.username);
            nameSpan.textContent = data.profile.username;
            nameSpan.onclick = () => openDM(data.profile.userId, data.profile);
            header.appendChild(nameSpan);
        }
        const timeSpan = document.createElement('span');
        timeSpan.className = 'message-timestamp';
        timeSpan.textContent = formatTime(data.timestamp || Date.now());
        header.appendChild(timeSpan);
        div.appendChild(header);
    }
    if (data.text) { 
        const textDiv = document.createElement('div'); 
        textDiv.innerHTML = linkify(escapeHtml(data.text)); 
        div.appendChild(textDiv); 
    }
    if (data.file) {
        if (data.file.type && data.file.type.startsWith('image/')) {
            const img = document.createElement('img'); img.src = data.file.url || data.file.data; img.className = 'chat-image';
            img.onclick = () => window.open(data.file.url || data.file.data, '_blank');
            div.appendChild(img);
        } else {
            const card = document.createElement('a'); card.className = 'file-card'; card.href = data.file.url || data.file.data; card.download = data.file.name;
            card.innerHTML = `<div class="channel-icon">${SVG_FILE}</div><div class="file-info"><span class="file-name">${data.file.name}</span><span class="file-size">${formatBytes(data.file.size)}</span></div>`;
            div.appendChild(card);
        }
    }
    dom.globalMessages.appendChild(div);
    dom.globalMessages.scrollTop = dom.globalMessages.scrollHeight;
}
