# 🤖 YAB - Your Personal AI Agent

<p align="center">
  <img src="assets/yab-logo.png" alt="YAB Logo" width="200"/>
</p>

<p align="center">
  <strong>A productivity assistant and communication hub powered by Anthropic Claude</strong>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Platform-iOS%20%7C%20Android-green" alt="Platform"/>
  <img src="https://img.shields.io/badge/AI-Anthropic%20Claude-red" alt="AI"/>
  <img src="https://img.shields.io/badge/License-MIT-white" alt="License"/>
</p>

---

## Overview

YAB is a personal AI agent mobile app that combines productivity assistance with a unified communication hub. Built with React Native/Expo, it provides a seamless experience across iOS and Android devices.

## Features

### 🎯 Productivity Assistant
- **Calendar Management** - View, create, and modify events
- **Email Management** - Read, compose, and organize emails
- **Task/Todo Lists** - Create, track, and manage tasks
- **Note-taking** - Capture and retrieve information
- **Reminders & Notifications** - Proactive alerts and reminders

### 💬 Communication Hub
- **WhatsApp** integration
- **Telegram** integration
- **Slack** integration
- **Discord** integration

### 🧠 Intelligent Features
- **Persistent Memory** - Remembers past conversations and learns your preferences
- **Proactive Notifications** - User-configurable proactive messaging
- **Voice Support** - Basic voice input/output capabilities
- **Hybrid Chat Interface** - Chat bubbles with expandable cards for rich content

### 🎨 Design
- **Mexican Flag Color Scheme** - Green, White, and Red
- **System Adaptive Theme** - Follows device light/dark settings
- **Modern UI/UX** - Clean, intuitive interface

## Tech Stack

| Component | Technology |
|-----------|------------|
| Frontend | React Native / Expo |
| AI | Anthropic Claude API |
| Backend | Node.js with Express |
| Database | MySQL/TiDB |
| Auth | OAuth (Google, Apple) + Email/Password |
| Hosting | Hybrid (Cloud + Self-hosted option) |

## Getting Started

### Prerequisites
- Node.js >= 18
- Expo CLI
- iOS Simulator (macOS) or Android Emulator

### Installation

```bash
# Clone the repository
git clone https://github.com/Greenpic369/yab-personal-agent.git
cd yab-personal-agent

# Install dependencies
pnpm install

# Start the development server
pnpm start
```

### Environment Variables

Create a `.env` file in the root directory:

```env
ANTHROPIC_API_KEY=your_api_key_here
DATABASE_URL=your_database_url
```

## Project Structure

```
yab-personal-agent/
├── apps/
│   └── mobile/          # Expo mobile app
├── packages/
│   └── api/             # Backend API
├── docs/                # Documentation
└── assets/              # Images and assets
```

## Roadmap

- [x] Project setup and architecture
- [ ] Authentication system
- [ ] Core AI chat interface
- [ ] Productivity features
- [ ] Messaging integrations
- [ ] Persistent memory
- [ ] Voice capabilities
- [ ] Beta release

## Contributing

Contributions are welcome! Please read our contributing guidelines before submitting PRs.

## License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

---

<p align="center">
  Made with 🇲🇽 colors
</p>
