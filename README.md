# RipCord

**RipCord** is a premium, minimalist, and secure multi-user communication platform. Designed for high-fidelity voice and privacy-first text chat, it leverages WebRTC for peer-to-peer audio and the Web Crypto API for End-to-End Encryption (E2EE).

## Features

- **End-to-End Encrypted (E2EE) DMs**: Direct messages are secured using ECDH key exchange and AES-256-GCM encryption. Your messages are private by design.
- **Ultra-Fidelity Voice**: Optimized WebRTC mesh architecture with direct peer connections for crystal-clear, low-latency audio.
- **Minimalist Aesthetic**: A silky-smooth, modern UI with subtle glassmorphism, refined typography, and dark-mode by default.
- **Mobile Responsive**: Fully optimized for smartphones and tablets with a slide-out sidebar drawer and touch-friendly controls.
- **Live Visualizers**: Real-time audio frequency bars for both local and remote participants.
- **File Sharing**: Securely share images and files in text channels or private DMs.
- **No Account Required**: Jump in with a username and avatar (stored locally in your browser).

## Getting Started

### Prerequisites

- [Node.js](https://nodejs.org/) (v16+)
- [npm](https://www.npmjs.com/)

### Installation

1. Clone the repository:
   ```bash
   git clone <your-repo-url>
   cd RipCordV1
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Create a `.env` file (optional):
   ```env
   PORT=5050
   ```

### Running Locally

1. Start the development server:
   ```bash
   npm run dev
   ```

2. Open [http://localhost:5050](http://localhost:5050) in your browser.

### Cloudflare Tunnel Support

For external access without port forwarding:
```bash
cloudflared tunnel --url http://localhost:5050
```

## Technology Stack

- **Backend**: Node.js, Express, Socket.io (Modular Architecture)
- **Frontend**: Vanilla JS (ES Modules), HTML5, CSS3
- **Security**: Web Crypto API (ECDH, AES-GCM)
- **Real-Time**: WebRTC (Mesh Network)
- **State Management**: Reactive local state in the browser

## Project Structure

```text
RipCordV1/
├── public/             # Frontend assets
│   ├── js/             # Modular ES Modules (ui.js, audio.js, crypto.js, etc.)
│   ├── uploads/        # Stored file attachments
│   ├── index.html      # Main entry point
│   └── style.css       # Core design system
├── src/                # Backend source
│   ├── handlers/       # Socket.io event handlers (chat, user, voice)
│   ├── server.js       # Express server initialization
│   ├── socket.js       # Main socket routing
│   ├── store.js        # Server-side state & persistence
│   └── utils.js        # Helper functions
└── messages.json       # Persistent chat history
```

## Security & Privacy

- **E2EE Messaging**: Private DMs are encrypted in the browser. The server only relays encrypted packets and never sees your plaintext content.
- **P2P Audio**: Voice data flows directly between users' browsers via WebRTC, bypassing the server entirely.
- **Local Persistence**: User profiles and preferences are saved in `localStorage`, keeping you in control of your identity.
