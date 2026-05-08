require('dotenv').config();
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const path = require('path');

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
    maxHttpBufferSize: 1e7, // Increase buffer for profile pictures (10MB)
    cors: {
        origin: "*",
        methods: ["GET", "POST"]
    }
});

const PORT = process.env.PORT || 5050;

app.use(express.static(path.join(__dirname, 'public')));

// Keep track of users in rooms: { roomName: [{ id, profile }] }
const rooms = {};

io.on('connection', (socket) => {
    console.log('A user connected:', socket.id);

    socket.on('join', (data) => {
        const roomName = data.room || 'main';
        const profile = data.profile || { username: 'Anonymous', pfp: null };
        
        socket.join(roomName);
        if (!rooms[roomName]) rooms[roomName] = [];
        
        // Tell the new user about existing users (id and profile)
        socket.emit('current-users', rooms[roomName]);
        
        // Add new user to the list
        rooms[roomName].push({ id: socket.id, profile });
        
        console.log(`User ${profile.username} (${socket.id}) joined room: ${roomName}`);
        
        // Notify others that a new user joined
        socket.to(roomName).emit('user-joined', { 
            userId: socket.id, 
            profile: profile 
        });
    });

    socket.on('offer', (data) => {
        socket.to(data.targetId).emit('offer', {
            sdp: data.sdp,
            fromId: socket.id,
            profile: data.profile
        });
    });

    socket.on('answer', (data) => {
        socket.to(data.targetId).emit('answer', {
            sdp: data.sdp,
            fromId: socket.id,
            profile: data.profile
        });
    });

    socket.on('candidate', (data) => {
        socket.to(data.targetId).emit('candidate', {
            candidate: data.candidate,
            fromId: socket.id
        });
    });

    socket.on('text-message', (data) => {
        console.log(`Text message from ${socket.id} to ${data.targetId}`);
        socket.to(data.targetId).emit('text-message', {
            text: data.text,
            fromId: socket.id
        });
    });

    socket.on('disconnect', () => {
        console.log('User disconnected:', socket.id);
        for (const roomName in rooms) {
            rooms[roomName] = rooms[roomName].filter(u => u.id !== socket.id);
            socket.to(roomName).emit('user-left', { userId: socket.id });
        }
    });
});

server.listen(PORT, () => {
    console.log(`--- RipCord Profiling Server Starting ---`);
    console.log(`Listening on: http://localhost:${PORT}`);
});
