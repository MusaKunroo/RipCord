import { state } from './state.js';
import { dom, updateLoungePreview } from './ui.js';

const ICE_SERVERS = [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' }
];

export async function startAudio(socket) {
    try {
        state.localStream = await navigator.mediaDevices.getUserMedia({ audio: true });
        setupVisualizer(state.localStream, dom.localVisualizer);
        state.isVoiceConnected = true;
        state.localStream.getAudioTracks().forEach(track => track.enabled = !state.isMuted);
    } catch (err) {
        console.error('Failed to get microphone:', err);
        alert('Microphone access is required for voice chat.');
    }
}

export function createPeerConnection(socket, targetSocketId, userId) {
    // Don't create duplicates
    if (state.peerConnections[targetSocketId]) {
        state.peerConnections[targetSocketId].close();
    }

    const pc = new RTCPeerConnection({ iceServers: ICE_SERVERS });

    // Add local audio tracks to the connection
    if (state.localStream) {
        state.localStream.getTracks().forEach(track => {
            pc.addTrack(track, state.localStream);
        });
    }

    // When we receive remote audio, create an <audio> element and set up visualizer
    pc.ontrack = (event) => {
        const remoteStream = event.streams[0];
        if (!remoteStream) return;

        // Remove old audio element if it exists
        if (state.remoteAudios[targetSocketId]) {
            state.remoteAudios[targetSocketId].srcObject = null;
            state.remoteAudios[targetSocketId].remove();
        }

        const audio = document.createElement('audio');
        audio.srcObject = remoteStream;
        audio.autoplay = true;
        audio.muted = state.isDeafened;
        audio.style.display = 'none';
        document.body.appendChild(audio);
        state.remoteAudios[targetSocketId] = audio;

        // Wire up the visualizer for this remote user's canvas
        if (userId) {
            const canvas = document.getElementById(`viz-${userId}`);
            if (canvas) {
                setupVisualizer(remoteStream, canvas);
            }
        }
    };

    // Relay ICE candidates to the remote peer via server
    pc.onicecandidate = (event) => {
        if (event.candidate) {
            socket.emit('candidate', {
                targetId: targetSocketId,
                candidate: event.candidate
            });
        }
    };

    pc.onconnectionstatechange = () => {
        if (pc.connectionState === 'failed' || pc.connectionState === 'disconnected') {
            cleanupPeer(targetSocketId);
        }
    };

    state.peerConnections[targetSocketId] = pc;
    return pc;
}

export async function initiateCall(socket, targetSocketId, userId) {
    const pc = createPeerConnection(socket, targetSocketId, userId);
    try {
        const offer = await pc.createOffer();
        await pc.setLocalDescription(offer);
        socket.emit('offer', {
            targetId: targetSocketId,
            sdp: offer,
            profile: state.myProfile
        });
    } catch (err) {
        console.error('Failed to create offer:', err);
    }
}

export async function handleOffer(socket, data) {
    // Look up the userId from the fromId (socketId)
    const userId = findUserIdBySocketId(data.fromId);
    const pc = createPeerConnection(socket, data.fromId, userId);
    try {
        await pc.setRemoteDescription(new RTCSessionDescription(data.sdp));
        const answer = await pc.createAnswer();
        await pc.setLocalDescription(answer);
        socket.emit('answer', {
            targetId: data.fromId,
            sdp: answer,
            profile: state.myProfile
        });
    } catch (err) {
        console.error('Failed to handle offer:', err);
    }
}

export async function handleAnswer(data) {
    const pc = state.peerConnections[data.fromId];
    if (pc) {
        try {
            await pc.setRemoteDescription(new RTCSessionDescription(data.sdp));
        } catch (err) {
            console.error('Failed to set remote description:', err);
        }
    }
}

export async function handleCandidate(data) {
    const pc = state.peerConnections[data.fromId];
    if (pc) {
        try {
            await pc.addIceCandidate(new RTCIceCandidate(data.candidate));
        } catch (err) {
            console.error('Failed to add ICE candidate:', err);
        }
    }
}

function findUserIdBySocketId(socketId) {
    for (const [userId, user] of Object.entries(state.knownUsers)) {
        if (user.socketId === socketId) return userId;
    }
    return null;
}

function cleanupPeer(socketId) {
    if (state.peerConnections[socketId]) {
        state.peerConnections[socketId].close();
        delete state.peerConnections[socketId];
    }
    if (state.remoteAudios[socketId]) {
        state.remoteAudios[socketId].srcObject = null;
        state.remoteAudios[socketId].remove();
        delete state.remoteAudios[socketId];
    }
}

export function disconnectVoice(socket) {
    if (!state.isVoiceConnected) return;
    state.isVoiceConnected = false;

    // Tear down all peer connections
    Object.keys(state.peerConnections).forEach(id => cleanupPeer(id));

    // Stop local media
    if (state.localStream) {
        state.localStream.getTracks().forEach(t => t.stop());
        state.localStream = null;
    }

    // Remove local card from voice view
    const localCard = document.getElementById('local-card');
    if (localCard) localCard.remove();
    
    // Clear local visualizer
    const localViz = document.getElementById('local-visualizer');
    if (localViz) {
        const ctx = localViz.getContext('2d');
        ctx.clearRect(0, 0, localViz.width, localViz.height);
    }

    dom.voiceStatusBar.style.display = 'none';
    socket.emit('voice-state-update', { room: state.ROOM, inVoice: false });
    updateLoungePreview();
}

export function setDeafenState(deafened) {
    Object.values(state.remoteAudios).forEach(audio => {
        audio.muted = deafened;
    });
}

export function setupVisualizer(stream, canvas) {
    if (!canvas) return;
    if (!state.audioContext) state.audioContext = new (window.AudioContext || window.webkitAudioContext)();
    const source = state.audioContext.createMediaStreamSource(stream);
    const analyser = state.audioContext.createAnalyser();
    analyser.fftSize = 128;
    source.connect(analyser);
    const bufferLength = analyser.frequencyBinCount;
    const dataArray = new Uint8Array(bufferLength);
    const ctx = canvas.getContext('2d');
    function draw() {
        if (!document.getElementById(canvas.id)) return;
        requestAnimationFrame(draw);
        analyser.getByteFrequencyData(dataArray);
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        const barWidth = (canvas.width / bufferLength) * 2.5;
        let x = 0;
        for (let i = 0; i < bufferLength; i++) {
            const barHeight = (dataArray[i] / 255) * canvas.height;
            ctx.fillStyle = `rgba(99, 102, 241, ${dataArray[i]/255})`;
            ctx.fillRect(x, canvas.height - barHeight, barWidth, barHeight);
            x += barWidth + 2;
        }
    }
    draw();
}
