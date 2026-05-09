const store = require('../store');

module.exports = (io, socket) => {
    socket.on('join', async (data) => {
        const roomName = data.room || 'main';
        const profile = data.profile || { username: 'Anonymous', pfp: null, userId: 'anon' };
        const userId = profile.userId || socket.id;
        
        socket.join(roomName);
        if (!store.rooms[roomName]) store.rooms[roomName] = [];
        
        // Ghost session fix: Disconnect old socket if it exists
        const oldSession = store.rooms[roomName].find(u => u.userId === userId);
        if (oldSession && oldSession.socketId !== socket.id) {
            const oldSocket = io.sockets.sockets.get(oldSession.socketId);
            if (oldSocket) oldSocket.disconnect(true);
        }

        store.rooms[roomName] = store.rooms[roomName].filter(u => u.userId !== userId);
        
        const publicKey = data.publicKey || store.users[userId]?.publicKey || null;

        store.rooms[roomName].push({ 
            socketId: socket.id, 
            userId: userId, 
            profile, 
            inVoice: false, 
            settings: { mute: false, deafen: false },
            publicKey
        });

        socket.emit('message-history', store.messageHistory);
        socket.emit('current-users', store.rooms[roomName]);

        // Persist user and send DM history
        await store.saveUser(userId, profile);
        const dms = store.getDirectMessages(userId);
        if (dms.length > 0) socket.emit('direct-message-history', dms);
        
        socket.to(roomName).emit('user-joined', { 
            socketId: socket.id, 
            userId: userId, 
            profile: profile, 
            inVoice: false, 
            settings: { mute: false, deafen: false },
            publicKey
        });
    });

    socket.on('user-settings-update', (data) => {
        const roomName = data.room || 'main';
        if (store.rooms[roomName]) {
            const user = store.rooms[roomName].find(u => u.socketId === socket.id);
            if (user) {
                user.settings = { ...user.settings, ...data.settings };
                io.to(roomName).emit('user-settings-update', { 
                    userId: user.userId, 
                    settings: user.settings 
                });
            }
        }
    });

    socket.on('public-key-update', async (data) => {
        const roomName = data.room || 'main';
        if (store.rooms[roomName]) {
            const user = store.rooms[roomName].find(u => u.socketId === socket.id);
            if (user) {
                user.publicKey = data.publicKey;
                await store.saveUser(user.userId, user.profile, data.publicKey);
                socket.to(roomName).emit('public-key-update', { 
                    userId: user.userId, 
                    publicKey: data.publicKey 
                });
            }
        }
    });

    socket.on('disconnect', () => {
        for (const roomName in store.rooms) {
            const user = store.rooms[roomName].find(u => u.socketId === socket.id);
            if (user) {
                store.rooms[roomName] = store.rooms[roomName].filter(u => u.socketId !== socket.id);
                socket.to(roomName).emit('user-left', { socketId: socket.id, userId: user.userId });
            }
        }
    });
};
