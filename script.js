// ==================== НАСТРОЙКИ ====================
let GROQ_API_KEY = "";
let YANDEX_API_KEY = "";
const CITY = "Набережные челны";                    // ← Измени город здесь

const BASE_URL = "https://api.groq.com/openai/v1";
const MODEL = "llama-3.3-70b-versatile";

let messagesHistory = [];

// Загрузка ключей при старте
function loadKeys() {
  GROQ_API_KEY = localStorage.getItem("groq_key") || "";
  YANDEX_API_KEY = localStorage.getItem("yandex_key") || "";
  
  document.getElementById("groqKey").value = GROQ_API_KEY;
  document.getElementById("yandexKey").value = YANDEX_API_KEY;
}

function saveKeys() {
  GROQ_API_KEY = document.getElementById("groqKey").value.trim();
  YANDEX_API_KEY = document.getElementById("yandexKey").value.trim();
  
  localStorage.setItem("groq_key", GROQ_API_KEY);
  localStorage.setItem("yandex_key", YANDEX_API_KEY);
  alert("Ключи сохранены!");
}

const systemPrompt = `Ты — прямой медицинский навигатор по ${CITY}.
Все рекомендации только по ${CITY}.
Рекомендуй конкретные учреждения (название + адрес).
Структура:
Анализ: ...
Рекомендации:
1. Название
   Адрес: ...
В конце: Это не диагноз. Обязательно обратись к врачу.
Отвечай без Markdown.`;

async function sendMessage() {
  if (!GROQ_API_KEY) {
    alert("Введите Groq API ключ!");
    return;
  }

  const input = document.getElementById("userInput");
  const userMessage = input.value.trim();
  if (!userMessage) return;

  addMessage("user", userMessage);
  input.value = "";

  messagesHistory.push({ role: "user", content: userMessage });

  const loadingId = addMessage("ai", `Ищу в ${CITY}...`, true);

  try {
    const response = await fetch(`${BASE_URL}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${GROQ_API_KEY}`
      },
      body: JSON.stringify({
        model: MODEL,
        messages: [{ role: "system", content: systemPrompt }, ...messagesHistory],
        temperature: 0.65,
        max_tokens: 2200
      })
    });

    const data = await response.json();
    let aiText = data.choices[0].message.content;

    removeMessage(loadingId);
    addMessage("ai", aiText);
    extractAddresses(aiText);

    messagesHistory.push({ role: "assistant", content: aiText });

  } catch (e) {
    removeMessage(loadingId);
    addMessage("ai", "Ошибка. Проверьте API ключи.");
  }
}

// Показ ссылок на Яндекс.Карты
function extractAddresses(text) {
  const regex = /Адрес:\s*(.+?)(?=\n|$)/gi;
  let match;
  while ((match = regex.exec(text)) !== null) {
    const addr = match[1].trim();
    if (addr.length > 15) showYandexLink(addr);
  }
}

function showYandexLink(address) {
  const query = encodeURIComponent(address + ", " + CITY);
  const link = `https://yandex.ru/maps/?text=${query}`;

  const html = `
    <div style="margin:14px 0; padding:14px; background:#f0fdf4; border-radius:10px; border-left:5px solid #10b981;">
      📍 ${address}<br>
      <a href="${link}" target="_blank" style="color:#10b981; font-weight:600;">Открыть в Яндекс.Картах →</a>
    </div>`;

  appendToLastMessage(html);
}

function appendToLastMessage(html) {
  const messages = document.getElementById("messages");
  const last = messages.lastElementChild;
  if (last && last.classList.contains("ai")) {
    last.innerHTML += html;
    messages.scrollTop = messages.scrollHeight;
  }
}

// Основные функции
function addMessage(sender, text, isLoading = false) {
  const messages = document.getElementById("messages");
  const div = document.createElement("div");
  div.className = `message ${sender}`;

  let formatted = text
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/\n/g, '<br>');

  div.innerHTML = formatted;
  if (isLoading) div.id = "loading-msg";
  messages.appendChild(div);
  messages.scrollTop = messages.scrollHeight;
  return div.id;
}

function removeMessage(id) {
  const msg = document.getElementById(id);
  if (msg) msg.remove();
}

// Инициализация
document.getElementById("userInput").addEventListener("keypress", e => {
  if (e.key === "Enter") sendMessage();
});

window.onload = () => {
  loadKeys();
  setTimeout(() => {
    addMessage("ai", `Здравствуйте. Я помогаю с медицинскими учреждениями в ${CITY}. Опишите симптомы.`);
  }, 600);
};