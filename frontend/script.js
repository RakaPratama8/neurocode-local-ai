/**
 * ============================================================================
 * NEUROCODE AI STUDIO — FRONTEND LOGIC & FASTAPI INTEGRATION
 * Handles live server pinging, AST code explanation requests, UI animations,
 * live API console terminal, and session history bookmarks.
 * ============================================================================
 */

// Detect API Host dynamically (defaults to local FastAPI 127.0.0.1:8000 if opened from file:// or external port)
const API_BASE_URL = window.location.protocol === 'file:' || window.location.port === '5500' || window.location.port === '3000'
    ? 'http://127.0.0.1:8000'
    : window.location.origin;

// State management
let currentExplanation = null;
let currentCodeSnippet = null;
let explanationHistory = JSON.parse(localStorage.getItem('neurocode_history') || '[]');

// DOM Elements
const codeInput = document.getElementById('code-input');
const lineNumbers = document.getElementById('line-numbers');
const charCount = document.getElementById('char-count');
const lineCount = document.getElementById('line-count');
const explainBtn = document.getElementById('explain-btn');
const testAiBtn = document.getElementById('test-ai-btn');
const clearBtn = document.getElementById('clear-btn');
const languageSelect = document.getElementById('language-select');

// Output Area Elements
const emptyState = document.getElementById('empty-state');
const loadingState = document.getElementById('loading-state');
const resultState = document.getElementById('result-state');
const explanationText = document.getElementById('explanation-text');
const outputMeta = document.getElementById('output-meta');
const responseTimeBadge = document.getElementById('response-time');
const outputActions = document.getElementById('output-actions');
const copyBtn = document.getElementById('copy-btn');
const speakBtn = document.getElementById('speak-btn');
const saveHistoryBtn = document.getElementById('save-history-btn');
const copyFeedback = document.getElementById('copy-feedback');

// Terminal & API Docs Elements
const terminalOutput = document.getElementById('terminal-output');
const clearTermBtn = document.getElementById('clear-term-btn');

// Preset Code Samples
const PRESET_CODES = {
    python: `def analyze_data(records, threshold=100):
    """Filter records above threshold and calculate moving average."""
    valid_items = [r for r in records if r.get('status') == 'active' and r.get('val', 0) > threshold]
    if not valid_items:
        return {"error": "No valid records found after filtering"}
    
    total = sum(item['val'] for item in valid_items)
    avg = total / len(valid_items)
    return {"count": len(valid_items), "average": round(avg, 2), "items": valid_items}`,

    async: `async function fetchUserData(userId) {
    try {
        const response = await fetch(\`https://api.example.com/v2/users/\${userId}\`);
        if (!response.ok) {
            throw new Error(\`HTTP status \${response.status}: Failed to load user profile\`);
        }
        const data = await response.json();
        const enrichedRoles = data.roles.map(role => role.toUpperCase());
        return { ...data, roles: enrichedRoles, timestamp: Date.now() };
    } catch (err) {
        console.error("Network or parsing failure in fetchUserData:", err);
        return null;
    }
}`,

    recursion: `function fibonacciMemoized(n, memo = {}) {
    if (n in memo) return memo[n];
    if (n <= 1) return n;
    
    memo[n] = fibonacciMemoized(n - 1, memo) + fibonacciMemoized(n - 2, memo);
    return memo[n];
}

// Generate first 10 numbers in sequence
const sequence = Array.from({ length: 10 }, (_, i) => fibonacciMemoized(i));
console.log("Fibonacci Sequence:", sequence);`,

    sql: `SELECT 
    u.user_id,
    u.username,
    COUNT(o.order_id) AS total_orders,
    COALESCE(SUM(o.total_amount), 0.00) AS lifetime_value
FROM users u
LEFT JOIN orders o ON u.user_id = o.user_id AND o.status = 'COMPLETED'
WHERE u.created_at >= DATE_SUB(CURRENT_DATE(), INTERVAL 1 YEAR)
GROUP BY u.user_id, u.username
HAVING lifetime_value > 500.00
ORDER BY lifetime_value DESC
LIMIT 50;`
};

/**
 * Initialize Application
 */
document.addEventListener('DOMContentLoaded', () => {
    // Update API target info in footer
    const hostEl = document.getElementById('current-api-host');
    if (hostEl) hostEl.textContent = API_BASE_URL;

    // Initial server health ping
    checkServerStatus();

    // Setup event listeners
    setupEditorListeners();
    setupPresetListeners();
    setupActionListeners();
    setupApiConsoleListeners();
    renderHistory();
});

/**
 * Check Server & Bot Status pings (GET / and GET /bot)
 */
async function checkServerStatus() {
    const serverDot = document.getElementById('server-dot');
    const serverText = document.getElementById('server-status-text');
    const botDot = document.getElementById('bot-dot');
    const botText = document.getElementById('bot-status-text');

    // 1. Check Root Endpoint /
    try {
        const res = await fetch(`${API_BASE_URL}/`, { method: 'GET' });
        if (res.ok) {
            const data = await res.json();
            serverDot.className = 'status-dot online';
            serverText.textContent = `Online (${data.Hello || 'OK'})`;
        } else {
            throw new Error('Non-200 response');
        }
    } catch (e) {
        serverDot.className = 'status-dot offline';
        serverText.textContent = 'Offline / CORS';
    }

    // 2. Check Bot Endpoint /bot
    try {
        const res = await fetch(`${API_BASE_URL}/bot`, { method: 'GET' });
        if (res.ok) {
            const data = await res.json();
            botDot.className = 'status-dot online';
            botText.textContent = `Ready (${data.message || 'OK'})`;
        } else {
            throw new Error('Non-200 response');
        }
    } catch (e) {
        botDot.className = 'status-dot offline';
        botText.textContent = 'Offline';
    }
}

/**
 * Code Editor Event Listeners (Line numbers, char count, scroll sync)
 */
function setupEditorListeners() {
    codeInput.addEventListener('input', updateEditorMetrics);
    
    // Sync line numbers scroll with textarea scroll
    codeInput.addEventListener('scroll', () => {
        lineNumbers.scrollTop = codeInput.scrollTop;
    });

    // Handle Tab key indentation cleanly
    codeInput.addEventListener('keydown', (e) => {
        if (e.key === 'Tab') {
            e.preventDefault();
            const start = codeInput.selectionStart;
            const end = codeInput.selectionEnd;
            codeInput.value = codeInput.value.substring(0, start) + '    ' + codeInput.value.substring(end);
            codeInput.selectionStart = codeInput.selectionEnd = start + 4;
            updateEditorMetrics();
        }
    });

    // Initial metrics
    updateEditorMetrics();
}

function updateEditorMetrics() {
    const text = codeInput.value;
    const lines = text.split('\n');
    const count = lines.length;

    // Update line count & char count
    lineCount.textContent = `${count} ${count === 1 ? 'line' : 'lines'}`;
    charCount.textContent = `${text.length} chars`;

    // Generate line numbers HTML
    let numbersHtml = '';
    for (let i = 1; i <= Math.max(count, 12); i++) {
        numbersHtml += `${i}<br>`;
    }
    lineNumbers.innerHTML = numbersHtml;
}

/**
 * Setup Preset Snippet Buttons
 */
function setupPresetListeners() {
    document.querySelectorAll('.preset-chip').forEach(btn => {
        btn.addEventListener('click', () => {
            const presetKey = btn.getAttribute('data-preset');
            if (PRESET_CODES[presetKey]) {
                codeInput.value = PRESET_CODES[presetKey];
                
                // Update language dropdown match
                if (presetKey === 'async') languageSelect.value = 'javascript';
                else if (presetKey === 'recursion') languageSelect.value = 'javascript';
                else if (presetKey === 'sql') languageSelect.value = 'sql';
                else languageSelect.value = 'python';

                updateEditorMetrics();
                
                // Highlight button
                document.querySelectorAll('.preset-chip').forEach(c => c.style.borderColor = '');
                btn.style.borderColor = '#00F0FF';
            }
        });
    });

    languageSelect.addEventListener('change', (e) => {
        const val = e.target.value;
        if (val === 'python' && !codeInput.value) codeInput.value = PRESET_CODES.python;
        if (val === 'javascript' && !codeInput.value) codeInput.value = PRESET_CODES.async;
        if (val === 'sql' && !codeInput.value) codeInput.value = PRESET_CODES.sql;
        updateEditorMetrics();
    });
}

/**
 * Setup Main Actions (Explain, Clear, Copy, Speak, Save)
 */
function setupActionListeners() {
    // Refresh Status Button
    document.getElementById('refresh-status-btn').addEventListener('click', () => {
        checkServerStatus();
        logToTerminal('🔄 Manually refreshed API Server and Bot status.');
    });

    // Clear Button
    clearBtn.addEventListener('click', () => {
        codeInput.value = '';
        updateEditorMetrics();
        codeInput.focus();
    });

    // Test AI Ping Button (GET /bot/code)
    testAiBtn.addEventListener('click', async () => {
        logToTerminal('📡 Triggering GET /bot/code (Static AI completion test)...');
        showLoadingState('Testing static AI connection via GET /bot/code...');
        const start = performance.now();

        try {
            const res = await fetch(`${API_BASE_URL}/bot/code`, { method: 'GET' });
            const elapsed = ((performance.now() - start) / 1000).toFixed(2);
            const data = await res.json();

            logToTerminal(`✅ GET /bot/code Success (${elapsed}s):\n${JSON.stringify(data, null, 2)}`);
            showResultState(data.message || JSON.stringify(data), elapsed, "Static AI Test (/bot/code)");
        } catch (err) {
            logToTerminal(`❌ GET /bot/code Failed: ${err.message}`);
            showResultState(`**Error connecting to API endpoint:** \n\`${err.message}\`\n\nPlease verify that FastAPI is running on \`${API_BASE_URL}\` and Ollama is serving \`qwen2.5-coder:3b\`.`, "0.0", "Error");
        }
    });

    // Explain Code Button (POST /bot/code)
    explainBtn.addEventListener('click', async () => {
        const code = codeInput.value.trim();
        if (!code) {
            alert('Please paste or select some code in the editor before clicking Explain.');
            codeInput.focus();
            return;
        }

        currentCodeSnippet = code;
        logToTerminal(`🚀 Triggering POST /bot/code with ${code.length} bytes payload...`);
        showLoadingState('Synthesizing explanation from local Ollama qwen2.5-coder:3b engine...');
        
        const start = performance.now();

        try {
            const res = await fetch(`${API_BASE_URL}/bot/code`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ code: code })
            });

            const elapsed = ((performance.now() - start) / 1000).toFixed(2);

            if (!res.ok) {
                throw new Error(`HTTP ${res.status}: ${res.statusText}`);
            }

            const data = await res.json();
            const explanation = data.message || "No explanation returned from bot.";
            currentExplanation = explanation;

            logToTerminal(`✅ POST /bot/code Success (${elapsed}s):\n${explanation.substring(0, 150)}...`);
            showResultState(explanation, elapsed, code);

        } catch (err) {
            const elapsed = ((performance.now() - start) / 1000).toFixed(2);
            logToTerminal(`❌ POST /bot/code Failed (${elapsed}s): ${err.message}`);
            showResultState(`### ⚠️ Could not complete AI explanation\n\n**Error details:** \`${err.message}\`\n\n**Checklist for debugging:**\n1. Ensure your FastAPI server in \`main.py\` is running via \`fastapi dev\` or \`uvicorn main:app --reload\`.\n2. Ensure your local Ollama instance is active on \`http://127.0.0.1:11434\`.\n3. Ensure the model \`qwen2.5-coder:3b\` is pulled and available in Ollama.`, elapsed, "Error");
        }
    });

    // Copy Insight Button
    copyBtn.addEventListener('click', () => {
        if (!currentExplanation) return;
        navigator.clipboard.writeText(currentExplanation).then(() => {
            copyFeedback.textContent = '✔ Copied to clipboard!';
            setTimeout(() => { copyFeedback.textContent = ''; }, 2500);
        });
    });

    // Read Aloud Button (Text to Speech)
    speakBtn.addEventListener('click', () => {
        if (!currentExplanation) return;
        if ('speechSynthesis' in window) {
            window.speechSynthesis.cancel(); // stop previous speech
            const utterance = new SpeechSynthesisUtterance(currentExplanation.replace(/[`#*_-]/g, ''));
            utterance.rate = 1.0;
            utterance.pitch = 1.0;
            window.speechSynthesis.speak(utterance);
            copyFeedback.textContent = '🔊 Reading explanation aloud...';
            setTimeout(() => { copyFeedback.textContent = ''; }, 3000);
        } else {
            alert('Text-to-speech is not supported in your browser.');
        }
    });

    // Save Snippet to History Button
    saveHistoryBtn.addEventListener('click', () => {
        if (!currentExplanation || !currentCodeSnippet) return;
        
        const item = {
            id: Date.now(),
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            language: languageSelect.value,
            code: currentCodeSnippet,
            explanation: currentExplanation
        };

        // Add to front of history array
        explanationHistory.unshift(item);
        if (explanationHistory.length > 12) explanationHistory.pop(); // keep max 12
        
        localStorage.setItem('neurocode_history', JSON.stringify(explanationHistory));
        renderHistory();

        copyFeedback.textContent = '⭐ Saved to session history!';
        setTimeout(() => { copyFeedback.textContent = ''; }, 2500);
    });

    // Clear History Button
    document.getElementById('clear-history-btn').addEventListener('click', () => {
        if (confirm('Clear all saved explanations?')) {
            explanationHistory = [];
            localStorage.removeItem('neurocode_history');
            renderHistory();
        }
    });
}

/**
 * Output State UI Switchers
 */
function showLoadingState(statusText) {
    emptyState.style.display = 'none';
    resultState.style.display = 'none';
    outputMeta.style.display = 'none';
    outputActions.style.display = 'none';
    loadingState.style.display = 'flex';
    
    document.getElementById('loading-step-text').textContent = statusText;
}

function showResultState(markdownContent, elapsedSeconds, sourceSnippet) {
    emptyState.style.display = 'none';
    loadingState.style.display = 'none';
    resultState.style.display = 'block';
    outputMeta.style.display = 'flex';
    outputActions.style.display = 'flex';

    responseTimeBadge.textContent = `⚡ ${elapsedSeconds}s`;

    // Simple markdown-to-HTML formatting
    explanationText.innerHTML = formatMarkdownToHtml(markdownContent);
}

/**
 * Converts standard Markdown (headers, code blocks, bold, lists) to styled HTML
 */
function formatMarkdownToHtml(md) {
    if (!md) return '';
    
    // Escape HTML tags to prevent XSS
    let html = md
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;");

    // Code blocks ```language ... ```
    html = html.replace(/```(\w*)\n([\s\S]*?)```/g, '<pre><code class="language-$1">$2</code></pre>');
    
    // Inline code `...`
    html = html.replace(/`([^`]+)`/g, '<code>$1</code>');

    // Headers
    html = html.replace(/^#### (.*$)/gim, '<h4>$1</h4>');
    html = html.replace(/^### (.*$)/gim, '<h3>$1</h3>');
    html = html.replace(/^## (.*$)/gim, '<h2>$1</h2>');
    html = html.replace(/^# (.*$)/gim, '<h1>$1</h1>');

    // Bold text **...**
    html = html.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');

    // Bullet points * or -
    html = html.replace(/^\s*[\-\*]\s+(.*$)/gim, '<li>$1</li>');
    html = html.replace(/(<li>.*<\/li>)/s, '<ul>$1</ul>');

    // Line breaks to paragraphs
    const paragraphs = html.split(/\n\n+/);
    html = paragraphs.map(p => {
        if (p.startsWith('<h') || p.startsWith('<pre') || p.startsWith('<ul') || p.startsWith('<li')) {
            return p;
        }
        return `<p>${p.replace(/\n/g, '<br>')}</p>`;
    }).join('');

    return html;
}

/**
 * Setup Live API Console & Docs Inspector
 */
function setupApiConsoleListeners() {
    const toggleBtn = document.getElementById('toggle-api-btn');
    const bodyEl = document.getElementById('api-card-body');
    const chevron = document.getElementById('api-chevron');

    toggleBtn.addEventListener('click', () => {
        const isCollapsed = bodyEl.style.display === 'none';
        bodyEl.style.display = isCollapsed ? 'flex' : 'none';
        chevron.style.transform = isCollapsed ? 'rotate(0deg)' : 'rotate(-90deg)';
    });

    clearTermBtn.addEventListener('click', () => {
        terminalOutput.textContent = '// Terminal cleared. Ready for API execution logs...';
    });

    // Endpoint 1: GET /
    document.getElementById('test-root-btn').addEventListener('click', async () => {
        await executeTerminalRequest('GET', '/', null);
    });

    // Endpoint 2: GET /bot
    document.getElementById('test-bot-btn').addEventListener('click', async () => {
        await executeTerminalRequest('GET', '/bot', null);
    });

    // Endpoint 3: GET /bot/code
    document.getElementById('test-bot-code-btn').addEventListener('click', async () => {
        await executeTerminalRequest('GET', '/bot/code', null);
    });

    // Endpoint 4: POST /bot/code
    document.getElementById('test-post-btn').addEventListener('click', async () => {
        const samplePayload = { code: "print('Hello World from Live Terminal')" };
        await executeTerminalRequest('POST', '/bot/code', samplePayload);
    });
}

/**
 * Execute request and log verbose headers + payload to Terminal
 */
async function executeTerminalRequest(method, endpoint, payload) {
    const start = performance.now();
    logToTerminal(`🚀 Initiating HTTP ${method} ${API_BASE_URL}${endpoint}...`);
    if (payload) {
        logToTerminal(`📦 Payload:\n${JSON.stringify(payload, null, 2)}`);
    }

    try {
        const options = {
            method: method,
            headers: { 'Accept': 'application/json' }
        };
        if (payload) {
            options.headers['Content-Type'] = 'application/json';
            options.body = JSON.stringify(payload);
        }

        const res = await fetch(`${API_BASE_URL}${endpoint}`, options);
        const elapsed = ((performance.now() - start) / 1000).toFixed(3);
        const data = await res.json();

        const logStr = `\n--- RESPONSE (${res.status} ${res.statusText} • ${elapsed}s) ---\n` +
                       `Headers: content-type=${res.headers.get('content-type') || 'application/json'}\n` +
                       `Body:\n${JSON.stringify(data, null, 2)}\n` +
                       `---------------------------------------------`;
        logToTerminal(logStr);
        checkServerStatus(); // Refresh status dots
    } catch (err) {
        const elapsed = ((performance.now() - start) / 1000).toFixed(3);
        logToTerminal(`\n❌ ERROR (${elapsed}s): Failed to execute ${method} ${endpoint}.\nReason: ${err.message}\nMake sure your FastAPI server is online and CORS is enabled.`);
    }
}

function logToTerminal(msg) {
    const time = new Date().toLocaleTimeString([], { hour12: false });
    terminalOutput.textContent = `[${time}] ${msg}\n\n` + terminalOutput.textContent;
}

/**
 * Render Session Explanations History Drawer
 */
function renderHistory() {
    const container = document.getElementById('history-container');
    const clearBtnEl = document.getElementById('clear-history-btn');

    if (!explanationHistory || explanationHistory.length === 0) {
        container.innerHTML = `
            <div class="history-empty">
                <p>No saved explanations yet. Click <strong>"⭐ Save Snippet"</strong> after generating an insight to bookmark it here for quick reference.</p>
            </div>
        `;
        clearBtnEl.style.display = 'none';
        return;
    }

    clearBtnEl.style.display = 'inline-flex';
    let html = '';

    explanationHistory.forEach((item, index) => {
        html += `
            <div class="history-card" onclick="restoreHistoryItem(${index})">
                <div class="history-meta">
                    <span>🕒 ${item.timestamp}</span>
                    <span style="color: var(--accent-purple); font-weight:700;">${item.language.toUpperCase()}</span>
                </div>
                <div class="history-code-preview">${item.code.split('\n')[0].substring(0, 45)}...</div>
                <div class="history-desc-preview">${item.explanation.replace(/[`#*]/g, '')}</div>
                <div class="history-card-footer">
                    <button class="btn btn-xs btn-outline" onclick="event.stopPropagation(); restoreHistoryItem(${index})">📂 View Again</button>
                    <button class="btn btn-xs btn-secondary" style="color: #EF4444;" onclick="event.stopPropagation(); deleteHistoryItem(${index})" title="Delete bookmark">🗑️</button>
                </div>
            </div>
        `;
    });

    container.innerHTML = html;
}

/**
 * Restore history item back into studio editor & output view
 */
window.restoreHistoryItem = function(index) {
    const item = explanationHistory[index];
    if (!item) return;

    codeInput.value = item.code;
    languageSelect.value = item.language || 'python';
    updateEditorMetrics();

    currentCodeSnippet = item.code;
    currentExplanation = item.explanation;

    showResultState(item.explanation, "Saved", item.code);
    document.getElementById('studio-workspace').scrollIntoView({ behavior: 'smooth' });
    logToTerminal(`📂 Restored saved explanation bookmark from ${item.timestamp}.`);
};

/**
 * Delete a history item
 */
window.deleteHistoryItem = function(index) {
    explanationHistory.splice(index, 1);
    localStorage.setItem('neurocode_history', JSON.stringify(explanationHistory));
    renderHistory();
};
