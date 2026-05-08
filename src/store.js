const path = require('path');
const fs = require('fs');

const UPLOADS_DIR = path.join(__dirname, '..', 'public', 'uploads');
const MESSAGES_FILE = path.join(__dirname, '..', 'messages.json');

if (!fs.existsSync(UPLOADS_DIR)) fs.mkdirSync(UPLOADS_DIR, { recursive: true });
if (!fs.existsSync(MESSAGES_FILE)) fs.writeFileSync(MESSAGES_FILE, JSON.stringify([]));

const store = {
    messageHistory: JSON.parse(fs.readFileSync(MESSAGES_FILE, 'utf8')),
    // rooms = { roomName: [{ socketId, userId, profile, inVoice, settings: { mute, deafen }, publicKey }] }
    rooms: {},

    saveMessage: (message) => {
        store.messageHistory.push(message);
        if (store.messageHistory.length > 1000) store.messageHistory.shift();
        fs.writeFileSync(MESSAGES_FILE, JSON.stringify(store.messageHistory, null, 2));
    },

    getUPLOADS_DIR: () => UPLOADS_DIR
};

module.exports = store;
