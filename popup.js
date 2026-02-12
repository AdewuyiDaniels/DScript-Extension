// DScript Popup v2 - Transcript Viewer + AI Summary + Settings

document.addEventListener('DOMContentLoaded', () => {

    // ---- TAB NAVIGATION ----
    const tabs = document.querySelectorAll('.tab');
    const panels = document.querySelectorAll('.tab-panel');

    tabs.forEach(tab => {
        tab.addEventListener('click', () => {
            tabs.forEach(t => t.classList.remove('active'));
            panels.forEach(p => p.classList.remove('active'));
            tab.classList.add('active');
            document.getElementById(`panel-${tab.dataset.tab}`).classList.add('active');
        });
    });

    // ---- TOAST ----
    function showToast(msg = '✅ Copied!') {
        const toast = document.getElementById('toast');
        toast.textContent = msg;
        toast.classList.add('show');
        setTimeout(() => toast.classList.remove('show'), 1500);
    }

    function escapeHtml(str) {
        const d = document.createElement('div');
        d.textContent = str;
        return d.innerHTML;
    }

    function copyToClipboard(text) {
        navigator.clipboard.writeText(text).then(() => showToast()).catch(() => {
            const ta = document.createElement('textarea');
            ta.value = text;
            ta.style.cssText = 'position:fixed;left:-9999px;';
            document.body.appendChild(ta);
            ta.select();
            document.execCommand('copy');
            document.body.removeChild(ta);
            showToast();
        });
    }

    // ---- LOAD TRANSCRIPT ----
    chrome.storage.local.get([
        'dscript_transcript', 'dscript_raw', 'dscript_title',
        'dscript_language', 'dscript_wordCount', 'dscript_summary'
    ], (data) => {
        // Transcript tab
        if (data.dscript_transcript && data.dscript_raw) {
            document.getElementById('transcript-empty').style.display = 'none';
            document.getElementById('transcript-content').style.display = 'block';

            document.getElementById('t-title').textContent = data.dscript_title || 'Untitled Video';
            document.getElementById('t-words').textContent = `${(data.dscript_wordCount || 0).toLocaleString()} words`;
            document.getElementById('t-lang').textContent = data.dscript_language || 'Unknown';

            // Render transcript with styled timestamps
            const lines = data.dscript_transcript.split('\n');
            let html = '';
            lines.forEach(line => {
                const m = line.match(/^\[(.+?)\]\s*(.*)/);
                if (m) {
                    html += `<span class="ts">[${escapeHtml(m[1])}]</span>${escapeHtml(m[2])}\n`;
                } else {
                    html += escapeHtml(line) + '\n';
                }
            });
            document.getElementById('t-box').innerHTML = html;

            document.getElementById('t-copy-ts').addEventListener('click', () => copyToClipboard(data.dscript_transcript));
            document.getElementById('t-copy-raw').addEventListener('click', () => copyToClipboard(data.dscript_raw));
        }

        // Summary tab
        if (data.dscript_summary) {
            document.getElementById('summary-empty').style.display = 'none';
            document.getElementById('summary-content').style.display = 'block';

            document.getElementById('s-title').textContent = data.dscript_title || 'Untitled Video';
            document.getElementById('s-box').textContent = data.dscript_summary;

            document.getElementById('s-copy').addEventListener('click', () => copyToClipboard(data.dscript_summary));
        }
    });

    // ---- SETTINGS ----
    let selectedProvider = 'gemini';

    chrome.storage.local.get(['dscript_api_key', 'dscript_ai_provider'], (data) => {
        if (data.dscript_ai_provider) {
            selectedProvider = data.dscript_ai_provider;
            updateProviderUI();
        }
        if (data.dscript_api_key) {
            document.getElementById('s-key').value = data.dscript_api_key;
            document.getElementById('s-dot').classList.remove('inactive');
            document.getElementById('s-dot').classList.add('active');
            document.getElementById('s-status-text').textContent = 'Key configured ✓';
            document.getElementById('s-clear').style.display = 'block';
        }
    });

    function updateProviderUI() {
        document.querySelectorAll('.provider-card').forEach(c => c.classList.remove('selected'));
        document.getElementById(`card-${selectedProvider}`).classList.add('selected');

        const guide = document.getElementById('s-guide');
        if (selectedProvider === 'openai') {
            guide.innerHTML = `
        <p class="guide-step">1. Go to <a href="https://platform.openai.com/api-keys" target="_blank">OpenAI API Keys</a></p>
        <p class="guide-step">2. Click <strong>"Create new secret key"</strong></p>
        <p class="guide-step">3. Copy & paste below</p>
      `;
        } else {
            guide.innerHTML = `
        <p class="guide-step">1. Go to <a href="https://aistudio.google.com/apikey" target="_blank">Google AI Studio</a></p>
        <p class="guide-step">2. Click <strong>"Create API Key"</strong></p>
        <p class="guide-step">3. Copy & paste below</p>
      `;
        }
    }

    document.querySelectorAll('.provider-card').forEach(card => {
        card.addEventListener('click', () => {
            selectedProvider = card.dataset.provider;
            updateProviderUI();
        });
    });

    // Toggle password visibility
    document.getElementById('s-toggle').addEventListener('click', () => {
        const input = document.getElementById('s-key');
        input.type = input.type === 'password' ? 'text' : 'password';
    });

    // Save settings
    document.getElementById('s-save').addEventListener('click', () => {
        const key = document.getElementById('s-key').value.trim();
        if (!key) {
            document.getElementById('s-key').style.borderColor = '#ef4444';
            setTimeout(() => document.getElementById('s-key').style.borderColor = '', 2000);
            return;
        }

        chrome.storage.local.set({
            dscript_api_key: key,
            dscript_ai_provider: selectedProvider,
        }, () => {
            document.getElementById('s-dot').classList.remove('inactive');
            document.getElementById('s-dot').classList.add('active');
            document.getElementById('s-status-text').textContent = 'Key configured ✓';
            document.getElementById('s-clear').style.display = 'block';
            showToast('✅ Settings saved!');
        });
    });

    // Clear key
    document.getElementById('s-clear').addEventListener('click', () => {
        chrome.storage.local.remove(['dscript_api_key'], () => {
            document.getElementById('s-key').value = '';
            document.getElementById('s-dot').classList.remove('active');
            document.getElementById('s-dot').classList.add('inactive');
            document.getElementById('s-status-text').textContent = 'No key configured';
            document.getElementById('s-clear').style.display = 'none';
            showToast('🗑️ Key removed');
        });
    });
});
