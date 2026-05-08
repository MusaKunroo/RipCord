const registerUserHandlers = require('./handlers/userHandler');
const registerVoiceHandlers = require('./handlers/voiceHandler');
const registerChatHandlers = require('./handlers/chatHandler');

module.exports = (io) => {
    io.on('connection', (socket) => {
        console.log('A user connected:', socket.id);
        
        registerUserHandlers(io, socket);
        registerVoiceHandlers(io, socket);
        registerChatHandlers(io, socket);
    });
};
