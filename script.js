// ASHISH AI v1.0 - Core Logic
const chatContainer = document.getElementById('chat-container');
const userInput = document.getElementById('user-input');
const sendBtn = document.getElementById('send-btn');
const voiceBtn = document.getElementById('voice-btn');
const welcomeScreen = document.getElementById('welcome-screen');
const sidebar = document.getElementById('sidebar');
const openSidebarBtn = document.getElementById('open-sidebar');
const closeSidebarBtn = document.getElementById('close-sidebar');
const themeToggle = document.getElementById('theme-toggle');
const settingsBtn = document.getElementById('settings-btn');
const settingsModal = document.getElementById('settings-modal');
const closeModalBtn = document.getElementById('close-modal');
const saveSettingsBtn = document.getElementById('save-settings');
const apiProviderSelect = document.getElementById('api-provider');
const apiKeyInput = document.getElementById('api-key-input');
const apiStatus = document.getElementById('api-status');
const historyList = document.getElementById('history-list');
const newChatBtn = document.getElementById('new-chat-btn');
const clearChatBtn = document.getElementById('clear-chat');

let currentChatId = Date.now().toString();
let chats = JSON.parse(localStorage.getItem('ashish_ai_chats')) || {};
let apiProvider = localStorage.getItem('ashish_ai_provider') || 'gemini';
let apiKey = localStorage.getItem('ashish_ai_key') || '';

// Initialize
function init() {
    updateStatus();
    renderHistory();
    if (localStorage.getItem('ashish_ai_theme') === 'light') {
        document.body.classList.add('light-mode');
        themeToggle.innerHTML = '<i class="fas fa-moon"></i> <span>Dark Mode</span>';
    }
    apiProviderSelect.value = apiProvider;
    apiKeyInput.value = apiKey;
}

function updateStatus() {
    if (apiKey) {
        apiStatus.textContent = `${apiProvider.toUpperCase()} कनेक्टेड`;
        apiStatus.style.color = '#10b981';
    } else {
        apiStatus.textContent = 'API Key सेट नहीं है (Settings खोलें)';
        apiStatus.style.color = '#f59e0b';
    }
}

// Sidebar Controls
openSidebarBtn.addEventListener('click', () => sidebar.classList.add('open'));
closeSidebarBtn.addEventListener('click', () => sidebar.classList.remove('open'));

// Theme Toggle
themeToggle.addEventListener('click', () => {
    document.body.classList.toggle('light-mode');
    const isLight = document.body.classList.contains('light-mode');
    localStorage.setItem('ashish_ai_theme', isLight ? 'light' : 'dark');
    themeToggle.innerHTML = isLight
        ? '<i class="fas fa-moon"></i> <span>Dark Mode</span>'
        : '<i class="fas fa-sun"></i> <span>Light Mode</span>';
});

// Settings Modal
settingsBtn.addEventListener('click', () => {
    settingsModal.classList.add('active');
    sidebar.classList.remove('open');
});
closeModalBtn.addEventListener('click', () => settingsModal.classList.remove('active'));
saveSettingsBtn.addEventListener('click', () => {
    apiProvider = apiProviderSelect.value;
    apiKey = apiKeyInput.value.trim();
    localStorage.setItem('ashish_ai_provider', apiProvider);
    localStorage.setItem('ashish_ai_key', apiKey);
    updateStatus();
    settingsModal.classList.remove('active');
    alert('सेटिंग्स सेव हो गईं!');
});

// Message Display
function addMessage(text, role) {
    if (welcomeScreen) welcomeScreen.style.display = 'none';
    const msgDiv = document.createElement('div');
    msgDiv.className = `message ${role}-message`;
    msgDiv.textContent = text;
    chatContainer.appendChild(msgDiv);
    chatContainer.scrollTop = chatContainer.scrollHeight;
    return msgDiv;
}

// Save Chat to localStorage
function saveMessage(role, text) {
    if (!chats[currentChatId]) {
        chats[currentChatId] = {
            title: text.substring(0, 30) + '...',
            messages: []
        };
    }
    chats[currentChatId].messages.push({ role, text });
    localStorage.setItem('ashish_ai_chats', JSON.stringify(chats));
    renderHistory();
}

function renderHistory() {
    historyList.innerHTML = '';
    const ids = Object.keys(chats).reverse();
    ids.forEach(id => {
        const div = document.createElement('div');
        div.className = `history-item ${id === currentChatId ? 'active' : ''}`;
        div.textContent = chats[id].title;
        div.onclick = () => loadChat(id);
        historyList.appendChild(div);
    });
}

function loadChat(id) {
    currentChatId = id;
    chatContainer.innerHTML = '';
    chats[id].messages.forEach(m => addMessage(m.text, m.role));
    renderHistory();
    sidebar.classList.remove('open');
}

newChatBtn.addEventListener('click', () => {
    currentChatId = Date.now().toString();
    chatContainer.innerHTML = '';
    if (welcomeScreen) {
        chatContainer.appendChild(welcomeScreen);
        welcomeScreen.style.display = 'block';
    }
    sidebar.classList.remove('open');
});

clearChatBtn.addEventListener('click', () => {
    if (confirm('क्या आप इस चैट को हटाना चाहते हैं?')) {
        delete chats[currentChatId];
        localStorage.setItem('ashish_ai_chats', JSON.stringify(chats));
        newChatBtn.click();
        renderHistory();
    }
});

// Send Quick Prompt
window.sendQuickPrompt = function(text) {
    userInput.value = text;
    handleSend();
};

// AI API Call
async function callAI(prompt) {
    if (!apiKey) {
        settingsModal.classList.add('active');
        return 'कृपया पहले Settings में जाकर अपनी मुफ्त Gemini या Groq API Key डालें।';
    }

    const systemPrompt = "You are ASHISH AI, a helpful personal AI assistant created by Ashish Kumar. Respond clearly in the language the user uses (Hindi or English).";

    try {
        if (apiProvider === 'gemini') {
            const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${apiKey}`;
            const response = await fetch(url, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    contents: [{ parts: [{ text: `${systemPrompt}\n\nUser: ${prompt}` }] }]
                })
            });
            const data = await response.json();
            if (data.error) return `Error: ${data.error.message}`;
            return data.candidates[0].content.parts[0].text;
        } else if (apiProvider === 'groq') {
            const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${apiKey}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    model: 'llama-3.1-8b-instant',
                    messages: [
                        { role: 'system', content: systemPrompt },
                        { role: 'user', content: prompt }
                    ]
                })
            });
            const data = await response.json();
            if (data.error) return `Error: ${data.error.message}`;
            return data.choices[0].message.content;
        }
    } catch (err) {
        return 'कनेक्शन एरर! कृपया अपना इंटरनेट या API Key चेक करें।';
    }
}

// Handle Send
async function handleSend() {
    const text = userInput.value.trim();
    if (!text) return;

    userInput.value = '';
    addMessage(text, 'user');
    saveMessage('user', text);

    const loadingMsg = addMessage('सोच रहा हूँ...', 'ai');
    const reply = await callAI(text);
    loadingMsg.textContent = reply;
    saveMessage('ai', reply);
}

sendBtn.addEventListener('click', handleSend);
userInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        handleSend();
    }
});

// Voice Input (Web Speech API)
const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
if (SpeechRecognition) {
    const recognition = new SpeechRecognition();
    recognition.lang = 'hi-IN'; // हिंदी और इंग्लिश दोनों समझता है
    recognition.interimResults = false;

    voiceBtn.addEventListener('click', () => {
        recognition.start();
        voiceBtn.classList.add('recording');
    });

    recognition.onresult = (event) => {
        const transcript = event.results[0][0].transcript;
        userInput.value = transcript;
        voiceBtn.classList.remove('recording');
    };

    recognition.onerror = () => {
        voiceBtn.classList.remove('recording');
    };

    recognition.onend = () => {
        voiceBtn.classList.remove('recording');
    };
} else {
    voiceBtn.style.display = 'none';
}

init();
