// DScript Background Service Worker v2
// Handles: transcript fetching, AI summarization

chrome.runtime.onInstalled.addListener((details) => {
    if (details.reason === 'install') {
        console.log('DScript v2 installed.');
    }
});

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    if (request.action === 'fetchTranscript') {
        handleFetch(request.url).then(r => sendResponse(r)).catch(e => sendResponse({ success: false, error: e.message }));
        return true;
    }

    if (request.action === 'fetchPage') {
        handleFetch(request.url).then(r => sendResponse(r)).catch(e => sendResponse({ success: false, error: e.message }));
        return true;
    }

    if (request.action === 'summarize') {
        handleSummarize(request).then(r => sendResponse(r)).catch(e => sendResponse({ success: false, error: e.message }));
        return true;
    }
});

async function handleFetch(url) {
    const response = await fetch(url, {
        headers: { 'Accept-Language': 'en-US,en;q=0.9' }
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const text = await response.text();
    return { success: true, data: text };
}

// ============================================================
// AI SUMMARIZATION
// ============================================================

async function handleSummarize(request) {
    const { transcript, provider, apiKey, videoTitle } = request;

    if (!apiKey) throw new Error('No API key configured.');
    if (!transcript) throw new Error('No transcript to summarize.');

    const prompt = `You are an expert content analyst. Summarize the following YouTube video transcript into a clear, well-structured summary.

Video Title: "${videoTitle || 'Unknown'}"

Instructions:
- Start with a 1-2 sentence overview
- List the key points as bullet points (use • for bullets)
- End with a brief takeaway/conclusion
- Be concise but comprehensive
- Use plain text formatting

Transcript:
${transcript.substring(0, 12000)}`;

    if (provider === 'gemini') {
        return await callGemini(apiKey, prompt);
    } else if (provider === 'openai') {
        return await callOpenAI(apiKey, prompt);
    } else {
        throw new Error('Unknown AI provider.');
    }
}

async function callGemini(apiKey, prompt) {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${apiKey}`;

    const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: {
                temperature: 0.4,
                maxOutputTokens: 1024,
            }
        })
    });

    if (!response.ok) {
        const errBody = await response.text();
        if (response.status === 400) throw new Error('Invalid API key. Please check your Gemini key.');
        if (response.status === 403) throw new Error('API key unauthorized. Enable the Gemini API in Google Cloud.');
        if (response.status === 429) throw new Error('Rate limit exceeded. Please wait and try again.');
        throw new Error(`Gemini error (${response.status}): ${errBody.substring(0, 100)}`);
    }

    const data = await response.json();
    const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!text) throw new Error('Gemini returned empty response.');

    return { success: true, summary: text };
}

async function callOpenAI(apiKey, prompt) {
    const url = 'https://api.openai.com/v1/chat/completions';

    const response = await fetch(url, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${apiKey}`
        },
        body: JSON.stringify({
            model: 'gpt-4o-mini',
            messages: [{ role: 'user', content: prompt }],
            temperature: 0.4,
            max_tokens: 1024,
        })
    });

    if (!response.ok) {
        if (response.status === 401) throw new Error('Invalid API key. Please check your OpenAI key.');
        if (response.status === 429) throw new Error('Rate limit exceeded. Please wait and try again.');
        throw new Error(`OpenAI error (${response.status})`);
    }

    const data = await response.json();
    const text = data?.choices?.[0]?.message?.content;
    if (!text) throw new Error('OpenAI returned empty response.');

    return { success: true, summary: text };
}
