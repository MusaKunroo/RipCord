const path = require('path');
const fs = require('fs');
const store = require('../store');

module.exports = (io, socket) => {
    socket.on('direct-message', (data) => {
        // data = { toUserId, ciphertext, iv, salt, file, encryptedFile }
        const roomName = data.room || 'main';
        if (store.rooms[roomName]) {
            const recipient = store.rooms[roomName].find(u => u.userId === data.toUserId);
            const sender = store.rooms[roomName].find(u => u.socketId === socket.id);
            if (recipient && sender) {
                const dm = store.saveDirectMessage(sender.userId, data.toUserId, {
                    ciphertext: data.ciphertext || null,
                    iv: data.iv || null,
                    text: data.text || null,
                    file: data.file || null,
                    encryptedFile: data.encryptedFile || null
                });

                io.to(recipient.socketId).emit('direct-message', dm);
            } else if (sender) {
                // Save for offline recipient
                store.saveDirectMessage(sender.userId, data.toUserId, {
                    ciphertext: data.ciphertext || null,
                    iv: data.iv || null,
                    text: data.text || null,
                    file: data.file || null,
                    encryptedFile: data.encryptedFile || null
                });
            }
        }
    });

    socket.on('room-message', (data) => {
        const roomName = data.room || 'main';
        const newMessage = {
            text: data.text,
            fromUserId: data.profile.userId,
            profile: data.profile,
            timestamp: Date.now(),
            file: null
        };

        if (data.file && data.file.data) {
            try {
                const fileName = `${Date.now()}_${data.file.name.replace(/\s+/g, '_')}`;
                const filePath = path.join(store.getUPLOADS_DIR(), fileName);
                const base64Data = data.file.data.split(';base64,').pop();
                fs.writeFileSync(filePath, base64Data, { encoding: 'base64' });
                newMessage.file = { name: data.file.name, size: data.file.size, type: data.file.type, url: `/uploads/${fileName}` };
            } catch (err) { console.error("Error saving file:", err); }
        }

        store.saveMessage(newMessage);
        io.to(roomName).emit('room-message', newMessage);
    });
};
