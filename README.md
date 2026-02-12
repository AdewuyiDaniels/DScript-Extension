<p align="center">
  <img src="icons/icon128.png" width="100" alt="DScript Logo">
</p>

<h1 align="center">DScript</h1>

<p align="center">
  <strong>Instantly transcribe & summarize any YouTube video — right from your browser.</strong>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Manifest-V3-blue?style=flat-square" alt="Manifest V3">
  <img src="https://img.shields.io/badge/Chrome-Supported-green?style=flat-square&logo=google-chrome&logoColor=white" alt="Chrome">
  <img src="https://img.shields.io/badge/Edge-Supported-blue?style=flat-square&logo=microsoft-edge&logoColor=white" alt="Edge">
  <img src="https://img.shields.io/badge/Brave-Supported-orange?style=flat-square&logo=brave&logoColor=white" alt="Brave">
  <img src="https://img.shields.io/badge/License-MIT-yellow?style=flat-square" alt="License">
</p>

---

## ✨ Features

| Feature | Description |
|---|---|
| 🎙️ **One-Click Transcription** | Automatically detects YouTube videos and offers to transcribe them instantly |
| ⏱️ **Timestamps** | Every line includes `[MM:SS]` timestamps for easy reference |
| 🤖 **AI Summarization** | Summarize transcripts using **Google Gemini (Free)** or **OpenAI GPT-4o Mini** |
| 📋 **Smart Clipboard** | Copy transcript with or without timestamps — dual clipboard with fallback |
| 🎨 **Native YouTube UI** | Dark mode design that blends seamlessly with YouTube's interface |
| 🔑 **Bring Your Own Key** | Guided API key setup with step-by-step instructions |
| 🌐 **Cross-Browser** | Works on Chrome, Edge, Brave, and all Chromium-based browsers |
| 🚀 **Zero Playback** | Fetches transcripts without playing the video — instant results |

---

## 📸 Screenshots

### In-Page Modal
When you visit a YouTube video, DScript appears automatically:

> **Transcribe → Copy or Summarize → Done.**

### Popup Viewer (Click Extension Icon)
Full transcript viewer with 3 tabs:
- 📄 **Transcript** — Scrollable text with styled timestamps
- ✨ **AI Summary** — One-click intelligent summary
- ⚙️ **Settings** — API key management with provider selection

---

## 🚀 Installation

### From Source (Developer Mode)

1. **Clone this repository:**
   ```bash
   git clone https://github.com/AdewuyiDaniels/DScript-Extension.git
   ```

2. **Open your browser's extension page:**
   - Chrome: `chrome://extensions/`
   - Edge: `edge://extensions/`
   - Brave: `brave://extensions/`

3. **Enable Developer Mode** (toggle in top-right)

4. **Click "Load unpacked"** and select the cloned folder

5. **Navigate to any YouTube video** — DScript will appear automatically!

### From Release (ZIP)

1. Download the latest release ZIP from [Releases](https://github.com/AdewuyiDaniels/DScript-Extension/releases)
2. Extract and load as unpacked extension

---

## 🤖 AI Summarization Setup

DScript supports AI-powered summaries using your own API key. Your key is stored locally and never leaves your browser.

### Google Gemini (Recommended — Free)

1. Go to [Google AI Studio](https://aistudio.google.com/apikey)
2. Click **"Create API Key"**
3. Copy the key
4. Open DScript popup → ⚙️ Settings → Paste & Save

### OpenAI

1. Go to [OpenAI API Keys](https://platform.openai.com/api-keys)
2. Click **"Create new secret key"**
3. Copy the key
4. Open DScript popup → ⚙️ Settings → Select OpenAI → Paste & Save

---

## 🏗️ Architecture

```
DScript/
├── manifest.json        # Manifest V3 configuration
├── background.js        # Service worker (network requests + AI calls)
├── content.js           # Content script (UI + transcript extraction)
├── styles.css           # In-page modal styles
├── popup.html           # Extension popup (transcript viewer)
├── popup.js             # Popup logic (tabs, copy, settings)
├── icons/               # Extension icons (16, 32, 48, 128px)
│   ├── icon16.png
│   ├── icon32.png
│   ├── icon48.png
│   └── icon128.png
└── images/              # UI illustrations
    ├── transcript.png
    ├── summarize.png
    └── api_key.png
```

### How It Works

1. **Content Script** detects YouTube video pages via URL matching
2. **Injects a floating modal** offering transcription
3. On click, it extracts caption track URLs from `ytInitialPlayerResponse`
4. **Sends the URL to the Background Service Worker** for fetching (bypasses CORS)
5. Parses the XML transcript into timestamped plain text
6. For AI summaries, sends transcript to **Gemini/OpenAI** via the service worker
7. All data is cached in `chrome.storage.local` for the popup viewer

### Extraction Fallback Chain

DScript uses a **three-method fallback** to ensure maximum reliability:

1. **API Method** — Fetches via background service worker (fastest)
2. **DOM Method** — Clicks YouTube's native transcript button and scrapes segments
3. **Page Source Method** — Direct same-origin fetch of page HTML

---

## 🔒 Privacy & Security

- **No data collection** — DScript does not send any data to external servers (except your chosen AI provider for summaries)
- **API keys stay local** — Stored in `chrome.storage.local`, never transmitted
- **Minimal permissions** — Only requests what's needed: `activeTab`, `clipboardWrite`, `storage`
- **Open source** — Full code transparency

---

## 🛠️ Tech Stack

- **Manifest V3** — Latest Chrome extension standard
- **Vanilla JavaScript** — No frameworks, no build step
- **Inter Font** — Premium typography
- **Chrome APIs** — `chrome.runtime`, `chrome.storage`, `chrome.runtime.sendMessage`

---

## 📄 License

MIT License — see [LICENSE](LICENSE) for details.

---

## 👤 Author

**Adewuyi Abayomi Daniel**

---

<p align="center">
  <sub>If you find DScript useful, consider giving it a ⭐ on GitHub!</sub>
</p>
