const path = require('path');
const fs = require('fs');

const UPLOADS_DIR = path.join(__dirname, '..', 'public', 'uploads');
const MESSAGES_FILE = path.join(__dirname, '..', 'messages.json');
const USERS_FILE = path.join(__dirname, '..', 'users.json');
const DMS_FILE = path.join(__dirname, '..', 'dms.json');

if (!fs.existsSync(UPLOADS_DIR)) fs.mkdirSync(UPLOADS_DIR, { recursive: true });
if (!fs.existsSync(MESSAGES_FILE)) fs.writeFileSync(MESSAGES_FILE, JSON.stringify([]));
if (!fs.existsSync(USERS_FILE)) fs.writeFileSync(USERS_FILE, JSON.stringify({}));
if (!fs.existsSync(DMS_FILE)) fs.writeFileSync(DMS_FILE, JSON.stringify({}));

const store = {
    messageHistory: JSON.parse(fs.readFileSync(MESSAGES_FILE, 'utf8')),
    // users = { userId: { profile, publicKey } }
    users: JSON.parse(fs.readFileSync(USERS_FILE, 'utf8')),
    // dms = { userId: [messages] }
    directMessages: JSON.parse(fs.readFileSync(DMS_FILE, 'utf8')),
    
    // rooms = { roomName: [{ socketId, userId, profile, inVoice, settings: { mute, deafen }, publicKey }] }
    rooms: {},

    saveMessage: async (message) => {
        store.messageHistory.push(message);
        if (store.messageHistory.length > 1000) store.messageHistory.shift();
        try {
            await fs.promises.writeFile(MESSAGES_FILE, JSON.stringify(store.messageHistory, null, 2));
        } catch (err) {
            console.error("Error saving message history:", err);
        }
    },

    saveUser: async (userId, profile, publicKey) => {
        store.users[userId] = { profile, publicKey: publicKey || store.users[userId]?.publicKey || null };
        try {
            await fs.promises.writeFile(USERS_FILE, JSON.stringify(store.users, null, 2));
        } catch (err) {
            console.error("Error saving user:", err);
        }
    },

    saveDirectMessage: async (fromUserId, toUserId, data) => {
        if (!store.directMessages[toUserId]) store.directMessages[toUserId] = [];
        if (!store.directMessages[fromUserId]) store.directMessages[fromUserId] = [];
        
        const dm = { ...data, fromUserId, toUserId, timestamp: Date.now() };
        
        store.directMessages[toUserId].push(dm);
        store.directMessages[fromUserId].push(dm);
        
        try {
            await fs.promises.writeFile(DMS_FILE, JSON.stringify(store.directMessages, null, 2));
        } catch (err) {
            console.error("Error saving DM:", err);
        }
        return dm;
    },

    getDirectMessages: (userId) => {
        return store.directMessages[userId] || [];
    },

    getUPLOADS_DIR: () => UPLOADS_DIR
};

module.exports = store;
