require('dotenv').config();
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const path = require('path');
const setupSocket = require('./socket');

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
    maxHttpBufferSize: 1e7, // 10MB
    cors: { origin: "*", methods: ["GET", "POST"] }
});

const PORT = process.env.PORT || 5050;

app.use(express.static(path.join(__dirname, '..', 'public')));

setupSocket(io);

server.listen(PORT, () => {
    console.log(`--- RipCord Profiling Server Starting ---`);
    console.log(`Listening on: http://localhost:${PORT}`);
});
