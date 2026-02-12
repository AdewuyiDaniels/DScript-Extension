// DScript Content Script - v8 (AI Summarization + Professional UI)

(function () {
  'use strict';

  const DSCRIPT_ID = 'dscript-root';
  let currentVideoId = null;
  let transcriptWithTimestamps = null;
  let transcriptRaw = null;
  let videoTitle = '';
  let trackLanguage = '';

  // ============================================================
  // 1. VIDEO DETECTION
  // ============================================================

  function getVideoId() {
    return new URLSearchParams(window.location.search).get('v');
  }

  let lastHref = location.href;
  const urlObserver = new MutationObserver(() => {
    if (location.href !== lastHref) {
      lastHref = location.href;
      handleNavigation();
    }
  });
  urlObserver.observe(document.body, { childList: true, subtree: true });
  document.addEventListener('yt-navigate-finish', handleNavigation);

  function handleNavigation() {
    const vid = getVideoId();
    if (vid && vid !== currentVideoId) {
      currentVideoId = vid;
      transcriptWithTimestamps = null;
      transcriptRaw = null;
      setTimeout(showPrompt, 2500);
    }
  }

  const initialVid = getVideoId();
  if (initialVid) {
    currentVideoId = initialVid;
    setTimeout(showPrompt, 3000);
  }

  // ============================================================
  // 2. UI — THE MODAL
  // ============================================================

  function removeExisting() {
    const el = document.getElementById(DSCRIPT_ID);
    if (el) el.remove();
  }

  function getVideoTitle() {
    const el = document.querySelector('h1.ytd-watch-metadata yt-formatted-string, h1.title yt-formatted-string, #title h1');
    return el ? el.textContent.trim() : 'Untitled Video';
  }

  function showPrompt() {
    removeExisting();
    videoTitle = getVideoTitle();

    const root = document.createElement('div');
    root.id = DSCRIPT_ID;
    root.innerHTML = `
      <div class="dscript-modal" id="dscript-modal">
        <div class="dscript-header">
          <div class="dscript-brand">
            <img src="${chrome.runtime.getURL('icons/icon32.png')}" class="dscript-logo" alt="">
            <span class="dscript-name">DScript</span>
            <span class="dscript-badge">AI</span>
          </div>
          <button class="dscript-close" id="dscript-close" title="Close">&times;</button>
        </div>
        <div class="dscript-hero" id="dscript-hero">
          <img src="${chrome.runtime.getURL('images/transcript.png')}" class="dscript-hero-img" alt="">
        </div>
        <div class="dscript-video-info">
          <p class="dscript-video-title">${escapeHtml(truncate(videoTitle, 55))}</p>
        </div>
        <div class="dscript-body" id="dscript-body">
          <p class="dscript-text" id="dscript-text">Ready to transcribe this video.</p>
        </div>
        <div class="dscript-meta" id="dscript-meta" style="display:none;"></div>
        <div class="dscript-footer" id="dscript-footer">
          <button class="dscript-btn dscript-btn-ghost" id="dscript-dismiss">Dismiss</button>
          <button class="dscript-btn dscript-btn-primary" id="dscript-transcribe">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" style="vertical-align:-2px;margin-right:5px;">
              <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8l-6-6zm-1 2l5 5h-5V4zM6 20V4h5v7h7v9H6z"/>
              <path d="M8 13h8v1.5H8zm0 3h5v1.5H8z"/>
            </svg>
            Transcribe
          </button>
        </div>
      </div>
    `;

    document.body.appendChild(root);
    document.getElementById('dscript-close').addEventListener('click', dismissModal);
    document.getElementById('dscript-dismiss').addEventListener('click', dismissModal);
    document.getElementById('dscript-transcribe').addEventListener('click', onTranscribeClick);
  }

  function dismissModal() {
    const modal = document.getElementById('dscript-modal');
    if (modal) {
      modal.classList.add('dscript-exit');
      setTimeout(removeExisting, 300);
    }
  }

  // ============================================================
  // 3. TRANSCRIPTION
  // ============================================================

  async function onTranscribeClick() {
    const textEl = document.getElementById('dscript-text');
    const footerEl = document.getElementById('dscript-footer');
    const metaEl = document.getElementById('dscript-meta');
    const heroEl = document.getElementById('dscript-hero');

    textEl.innerHTML = '<span class="dscript-spinner"></span> Fetching transcript...';
    footerEl.style.display = 'none';
    metaEl.style.display = 'none';

    try {
      const result = await getTranscriptWithFallbacks();
      transcriptWithTimestamps = result.withTimestamps;
      transcriptRaw = result.raw;

      const wordCount = transcriptRaw.split(/\s+/).length;

      // Save for popup
      chrome.storage.local.set({
        dscript_transcript: transcriptWithTimestamps,
        dscript_raw: transcriptRaw,
        dscript_title: videoTitle,
        dscript_language: trackLanguage,
        dscript_videoId: currentVideoId,
        dscript_wordCount: wordCount,
      });

      // Update hero image
      heroEl.innerHTML = `<img src="${chrome.runtime.getURL('images/summarize.png')}" class="dscript-hero-img" alt="">`;

      textEl.textContent = '✓ Transcript ready!';
      textEl.classList.add('dscript-success');

      metaEl.style.display = 'flex';
      metaEl.innerHTML = `
        <span class="dscript-meta-item">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor"><path d="M3 18h12v-2H3v2zM3 6v2h18V6H3zm0 7h18v-2H3v2z"/></svg>
          ${wordCount.toLocaleString()} words
        </span>
        <span class="dscript-meta-item">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor"><path d="M12.87 15.07l-2.54-2.51.03-.03A17.5 17.5 0 0014.07 6H17V4h-7V2H8v2H1v2h11.17C11.5 7.92 10.44 9.75 9 11.35 8.07 10.32 7.3 9.19 6.69 8h-2c.73 1.63 1.73 3.17 2.98 4.56l-5.09 5.02L4 19l5-5 3.11 3.11.76-2.04zM18.5 10h-2L12 22h2l1.12-3h4.75L21 22h2l-4.5-12zm-2.62 7l1.62-4.33L19.12 17h-3.24z"/></svg>
          ${trackLanguage || 'Auto'}
        </span>
      `;

      footerEl.style.display = 'grid';
      footerEl.className = 'dscript-footer dscript-footer-grid';
      footerEl.innerHTML = `
        <button class="dscript-btn dscript-btn-ghost" id="dscript-copy-raw">
          <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor" style="margin-right:4px;vertical-align:-1px;"><path d="M16 1H4a2 2 0 00-2 2v14h2V3h12V1zm3 4H8a2 2 0 00-2 2v14c0 1.1.9 2 2 2h11a2 2 0 002-2V7a2 2 0 00-2-2zm0 16H8V7h11v14z"/></svg>
          Text Only
        </button>
        <button class="dscript-btn dscript-btn-secondary" id="dscript-copy-ts">
          <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor" style="margin-right:4px;vertical-align:-1px;"><path d="M16 1H4a2 2 0 00-2 2v14h2V3h12V1zm3 4H8a2 2 0 00-2 2v14c0 1.1.9 2 2 2h11a2 2 0 002-2V7a2 2 0 00-2-2zm0 16H8V7h11v14z"/></svg>
          + Timestamps
        </button>
        <button class="dscript-btn dscript-btn-accent dscript-btn-full" id="dscript-summarize">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" style="margin-right:5px;vertical-align:-2px;">
            <path d="M19 3H5a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2V5a2 2 0 00-2-2zm0 16H5V5h14v14z"/>
            <path d="M12 17l-1.41-1.41L14.17 12l-3.58-3.59L12 7l5 5-5 5z"/>
          </svg>
          ✨ Summarize with AI
        </button>
      `;

      document.getElementById('dscript-copy-ts').addEventListener('click', () => copyText(transcriptWithTimestamps));
      document.getElementById('dscript-copy-raw').addEventListener('click', () => copyText(transcriptRaw));
      document.getElementById('dscript-summarize').addEventListener('click', onSummarizeClick);

    } catch (err) {
      console.error('DScript Error:', err);
      textEl.textContent = '⚠ ' + err.message;
      textEl.classList.add('dscript-error');
      footerEl.style.display = 'flex';
      footerEl.innerHTML = `<button class="dscript-btn dscript-btn-secondary dscript-btn-full" id="dscript-retry">Retry</button>`;
      document.getElementById('dscript-retry').addEventListener('click', onTranscribeClick);
    }
  }

  // ============================================================
  // 4. SUMMARIZATION
  // ============================================================

  async function onSummarizeClick() {
    const textEl = document.getElementById('dscript-text');
    const footerEl = document.getElementById('dscript-footer');
    const metaEl = document.getElementById('dscript-meta');

    // Check if API key is set
    const settings = await getStorageData(['dscript_api_key', 'dscript_ai_provider']);

    if (!settings.dscript_api_key) {
      // Show setup guide
      showApiKeySetup(textEl, footerEl, metaEl);
      return;
    }

    textEl.innerHTML = '<span class="dscript-spinner"></span> AI is summarizing...';
    footerEl.style.display = 'none';
    metaEl.style.display = 'none';

    try {
      const result = await sendMessage({
        action: 'summarize',
        transcript: transcriptRaw,
        provider: settings.dscript_ai_provider || 'gemini',
        apiKey: settings.dscript_api_key,
        videoTitle: videoTitle,
      });

      if (!result || !result.success) {
        throw new Error(result?.error || 'Summarization failed.');
      }

      // Save summary
      chrome.storage.local.set({ dscript_summary: result.summary });

      // Show summary in modal
      textEl.classList.remove('dscript-error');
      textEl.classList.add('dscript-success');
      textEl.textContent = '✨ Summary generated!';

      metaEl.style.display = 'none';

      // Show summary preview
      const bodyEl = document.getElementById('dscript-body');
      const summaryPreview = document.createElement('div');
      summaryPreview.className = 'dscript-summary-preview';
      summaryPreview.textContent = result.summary.substring(0, 200) + (result.summary.length > 200 ? '...' : '');
      bodyEl.appendChild(summaryPreview);

      footerEl.style.display = 'flex';
      footerEl.className = 'dscript-footer';
      footerEl.innerHTML = `
        <button class="dscript-btn dscript-btn-secondary" id="dscript-copy-summary">Copy Summary</button>
        <button class="dscript-btn dscript-btn-primary" id="dscript-view-full">View Full</button>
      `;

      document.getElementById('dscript-copy-summary').addEventListener('click', () => copyText(result.summary));
      document.getElementById('dscript-view-full').addEventListener('click', () => {
        // Open popup by telling user
        copyText(result.summary);
      });

    } catch (err) {
      textEl.textContent = '⚠ ' + err.message;
      textEl.classList.add('dscript-error');
      footerEl.style.display = 'flex';
      footerEl.className = 'dscript-footer';
      footerEl.innerHTML = `
        <button class="dscript-btn dscript-btn-ghost" id="dscript-back">Back</button>
        <button class="dscript-btn dscript-btn-secondary" id="dscript-setup-key">Setup API Key</button>
      `;
      document.getElementById('dscript-back').addEventListener('click', onTranscribeClick);
      document.getElementById('dscript-setup-key').addEventListener('click', () => {
        showApiKeySetup(textEl, footerEl, metaEl);
      });
    }
  }

  function showApiKeySetup(textEl, footerEl, metaEl) {
    const heroEl = document.getElementById('dscript-hero');
    heroEl.innerHTML = `<img src="${chrome.runtime.getURL('images/api_key.png')}" class="dscript-hero-img" alt="">`;

    textEl.classList.remove('dscript-success', 'dscript-error');
    textEl.textContent = 'Setup your AI key to unlock summarization.';
    metaEl.style.display = 'none';

    const bodyEl = document.getElementById('dscript-body');

    // Remove old setup forms
    const old = bodyEl.querySelector('.dscript-setup');
    if (old) old.remove();

    const setup = document.createElement('div');
    setup.className = 'dscript-setup';
    setup.innerHTML = `
      <div class="dscript-provider-select">
        <button class="dscript-provider-btn dscript-provider-active" data-provider="gemini">
          <span class="dscript-provider-icon">💎</span>
          Gemini <span class="dscript-free-tag">Free</span>
        </button>
        <button class="dscript-provider-btn" data-provider="openai">
          <span class="dscript-provider-icon">🤖</span>
          OpenAI
        </button>
      </div>
      <div class="dscript-guide" id="dscript-guide">
        <p class="dscript-guide-step">1. Go to <a href="https://aistudio.google.com/apikey" target="_blank" class="dscript-link">Google AI Studio</a></p>
        <p class="dscript-guide-step">2. Click <strong>"Create API Key"</strong></p>
        <p class="dscript-guide-step">3. Copy and paste it below ↓</p>
      </div>
      <div class="dscript-input-group">
        <input type="password" class="dscript-input" id="dscript-key-input" 
               placeholder="Paste your API key here..." autocomplete="off" spellcheck="false">
        <button class="dscript-input-toggle" id="dscript-toggle-key" title="Show/hide key">👁</button>
      </div>
    `;
    bodyEl.appendChild(setup);

    let selectedProvider = 'gemini';

    // Provider selection
    setup.querySelectorAll('.dscript-provider-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        setup.querySelectorAll('.dscript-provider-btn').forEach(b => b.classList.remove('dscript-provider-active'));
        btn.classList.add('dscript-provider-active');
        selectedProvider = btn.dataset.provider;

        const guide = document.getElementById('dscript-guide');
        if (selectedProvider === 'openai') {
          guide.innerHTML = `
            <p class="dscript-guide-step">1. Go to <a href="https://platform.openai.com/api-keys" target="_blank" class="dscript-link">OpenAI API Keys</a></p>
            <p class="dscript-guide-step">2. Click <strong>"Create new secret key"</strong></p>
            <p class="dscript-guide-step">3. Copy and paste it below ↓</p>
          `;
        } else {
          guide.innerHTML = `
            <p class="dscript-guide-step">1. Go to <a href="https://aistudio.google.com/apikey" target="_blank" class="dscript-link">Google AI Studio</a></p>
            <p class="dscript-guide-step">2. Click <strong>"Create API Key"</strong></p>
            <p class="dscript-guide-step">3. Copy and paste it below ↓</p>
          `;
        }
      });
    });

    // Toggle password visibility
    document.getElementById('dscript-toggle-key').addEventListener('click', () => {
      const input = document.getElementById('dscript-key-input');
      input.type = input.type === 'password' ? 'text' : 'password';
    });

    footerEl.style.display = 'flex';
    footerEl.className = 'dscript-footer';
    footerEl.innerHTML = `
      <button class="dscript-btn dscript-btn-ghost" id="dscript-setup-back">Back</button>
      <button class="dscript-btn dscript-btn-primary" id="dscript-save-key">Save & Summarize</button>
    `;

    document.getElementById('dscript-setup-back').addEventListener('click', onTranscribeClick);
    document.getElementById('dscript-save-key').addEventListener('click', async () => {
      const key = document.getElementById('dscript-key-input').value.trim();
      if (!key) {
        document.getElementById('dscript-key-input').style.borderColor = '#ff6b6b';
        return;
      }

      await chrome.storage.local.set({
        dscript_api_key: key,
        dscript_ai_provider: selectedProvider,
      });

      // Remove setup form
      const s = bodyEl.querySelector('.dscript-setup');
      if (s) s.remove();

      // Trigger summarization
      onSummarizeClick();
    });
  }

  // ============================================================
  // 5. CLIPBOARD
  // ============================================================

  async function copyText(text) {
    const textEl = document.getElementById('dscript-text');
    const footerEl = document.getElementById('dscript-footer');
    try {
      await navigator.clipboard.writeText(text);
    } catch (e) {
      try {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.style.cssText = 'position:fixed;left:-9999px;top:-9999px;';
        document.body.appendChild(ta);
        ta.focus(); ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
      } catch (e2) {
        textEl.textContent = '⚠ Could not copy.';
        textEl.classList.add('dscript-error');
        return;
      }
    }
    textEl.textContent = '✅ Copied to clipboard!';
    textEl.classList.remove('dscript-error');
    textEl.classList.add('dscript-success');
    footerEl.style.display = 'none';
    setTimeout(dismissModal, 2000);
  }

  // ============================================================
  // 6. DATA EXTRACTION
  // ============================================================

  async function getTranscriptWithFallbacks() {
    try { const r = await getTranscriptViaApi(); if (r && r.raw.length > 0) return r; } catch (e) { /* continue */ }
    try { const r = await getTranscriptViaDom(); if (r && r.raw.length > 0) return r; } catch (e) { /* continue */ }
    try { const r = await getTranscriptViaPageSource(); if (r && r.raw.length > 0) return r; } catch (e) { /* continue */ }
    throw new Error('No transcript available for this video.');
  }

  async function getTranscriptViaApi() {
    const videoId = getVideoId();
    const pageResult = await sendMessage({ action: 'fetchPage', url: `https://www.youtube.com/watch?v=${videoId}` });
    if (!pageResult?.success) throw new Error('Fetch failed.');
    const info = extractCaptionInfo(pageResult.data);
    if (!info) throw new Error('No captions.');
    trackLanguage = info.language;
    const xmlResult = await sendMessage({ action: 'fetchTranscript', url: info.url });
    if (!xmlResult?.success || !xmlResult.data || xmlResult.data.length === 0) throw new Error('Empty XML.');
    return parseTranscriptXml(xmlResult.data);
  }

  async function getTranscriptViaDom() {
    const selectors = [
      'ytd-video-description-transcript-section-renderer button',
      "button[aria-label*='transcript']", "button[aria-label*='Transcript']",
      "[aria-label*='Show transcript']",
    ];
    let btn = null;
    for (const s of selectors) { btn = document.querySelector(s); if (btn) break; }
    if (!btn) {
      const expand = document.querySelector('#expand, tp-yt-paper-button#expand');
      if (expand) { expand.click(); await sleep(800); }
      for (const s of selectors) { btn = document.querySelector(s); if (btn) break; }
    }
    if (!btn) throw new Error('No transcript button.');
    btn.click();
    await sleep(2000);
    let segments = document.querySelectorAll('ytd-transcript-segment-renderer');
    if (segments.length === 0) throw new Error('No segments.');
    const rawLines = [], tsLines = [];
    segments.forEach(seg => {
      const textEl = seg.querySelector("[class*='segment-text']") || seg.querySelector('yt-formatted-string');
      const tsEl = seg.querySelector("[class*='segment-timestamp']") || seg.querySelector('#timestamp');
      const text = textEl ? textEl.textContent.trim() : '';
      const ts = tsEl ? tsEl.textContent.trim() : '';
      if (text) { rawLines.push(text); tsLines.push(ts ? `[${ts}] ${text}` : text); }
    });
    const close = document.querySelector('ytd-engagement-panel-section-list-renderer[target-id="engagement-panel-searchable-transcript"] #visibility-button button');
    if (close) close.click();
    trackLanguage = 'Auto';
    return { withTimestamps: tsLines.join('\n'), raw: rawLines.join(' ') };
  }

  async function getTranscriptViaPageSource() {
    const response = await fetch(window.location.href);
    const html = await response.text();
    const info = extractCaptionInfo(html);
    if (!info) throw new Error('No captions.');
    trackLanguage = info.language;
    const xmlResp = await fetch(info.url);
    const xmlText = await xmlResp.text();
    if (!xmlText || xmlText.length === 0) throw new Error('Empty XML.');
    return parseTranscriptXml(xmlText);
  }

  // ============================================================
  // 7. HELPERS
  // ============================================================

  function extractCaptionInfo(html) {
    const match = html.match(/"captionTracks":\s*(\[.*?\])/);
    if (!match) return null;
    try {
      const tracks = JSON.parse(match[1]);
      if (!tracks?.length) return null;
      let sel = tracks.find(t => t.languageCode === 'en' && t.kind !== 'asr') ||
        tracks.find(t => t.languageCode === 'en') || tracks[0];
      return sel?.baseUrl ? { url: sel.baseUrl, language: sel.name?.simpleText || sel.languageCode } : null;
    } catch (e) { return null; }
  }

  function parseTranscriptXml(xmlString) {
    const doc = new DOMParser().parseFromString(xmlString, 'text/xml');
    const nodes = doc.querySelectorAll('text');
    if (nodes.length === 0) throw new Error('No text in XML.');
    const rawLines = [], tsLines = [];
    nodes.forEach(node => {
      let text = (node.textContent || '').replace(/\s+/g, ' ').trim();
      text = decodeEntities(text);
      if (!text) return;
      const sec = parseFloat(node.getAttribute('start') || '0');
      rawLines.push(text);
      tsLines.push(`[${formatTime(sec)}] ${text}`);
    });
    return { withTimestamps: tsLines.join('\n'), raw: rawLines.join(' ') };
  }

  function formatTime(s) {
    const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = Math.floor(s % 60);
    return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}` : `${m}:${String(sec).padStart(2, '0')}`;
  }

  function decodeEntities(str) { const ta = document.createElement('textarea'); ta.innerHTML = str; return ta.value; }
  function escapeHtml(str) { const d = document.createElement('div'); d.textContent = str; return d.innerHTML; }
  function truncate(str, len) { return str.length > len ? str.substring(0, len) + '...' : str; }
  function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }

  function getStorageData(keys) {
    return new Promise(resolve => chrome.storage.local.get(keys, resolve));
  }

  function sendMessage(message) {
    return new Promise((resolve, reject) => {
      try {
        chrome.runtime.sendMessage(message, r => {
          if (chrome.runtime.lastError) reject(new Error(chrome.runtime.lastError.message));
          else resolve(r);
        });
      } catch (e) { reject(e); }
    });
  }

})();
