const socket = io();
const grid = document.getElementById('participants-grid');
const localVisualizer = document.getElementById('local-visualizer');
const statusIndicator = document.getElementById('connection-status');
const statusLabel = statusIndicator.querySelector('.label');

// UI Elements
const loginOverlay = document.getElementById('login-overlay');
const usernameInput = document.getElementById('username-input');
const pfpInput = document.getElementById('pfp-input');
const pfpBtn = document.getElementById('pfp-btn');
const avatarPreview = document.getElementById('avatar-preview');
const joinBtn = document.getElementById('join-btn');

// Chat UI Elements
const chatModal = document.getElementById('chat-modal');
const chatMessages = document.getElementById('chat-messages');
const chatInput = document.getElementById('chat-input');
const sendBtn = document.getElementById('send-btn');
const closeChatBtn = document.getElementById('close-chat');
const chatAvatar = document.getElementById('chat-avatar');
const chatWithName = document.getElementById('chat-with-name');

const ROOM = 'main';
let localStream;
const peers = {}; // id -> RTCPeerConnection
const chatHistory = {}; // id -> [{ text, sent }]
let activeChatId = null;
let audioContext;

let myProfile = {
    username: 'Anonymous',
    pfp: null
};

// --- Profile & Login ---
pfpBtn.onclick = () => pfpInput.click();
pfpInput.onchange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
        const img = new Image();
        img.onload = () => {
            const canvas = document.createElement('canvas');
            canvas.width = 100; canvas.height = 100;
            const ctx = canvas.getContext('2d');
            ctx.drawImage(img, 0, 0, 100, 100);
            myProfile.pfp = canvas.toDataURL('image/jpeg', 0.7);
            avatarPreview.style.backgroundImage = `url(${myProfile.pfp})`;
            document.getElementById('local-avatar').style.backgroundImage = `url(${myProfile.pfp})`;
        };
        img.src = event.target.result;
    };
    reader.readAsDataURL(file);
};

joinBtn.onclick = async () => {
    if (usernameInput.value.trim()) {
        myProfile.username = usernameInput.value.trim();
        document.getElementById('local-username').textContent = myProfile.username;
    }
    loginOverlay.style.opacity = '0';
    setTimeout(() => loginOverlay.style.display = 'none', 500);
    await startAudio();
};

// --- Chat Logic ---
function openChat(userId) {
    activeChatId = userId;
    const profile = peers[userId].profile;
    chatWithName.textContent = profile.username;
    chatAvatar.style.backgroundImage = `url(${profile.pfp || ''})`;
    
    const card = document.getElementById(`card-${userId}`);
    if (card) card.classList.remove('has-message');
    
    renderMessages(userId);
    chatModal.style.display = 'flex';
    setTimeout(() => chatModal.style.opacity = '1', 10);
    chatInput.focus();
}

function closeChat() {
    chatModal.style.opacity = '0';
    setTimeout(() => {
        chatModal.style.display = 'none';
        activeChatId = null;
    }, 500);
}

function renderMessages(userId) {
    chatMessages.innerHTML = '';
    const history = chatHistory[userId] || [];
    history.forEach(msg => {
        const div = document.createElement('div');
        div.className = `message ${msg.sent ? 'sent' : 'received'}`;
        div.textContent = msg.text;
        chatMessages.appendChild(div);
    });
    chatMessages.scrollTop = chatMessages.scrollHeight;
}

function sendMessage() {
    const text = chatInput.value.trim();
    if (!text || !activeChatId) return;
    
    if (!chatHistory[activeChatId]) chatHistory[activeChatId] = [];
    chatHistory[activeChatId].push({ text, sent: true });
    
    socket.emit('text-message', { text, targetId: activeChatId });
    renderMessages(activeChatId);
    chatInput.value = '';
}

sendBtn.onclick = sendMessage;
chatInput.onkeydown = (e) => { if (e.key === 'Enter') sendMessage(); };
closeChatBtn.onclick = closeChat;

// --- WebRTC & Signaling ---
const configuration = {
    iceServers: [
        { urls: 'stun:stun.l.google.com:19302' },
        { urls: 'stun:stun1.l.google.com:19302' },
        { urls: 'stun:stun2.l.google.com:19302' },
        { urls: 'stun:stun3.l.google.com:19302' },
        { urls: 'stun:stun4.l.google.com:19302' },
    ],
    iceCandidatePoolSize: 10
};

function upgradeAudioQuality(sdp) {
    const lines = sdp.split('\r\n');
    let opusPayload = null;
    for (let line of lines) {
        if (line.includes('a=rtpmap:') && line.toLowerCase().includes('opus/48000')) {
            opusPayload = line.split(':')[1].split(' ')[0];
            break;
        }
    }
    if (opusPayload) {
        return lines.map(line => {
            if (line.startsWith(`a=fmtp:${opusPayload}`)) {
                return `a=fmtp:${opusPayload} minptime=10;useinbandfec=1;maxaveragebitrate=510000;stereo=1;sprop-stereo=1;cbr=1`;
            }
            return line;
        }).join('\r\n');
    }
    return sdp;
}

async function startAudio() {
    try {
        localStream = await navigator.mediaDevices.getUserMedia({ 
            audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true, channelCount: 2, sampleRate: 48000 } 
        });
        setupVisualizer(localStream, localVisualizer);
        statusIndicator.classList.remove('offline');
        statusIndicator.classList.add('online');
        statusLabel.textContent = 'Ready';
        socket.emit('join', { room: ROOM, profile: myProfile });
    } catch (err) { console.error(err); alert('Microphone access denied.'); }
}

function setupVisualizer(stream, canvas) {
    if (!audioContext) audioContext = new (window.AudioContext || window.webkitAudioContext)();
    const source = audioContext.createMediaStreamSource(stream);
    const analyser = audioContext.createAnalyser();
    analyser.fftSize = 256;
    source.connect(analyser);
    const bufferLength = analyser.frequencyBinCount;
    const dataArray = new Uint8Array(bufferLength);
    const ctx = canvas.getContext('2d');
    function draw() {
        requestAnimationFrame(draw);
        analyser.getByteFrequencyData(dataArray);
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        const barWidth = (canvas.width / bufferLength) * 2.5;
        let x = 0;
        for (let i = 0; i < bufferLength; i++) {
            const barHeight = (dataArray[i] / 255) * canvas.height;
            ctx.fillStyle = `rgba(99, 102, 241, ${dataArray[i]/255})`;
            ctx.fillRect(x, canvas.height - barHeight, barWidth, barHeight);
            x += barWidth + 1;
        }
    }
    draw();
}

function createPeerCard(userId, profile) {
    if (document.getElementById(`card-${userId}`)) return document.getElementById(`viz-${userId}`);
    const card = document.createElement('div');
    card.className = 'user-card';
    card.id = `card-${userId}`;
    card.style.cursor = 'pointer';
    card.onclick = () => openChat(userId);
    card.innerHTML = `
        <div class="user-info">
            <div class="avatar-circle small" style="background-image: url(${profile.pfp || ''})"></div>
            <h3>${profile.username || 'Friend'}</h3>
        </div>
        <canvas id="viz-${userId}"></canvas>
    `;
    grid.appendChild(card);
    return document.getElementById(`viz-${userId}`);
}

async function initPeerConnection(userId, profile, isInitiator = false) {
    if (peers[userId]) return peers[userId];
    const pc = new RTCPeerConnection(configuration);
    peers[userId] = pc;
    pc.profile = profile;
    pc.onicecandidate = (event) => { if (event.candidate) socket.emit('candidate', { candidate: event.candidate, targetId: userId }); };
    pc.ontrack = (event) => {
        const canvas = createPeerCard(userId, pc.profile);
        setupVisualizer(event.streams[0], canvas);
        const audio = new Audio(); audio.autoplay = true; audio.srcObject = event.streams[0];
    };
    if (localStream) localStream.getTracks().forEach(track => pc.addTrack(track, localStream));
    if (isInitiator) {
        const offer = await pc.createOffer(); offer.sdp = upgradeAudioQuality(offer.sdp);
        await pc.setLocalDescription(offer);
        socket.emit('offer', { sdp: offer, targetId: userId, profile: myProfile });
    }
    return pc;
}

function removePeer(userId) {
    if (peers[userId]) { peers[userId].close(); delete peers[userId]; }
    const card = document.getElementById(`card-${userId}`);
    if (card) card.remove();
    if (activeChatId === userId) closeChat();
}

// --- Signaling & Messaging Events ---
socket.on('current-users', (users) => { users.forEach(u => initPeerConnection(u.id, u.profile, true)); });
socket.on('user-joined', (data) => initPeerConnection(data.userId, data.profile, false));
socket.on('offer', async (data) => {
    const pc = await initPeerConnection(data.fromId, data.profile, false);
    await pc.setRemoteDescription(new RTCSessionDescription(data.sdp));
    const answer = await pc.createAnswer(); answer.sdp = upgradeAudioQuality(answer.sdp);
    await pc.setLocalDescription(answer);
    socket.emit('answer', { sdp: answer, targetId: data.fromId, profile: myProfile });
});
socket.on('answer', async (data) => {
    const pc = peers[data.fromId];
    if (pc) await pc.setRemoteDescription(new RTCSessionDescription(data.sdp));
});
socket.on('candidate', async (data) => {
    const pc = peers[data.fromId];
    if (pc && pc.remoteDescription) try { await pc.addIceCandidate(new RTCIceCandidate(data.candidate)); } catch (e) {}
});

socket.on('text-message', (data) => {
    const { text, fromId } = data;
    if (!chatHistory[fromId]) chatHistory[fromId] = [];
    chatHistory[fromId].push({ text, sent: false });
    
    if (activeChatId === fromId) {
        renderMessages(fromId);
    } else {
        const card = document.getElementById(`card-${fromId}`);
        if (card) card.classList.add('has-message');
    }
});

socket.on('user-left', (data) => removePeer(data.userId));
socket.on('connect', () => { joinBtn.disabled = false; });
