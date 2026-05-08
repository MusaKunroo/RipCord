# RipCord 🎙️

**RipCord** is a high-fidelity, multi-user voice and text chat application designed for crystal-clear communication. It uses WebRTC for direct peer-to-peer audio and Node.js for real-time signaling.

## ✨ Features

- **Ultra-Fidelity Audio**: Optimized WebRTC settings forcing Opus codec to **510kbps** (max) and enabling stereo for studio-quality sound.
- **Multi-User Mesh Network**: Connect directly with multiple friends simultaneously.
- **Private Text Chat**: Click on any participant's card to start a private messaging session.
- **User Profiles**: Set your username and upload a custom avatar (automatically optimized for speed).
- **Premium UI**: Sleek, glassmorphic design with real-time audio visualizers and animated background elements.
- **Cloudflare Optimized**: Built to work seamlessly with `cloudflared` tunnels for easy exposure without port forwarding.

## 🚀 Getting Started

### Prerequisites

- [Node.js](https://nodejs.org/) (v16+)
- [Cloudflared](https://developers.cloudflare.com/cloudflare-one/connections/connect-apps/install-and-setup/installation/) (for external access)

### Installation

1. Clone the repository:
   ```bash
   git clone <your-repo-url>
   cd RipCord
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Create a `.env` file:
   ```env
   PORT=5050
   SECRET_KEY=your_secret_key
   ```

### Running Locally

1. Start the signaling server:
   ```bash
   node server.js
   ```

2. Open [http://localhost:5050](http://localhost:5050) in your browser.

### Exposing to the Internet (Cloudflare Tunnel)

1. Ensure the server is running on port 5050.
2. In a new terminal, run:
   ```bash
   cloudflared tunnel --url http://localhost:5050
   ```
3. Share the generated `trycloudflare.com` link with your friends!

## 🛠️ Technology Stack

- **Backend**: Node.js, Express, Socket.io
- **Frontend**: Vanilla JS, HTML5, CSS3 (Glassmorphism)
- **Real-Time**: WebRTC (Mesh Architecture)
- **Deployment**: Cloudflare Tunnels

## 🔒 Security & Privacy

- **Peer-to-Peer**: Audio data flows directly between users' browsers and is never stored on the server.
- **Local Profile Processing**: Images are resized and compressed locally in the browser before being shared.


