const store = require('../store');

module.exports = (io, socket) => {
    socket.on('voice-state-update', (data) => {
        const roomName = data.room || 'main';
        const inVoice = !!data.inVoice;

        if (store.rooms[roomName]) {
            const user = store.rooms[roomName].find(u => u.socketId === socket.id);
            if (user) {
                user.inVoice = inVoice;
                io.to(roomName).emit('voice-state-update', { 
                    socketId: socket.id, 
                    userId: user.userId, 
                    inVoice, 
                    profile: user.profile 
                });
            }
        }
    });

    socket.on('offer', (data) => socket.to(data.targetId).emit('offer', { sdp: data.sdp, fromId: socket.id, profile: data.profile }));
    socket.on('answer', (data) => socket.to(data.targetId).emit('answer', { sdp: data.sdp, fromId: socket.id, profile: data.profile }));
    socket.on('candidate', (data) => socket.to(data.targetId).emit('candidate', { candidate: data.candidate, fromId: socket.id }));
};
