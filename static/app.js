/* ───────────────────────────────────────
   KidClass AI – Frontend Logic
   ─────────────────────────────────────── */

let isTyping = false;
let currentConversationId = null;
let activeSpeakBtn = null;
let speechRecognition = null;
let isRecordingNative = false;

// LocalStorage Keys
const KEY_HISTORY = 'kidclass_chat_history';
const KEY_BOOKMARKS = 'kidclass_bookmarks';
const KEY_THEME = 'kidclass_theme';

// ─── Panel Switching ───────────────────
function showPanel(name) {
  document.querySelectorAll('.panel').forEach(p => p.classList.remove('active'));
  document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
  document.getElementById(`panel-${name}`).classList.add('active');
  document.getElementById(`btn-${name}`).classList.add('active');

  if (name === 'saved') loadSavedVendors();
}

// ─── Auto-resize textarea ──────────────
function autoResize(el) {
  el.style.height = 'auto';
  el.style.height = Math.min(el.scrollHeight, 120) + 'px';
}

// ─── Key handler ──────────────────────
function handleKey(e) {
  if (e.key === 'Enter' && !e.shiftKey) {
    e.preventDefault();
    sendMessage();
  }
}

// ─── Quick Prompt ─────────────────────
function sendQuick(text) {
  document.getElementById('userInput').value = text;
  showPanel('chat');
  sendMessage();
}

// ─── Render markdown-ish text & Vendor Cards ───
function renderText(text) {
  let html = text.replace(/\r\n/g, '\n');

  // Step 1: Extract vendor cards → replace with null-byte placeholders
  //         Use \x01 separator so they stay together through markdown processing
  const vendorCards = [];
  html = html.replace(/\[VENDOR_START\]([\s\S]*?)\[VENDOR_END\]/g, (_, content) => {
    const fields = {};
    content.split('\n').forEach(line => {
      const ci = line.indexOf(':');
      if (ci !== -1) {
        fields[line.slice(0, ci).trim().toLowerCase()] = line.slice(ci + 1).trim();
      }
    });
    const ph = `\x00VENDOR_${vendorCards.length}\x00`;
    vendorCards.push(createVendorCardHtml(fields));
    // Use \x01 as separator so consecutive vendors stay grouped
    return `\x01${ph}\x01`;
  });

  // Step 2: Standard Markdown / Bullet Conversions
  html = html
    .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
    .replace(/(?<!\*)\*(?!\*)(.*?)(?<!\*)\*(?!\*)/g, '<em>$1</em>')
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2" target="_blank" class="chat-link">🔗 $1</a>')
    .replace(/(https?:\/\/[^\s<>"'\)]+)/g, '<a href="$1" target="_blank" rel="noopener" class="chat-link">$1 🔗</a>')
    .replace(/^(\d+)\.[\t ]+(.+)$/gm, '<div class="class-title">$1. $2</div>')
    .replace(/^[-•*][\t ]+(.+)$/gm, '<li>$1</li>')
    .replace(/(<li>)([^:<]+):/g, '$1<strong>$2:</strong>')
    .replace(/(<li>.*?<\/li>\n?)+/gs, m => `<ul>${m.replace(/\n/g, '')}</ul>`)
    .replace(/^---$/gm, '<hr style="border-color:rgba(255,255,255,0.1);margin:10px 0;">')
    .replace(/\n\n/g, '</p><p>')
    .replace(/\n/g, '<br/>');

  // Step 3: Group consecutive vendor placeholders → 2-col grid
  // The \x01 separators may have become <br/> or </p><p> after markdown — match all of them
  html = html.replace(
    /(\x00VENDOR_\d+\x00)(\x01|<br\/?>|<\/p><p>|\s)*/g,
    (match, firstPh) => match  // keep as-is for now, handled below
  );

  // Actually replace all vendor placeholder sequences in one pass
  html = html.replace(
    /((?:\x00VENDOR_\d+\x00)(?:(?:\x01|<br\/?>|<\/p><p>|\s)*\x00VENDOR_\d+\x00)*)/g,
    (match) => {
      const nums = [...match.matchAll(/\x00VENDOR_(\d+)\x00/g)].map(m => parseInt(m[1]));
      const cards = nums.map(n => vendorCards[n]);
      return cards.length > 1
        ? `<div class="vc-grid">${cards.join('')}</div>`
        : cards[0] || '';
    }
  );

  // Clean up any leftover \x00 or \x01 markers
  html = html.replace(/[\x00\x01]/g, '');

  return html;
}


// ─── Generate Vendor Card HTML ─────────
function createVendorCardHtml(fields) {
  const name     = fields.name || 'Unnamed Class';
  const category = fields.category || 'General';
  const rating   = fields.rating && fields.rating !== 'N/A' ? fields.rating : null;
  const ages     = fields.ages || (fields.age_min != null ? `${fields.age_min}–${fields.age_max}` : 'N/A');
  const price    = fields.price || fields.price_monthly || 'Varies';
  const schedule = fields.schedule || 'Varies';
  const id       = String(fields.id || 'external');
  const why      = fields.why || '';
  const website  = fields.website || '';

  // Parse address + phone from combined 'where & contact' OR individual fields
  let address = fields.address || fields.location || 'Check online';
  let phone   = fields.phone   || '';
  if (fields['where & contact']) {
    const parts = fields['where & contact'].split('|');
    address = parts[0].trim();
    parts.forEach(p => {
      const ph = p.match(/phone:\s*(.*)/i);
      if (ph) phone = ph[1].trim();
    });
  }

  // Build services array (handles string, array, or subcategories)
  let services = [];
  if (Array.isArray(fields.services))              services = fields.services;
  else if (Array.isArray(fields.subcategories))    services = fields.subcategories;
  else if (typeof fields.services === 'string')    services = fields.services.split(',').map(s => s.trim()).filter(Boolean);
  else if (typeof fields.subcategories === 'string') services = fields.subcategories.split(',').map(s => s.trim()).filter(Boolean);

  const bookmarked    = isBookmarked(id, name);
  const bookmarkClass = bookmarked ? 'bookmarked' : '';

  const ratingHtml = rating ? `<span class="vc-rating">⭐ ${rating}</span>` : '';

  const servicesHtml = services.length
    ? `<div class="vc-tags">${services.map(s => `<span class="vc-tag">${s}</span>`).join('')}</div>`
    : '';

  const whyHtml = why
    ? `<div class="vc-why"><strong>Why matched:</strong> ${why}</div>`
    : '';

  const ctaHtml = (website && website.toLowerCase() !== 'n/a')
    ? `<a href="${website}" target="_blank" class="vc-cta">➡ Visit Website</a>`
    : '';

  // Store vendor data as a URL-encoded data attribute — avoids ALL quoting/escaping issues
  const vendorPayload = encodeURIComponent(JSON.stringify({
    id, name, category, rating, ages, price, schedule, address, phone,
    email: fields.email || '', website,
    services: Array.isArray(services) ? services : [],
    hours: fields.hours || '', why
  }));

  return `
    <div class="vendor-card-v2" data-vendor-id="${id}" data-vendor-name="${encodeURIComponent(name)}" data-vendor="${vendorPayload}">
      <div class="vc-top"><span class="vc-cat-badge">${category}</span></div>

      <div class="vc-header">
        <span class="vc-name">${name}</span>
        <div class="vc-header-right">
          ${ratingHtml}
          <button class="vc-bookmark ${bookmarkClass}" onclick="toggleBookmarkV2(this)" title="Save vendor">❤️</button>
        </div>
      </div>

      <ul class="vc-meta">
        <li><span class="vc-icon">📍</span><span>${address}</span></li>
        <li><span class="vc-icon">👶</span><span>Ages ${ages}</span></li>
        <li><span class="vc-icon">💰</span><span>${price}</span></li>
        <li><span class="vc-icon">🗓️</span><span>${schedule}</span></li>
        ${phone ? `<li><span class="vc-icon">📞</span><span>${phone}</span></li>` : ''}
      </ul>

      ${servicesHtml}
      ${whyHtml}
      ${ctaHtml}
    </div>
  `;
}

// ─── Bookmark helper for new card style ──
function toggleBookmarkV2(btn) {
  if (window.event) window.event.stopPropagation();
  const card = btn.closest('.vendor-card-v2');
  if (!card) return;
  const encoded = card.dataset.vendor;
  try {
    const data = JSON.parse(decodeURIComponent(encoded));
    toggleBookmark(data.id, data.name, encoded, btn);
  } catch (e) {
    console.error('toggleBookmarkV2: failed to parse vendor data', e);
  }
}

// ─── Add Message to Chat ──────────────
function addMessage(role, text) {
  const wrap = document.getElementById('messages');
  const isAgent = role === 'agent';

  // Check if we need to remove the welcome greetings first
  const welcome = wrap.querySelector('.welcome-container');
  if (welcome) welcome.remove();

  const row = document.createElement('div');
  row.className = `msg-row ${isAgent ? 'agent-row' : 'user-row'}`;

  const avatar = document.createElement('div');
  avatar.className = 'msg-avatar';
  avatar.textContent = isAgent ? '🤖' : '👤';

  const bubble = document.createElement('div');
  bubble.className = `msg-bubble ${isAgent ? 'agent-bubble' : 'user-bubble'}`;

  const msgText = document.createElement('div');
  msgText.className = 'msg-text';

  if (isAgent) {
    msgText.innerHTML = renderText(text);
    
    // Create text-to-speech speak button
    const speakBtn = document.createElement('button');
    speakBtn.className = 'speak-btn';
    speakBtn.title = 'Speak message';
    speakBtn.innerHTML = '🔊';
    speakBtn.onclick = () => speakText(text, speakBtn);
    bubble.appendChild(speakBtn);
  } else {
    msgText.textContent = text;
  }

  const time = document.createElement('span');
  time.className = 'msg-time';
  time.textContent = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  bubble.appendChild(msgText);
  bubble.appendChild(time);
  row.appendChild(avatar);
  row.appendChild(bubble);
  wrap.appendChild(row);

  wrap.scrollTo({ top: wrap.scrollHeight, behavior: 'smooth' });
}

// ─── Show/Remove Typing Indicator ─────
function showTyping() {
  const wrap = document.getElementById('messages');
  
  // Set mascot image to thinking animation
  const mascot = document.getElementById('welcomeMascot');
  if (mascot) mascot.classList.add('thinking');

  // Insert loading skeleton card in the typing indicator row
  const row = document.createElement('div');
  row.className = 'msg-row agent-row';
  row.id = 'typing-indicator';

  const avatar = document.createElement('div');
  avatar.className = 'msg-avatar';
  avatar.textContent = '🤖';

  const bubble = document.createElement('div');
  bubble.className = 'msg-bubble agent-bubble skeleton-card';
  bubble.innerHTML = `
    <div class="skeleton-line skeleton-line-title"></div>
    <div class="skeleton-line skeleton-line-meta"></div>
    <div class="skeleton-line skeleton-line-desc"></div>
    <div class="skeleton-line skeleton-line-desc2"></div>
    <div class="skeleton-line skeleton-line-cta"></div>
  `;

  row.appendChild(avatar);
  row.appendChild(bubble);
  wrap.appendChild(row);
  wrap.scrollTo({ top: wrap.scrollHeight, behavior: 'smooth' });
}

function removeTyping() {
  const el = document.getElementById('typing-indicator');
  if (el) el.remove();

  const mascot = document.getElementById('welcomeMascot');
  if (mascot) mascot.classList.remove('thinking');
}

// ─── Send Message ─────────────────────
async function sendMessage() {
  if (isTyping) return;

  const input = document.getElementById('userInput');
  const text  = input.value.trim();
  if (!text) return;

  // Clear input
  input.value = '';
  input.style.height = 'auto';

  // Initialize conversation history state if first message
  if (!currentConversationId) {
    startNewConversationWithFirstMsg(text);
  }

  // Add user bubble
  addMessage('user', text);
  saveCurrentMessage('user', text);

  // Show typing
  isTyping = true;
  document.getElementById('sendBtn').disabled = true;
  showTyping();

  try {
    // Get full client-side conversation history array
    const activeChat = getConversation(currentConversationId);
    const history = activeChat ? activeChat.messages : [];

    const requestBody = { message: text, history: history };
    const childDetails = getChildLoginDetails();
    if (childDetails) {
      requestBody.child_details = childDetails;
    }

    const res  = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(requestBody)
    });
    const data = await res.json();
    removeTyping();

    if (data.error) {
      addMessage('agent', `⚠️ Error: ${data.error}\n\nPlease make sure your GROQ_API_KEY is set in the .env file and try again.`);
    } else {
      addMessage('agent', data.reply);
      saveCurrentMessage('assistant', data.reply);
    }
  } catch (err) {
    removeTyping();
    addMessage('agent', '⚠️ Could not reach the server. Please check that the app is running and try again.');
  }

  isTyping = false;
  document.getElementById('sendBtn').disabled = false;
  input.focus();
}

// ─── Get Child Details from URL or window ───
function getChildLoginDetails() {
  // Check global variable (useful when embedded or custom wrapper loads it)
  if (window.ChildLoginDetails) {
    return window.ChildLoginDetails;
  }

  // Check URL Query Parameters (e.g. ?name=Lily&age=10&interests=ballet&location=Dallas)
  const params = new URLSearchParams(window.location.search);
  const name = params.get('child_name') || params.get('name');
  const age = params.get('child_age') || params.get('age');
  const interests = params.get('child_interests') || params.get('interests');
  const location = params.get('child_location') || params.get('location');

  if (name || age || interests || location) {
    return {
      name: name || '',
      age: age || '',
      interests: interests || '',
      location: location || ''
    };
  }
  return null;
}

// ─── Reset Chat / New Conversation ────
async function resetChat() {
  await fetch('/api/reset', { method: 'POST' });
  currentConversationId = null;
  
  // Custom welcome speech if child login details are present
  const details = getChildLoginDetails();
  let welcomeText = "👋 Hii";
  if (details && details.name) {
    welcomeText = `👋 Hello! I see you are logged in with your child **${details.name}** (age ${details.age || 'N/A'}). I will search the best classes for them! 🚀`;
  } else if (details && details.interests) {
    welcomeText = `👋 Hello! I see you are looking for classes in **${details.interests}**. Let's find the best match! 🚀`;
  }
  
  // Render Mascot Welcome Card
  const wrap = document.getElementById('messages');
  wrap.innerHTML = `
    <div class="welcome-container">
      <div class="mascot-wrapper">
        <!-- Floating Doodles -->
        <div class="doodle doodle-cloud">☁️</div>
        <div class="doodle doodle-rainbow">🌈</div>
        <div class="doodle doodle-star">⭐</div>
        <div class="doodle doodle-heart">❤️</div>
        <div class="doodle doodle-sun">☀️</div>
        <div class="doodle doodle-plane">✈️</div>
        <div class="doodle doodle-balloon">🎈</div>
        <div class="doodle doodle-flower">🌸</div>
        
        <img src="/static/mascot.png" class="mascot-image" id="welcomeMascot" alt="KidClass Assistant" />
      </div>
      <div class="welcome-speech">
        <div class="speech-bubble">${welcomeText}</div>
      </div>
    </div>
  `;

  // Reset navigation tabs
  document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
  document.getElementById('btn-chat').classList.add('active');
  
  const activeItems = document.querySelectorAll('.history-item');
  activeItems.forEach(item => item.classList.remove('active'));
  
  resetInputPlaceholder();
}




// ─── Text To Speech (TTS) ─────────────
function speakText(text, btn) {
  if (!('speechSynthesis' in window)) {
    alert("Text-to-speech playback is not supported in this browser.");
    return;
  }

  // Cancel currently running speech
  if (window.speechSynthesis.speaking) {
    window.speechSynthesis.cancel();
    if (activeSpeakBtn) {
      activeSpeakBtn.innerHTML = '🔊';
      activeSpeakBtn.classList.remove('speaking');
    }

    if (activeSpeakBtn === btn) {
      activeSpeakBtn = null;
      return;
    }
  }

  // Strip XML vendor cards blocks and standard symbols before speaking
  let cleanText = text.replace(/\[VENDOR_START\]([\s\S]*?)\[VENDOR_END\]/g, (match, content) => {
    // Only speak the vendor name and matching reasons
    const nameMatch = content.match(/Name:\s*(.*)/i);
    const whyMatch = content.match(/Why:\s*(.*)/i);
    const name = nameMatch ? nameMatch[1] : '';
    const why = whyMatch ? whyMatch[1] : '';
    return `${name}. ${why}`;
  });

  cleanText = cleanText
    .replace(/<[^>]*>/g, '') // remove HTML tags
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '$1') // keep link text only
    .replace(/[*#_~`•-]/g, '') // remove markdown/bullets
    .replace(/ID:\d+\s*\|\s*/g, ''); // remove IDs

  const utterance = new SpeechSynthesisUtterance(cleanText);
  
  utterance.onstart = () => {
    btn.innerHTML = '⏹️';
    btn.classList.add('speaking');
    activeSpeakBtn = btn;
  };

  utterance.onend = () => {
    btn.innerHTML = '🔊';
    btn.classList.remove('speaking');
    if (activeSpeakBtn === btn) activeSpeakBtn = null;
  };

  utterance.onerror = () => {
    btn.innerHTML = '🔊';
    btn.classList.remove('speaking');
    if (activeSpeakBtn === btn) activeSpeakBtn = null;
  };

  window.speechSynthesis.speak(utterance);
}

// ─── Voice Recording (Speech-to-Text) ───
let mediaRecorder = null;
let audioChunks = [];
let isRecordingFallback = false;

function toggleRecording() {
  // Try real-time browser-native Web Speech API first
  const SpeechRecClass = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (SpeechRecClass) {
    toggleNativeSpeechRecognition(SpeechRecClass);
  } else {
    toggleWhisperFallback();
  }
}

// Browser Native Real-time Speech-To-Text (Zero Latency)
function toggleNativeSpeechRecognition(SpeechRecClass) {
  const recBtn = document.getElementById('recordBtn');
  const input = document.getElementById('userInput');

  if (isRecordingNative) {
    speechRecognition.stop();
    return;
  }

  try {
    speechRecognition = new SpeechRecClass();
    speechRecognition.continuous = true;
    speechRecognition.interimResults = true;
    speechRecognition.lang = 'en-US';

    speechRecognition.onstart = () => {
      isRecordingNative = true;
      recBtn.classList.add('recording');
      recBtn.innerHTML = '🔴';
      recBtn.title = 'Stop voice transcription';
      input.placeholder = 'Listening... Speak now 🎙️';
    };

    let baseText = input.value;
    speechRecognition.onresult = (event) => {
      let interimTranscript = '';
      let finalTranscript = '';

      for (let i = event.resultIndex; i < event.results.length; ++i) {
        if (event.results[i].isFinal) {
          finalTranscript += event.results[i][0].transcript;
        } else {
          interimTranscript += event.results[i][0].transcript;
        }
      }

      input.value = (baseText + " " + finalTranscript + " " + interimTranscript).replace(/\s+/g, ' ').trim();
      autoResize(input);
    };

    speechRecognition.onend = () => {
      isRecordingNative = false;
      recBtn.classList.remove('recording');
      recBtn.innerHTML = '🎤';
      recBtn.title = 'Record Voice Message';
      resetInputPlaceholder();
    };

    speechRecognition.onerror = (e) => {
      console.error("Speech Recognition Error: ", e);
      isRecordingNative = false;
      recBtn.classList.remove('recording');
      recBtn.innerHTML = '🎤';
      resetInputPlaceholder();
    };

    speechRecognition.start();
  } catch (err) {
    console.error("Native speech recognition failed to start, falling back to Whisper:", err);
    toggleWhisperFallback();
  }
}

// Whisper Fallback Audio Recording & Upload
async function toggleWhisperFallback() {
  const recBtn = document.getElementById('recordBtn');
  if (isRecordingFallback) {
    // Stop recording
    mediaRecorder.stop();
    isRecordingFallback = false;
    recBtn.classList.remove('recording');
    recBtn.title = 'Record Voice Message';
    recBtn.innerHTML = '🎤';
    showTypingIndicatorForVoice();
  } else {
    // Start recording
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      alert("Audio recording is not supported in this browser/device setup.");
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      audioChunks = [];
      mediaRecorder = new MediaRecorder(stream);
      
      mediaRecorder.ondataavailable = (event) => {
        audioChunks.push(event.data);
      };

      mediaRecorder.onstop = async () => {
        const audioBlob = new Blob(audioChunks, { type: 'audio/webm' });
        stream.getTracks().forEach(track => track.stop()); // close microphone
        await uploadVoiceFile(audioBlob);
      };

      mediaRecorder.start();
      isRecordingFallback = true;
      recBtn.classList.add('recording');
      recBtn.title = 'Stop Recording & Transcribe';
      recBtn.innerHTML = '🔴';
    } catch (err) {
      console.error("Microphone access failed:", err);
      alert("Could not access microphone. Please check website permissions.");
    }
  }
}

function showTypingIndicatorForVoice() {
  const input = document.getElementById('userInput');
  input.placeholder = 'Transcribing voice message... 🎙️';
  input.disabled = true;
}

function resetInputPlaceholder() {
  const input = document.getElementById('userInput');
  input.placeholder = "Type your message... (e.g. 'My child loves soccer and wants to join a class')";
  input.disabled = false;
  input.focus();
}

async function uploadVoiceFile(blob) {
  const formData = new FormData();
  formData.append('file', blob, 'voice.webm');

  try {
    const res = await fetch('/api/voice', {
      method: 'POST',
      body: formData
    });
    const data = await res.json();
    resetInputPlaceholder();

    if (data.text) {
      const input = document.getElementById('userInput');
      // DO NOT send message immediately. Let the parent edit!
      input.value = (input.value + " " + data.text).trim();
      autoResize(input);
    } else if (data.error) {
      alert("Transcription error: " + data.error);
    }
  } catch (err) {
    console.error("Audio upload failed:", err);
    resetInputPlaceholder();
    alert("Connection error transcribing voice audio.");
  }
}

// ───────────────────────────────────────
// Saved Bookmarked Vendors Manager
// ───────────────────────────────────────
function getBookmarks() {
  try {
    return JSON.parse(localStorage.getItem(KEY_BOOKMARKS)) || [];
  } catch (e) {
    return [];
  }
}

function isBookmarked(id, name) {
  const bookmarks = getBookmarks();
  return bookmarks.some(b => b.id === id && b.name === name);
}

function toggleBookmark(id, name, encodedOrRaw, btnEl) {
  if (window.event) window.event.stopPropagation();
  let bookmarks = getBookmarks();
  const bookmarked = isBookmarked(id, name);

  if (bookmarked) {
    bookmarks = bookmarks.filter(b => !(String(b.id) === String(id) && b.name === name));
    if (btnEl) btnEl.classList.remove('bookmarked');
    if (document.getElementById('panel-saved').classList.contains('active')) {
      const card = btnEl.closest('.vendor-card-v2');
      if (card) card.remove();
    }
  } else {
    let vendorObj;
    try {
      // Try URL-encoded JSON first (new format), then fall back to HTML-escaped (old format)
      vendorObj = JSON.parse(decodeURIComponent(encodedOrRaw));
    } catch (e1) {
      try {
        const decoded = encodedOrRaw.replace(/&quot;/g, '"').replace(/&apos;/g, "'");
        vendorObj = JSON.parse(decoded);
      } catch (e2) {
        console.error('toggleBookmark: failed to parse vendor data', e2);
        return;
      }
    }
    vendorObj.savedAt = new Date().toISOString();
    bookmarks.push(vendorObj);
    if (btnEl) btnEl.classList.add('bookmarked');
  }

  localStorage.setItem(KEY_BOOKMARKS, JSON.stringify(bookmarks));

  // Sync heart state across all visible cards with the same vendor
  document.querySelectorAll(`.vendor-card-v2[data-vendor-id="${id}"]`).forEach(card => {
    const btn = card.querySelector('.vc-bookmark');
    if (btn) btn.classList.toggle('bookmarked', !bookmarked);
  });

  document.getElementById('saved-count').textContent = bookmarks.length;
}

function loadSavedVendors() {
  filterSavedVendors();
}

function filterSavedVendors() {
  const q = document.getElementById('savedSearch').value.toLowerCase();
  const cat = document.getElementById('savedCategoryFilter').value.toLowerCase();
  const sort = document.getElementById('savedSort').value;
  
  let bookmarks = getBookmarks();

  // Search filter
  bookmarks = bookmarks.filter(b => {
    const matchQ = !q || b.name.toLowerCase().includes(q) || b.category.toLowerCase().includes(q) || b.address.toLowerCase().includes(q);
    const matchCat = !cat || b.category.toLowerCase().includes(cat);
    return matchQ && matchCat;
  });

  // Sort
  if (sort === 'alpha') {
    bookmarks.sort((a, b) => a.name.localeCompare(b.name));
  } else {
    // default/recent sorting
    bookmarks.sort((a, b) => new Date(b.savedAt) - new Date(a.savedAt));
  }

  document.getElementById('saved-count').textContent = getBookmarks().length;
  renderSavedList(bookmarks);
}

function renderSavedList(bookmarks) {
  const grid = document.getElementById('savedGrid');
  if (!bookmarks.length) {
    grid.innerHTML = '<p style="color:var(--text-muted);grid-column:1/-1;">No saved vendors match your filters.</p>';
    return;
  }

  grid.innerHTML = bookmarks.map(b => {
    return createVendorCardHtml(b);
  }).join('');
}


// ───────────────────────────────────────
// Conversation History Manager (Sidebar)
// ───────────────────────────────────────
function getAllConversations() {
  try {
    return JSON.parse(localStorage.getItem(KEY_HISTORY)) || [];
  } catch (e) {
    return [];
  }
}

function getConversation(id) {
  const list = getAllConversations();
  return list.find(c => c.id === id);
}

function saveConversation(chatObj) {
  const list = getAllConversations();
  const idx = list.findIndex(c => c.id === chatObj.id);
  if (idx !== -1) {
    list[idx] = chatObj;
  } else {
    list.push(chatObj);
  }
  localStorage.setItem(KEY_HISTORY, JSON.stringify(list));
  renderHistoryList();
}

function startNewConversationWithFirstMsg(firstMsgText) {
  const id = 'chat_' + Date.now();
  currentConversationId = id;

  // Generate automated short title from first 30 chars
  let title = firstMsgText.trim();
  if (title.length > 25) {
    title = title.substring(0, 25) + '...';
  }

  const newChat = {
    id: id,
    title: title,
    timestamp: new Date().toISOString(),
    messages: []
  };

  saveConversation(newChat);
}

function saveCurrentMessage(role, content) {
  if (!currentConversationId) return;
  const chat = getConversation(currentConversationId);
  if (chat) {
    chat.messages.push({ role, content });
    chat.timestamp = new Date().toISOString();
    saveConversation(chat);
  }
}

function openConversation(id) {
  const chat = getConversation(id);
  if (!chat) return;

  currentConversationId = id;
  showPanel('chat');

  // Activate history item class
  document.querySelectorAll('.history-item').forEach(item => {
    item.classList.remove('active');
    if (item.getAttribute('data-chat-id') === id) {
      item.classList.add('active');
    }
  });

  // Render chat messages
  const wrap = document.getElementById('messages');
  wrap.innerHTML = '';
  
  if (chat.messages.length === 0) {
    resetChat();
  } else {
    chat.messages.forEach(msg => {
      addMessage(msg.role === 'user' ? 'user' : 'agent', msg.content);
    });
  }
}

function deleteConversation(id, event) {
  if (event) event.stopPropagation();
  let list = getAllConversations();
  list = list.filter(c => c.id !== id);
  localStorage.setItem(KEY_HISTORY, JSON.stringify(list));
  
  if (currentConversationId === id) {
    resetChat();
  } else {
    renderHistoryList();
  }
}

function renameConversation(id, event) {
  if (event) event.stopPropagation();
  const item = document.querySelector(`.history-item[data-chat-id="${id}"]`);
  if (!item) return;

  const titleEl = item.querySelector('.history-item-title');
  titleEl.setAttribute('contenteditable', 'true');
  titleEl.focus();

  // Highlight all text in titleEl
  const range = document.createRange();
  range.selectNodeContents(titleEl);
  const selection = window.getSelection();
  selection.removeAllRanges();
  selection.addRange(range);

  titleEl.onkeydown = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      titleEl.blur();
    }
  };

  titleEl.onblur = () => {
    titleEl.removeAttribute('contenteditable');
    const newTitle = titleEl.textContent.trim() || 'Untitled Chat';
    const chat = getConversation(id);
    if (chat) {
      chat.title = newTitle;
      saveConversation(chat);
    }
  };
}

function filterHistory() {
  renderHistoryList();
}

function renderHistoryList() {
  const q = document.getElementById('historySearch').value.toLowerCase();
  let list = getAllConversations();

  // Apply search query filter
  if (q) {
    list = list.filter(c => c.title.toLowerCase().includes(q) || c.messages.some(m => m.content.toLowerCase().includes(q)));
  }

  // Sort by date (most recent first)
  list.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));

  // Group by Date Categories: Today, Yesterday, Previous 7 Days, Older
  const today = [];
  const yesterday = [];
  const lastWeek = [];
  const older = [];

  const now = new Date();
  const msInDay = 24 * 60 * 60 * 1000;

  list.forEach(c => {
    const cDate = new Date(c.timestamp);
    const diffTime = now.setHours(0,0,0,0) - cDate.setHours(0,0,0,0);
    const diffDays = Math.floor(diffTime / msInDay);

    if (diffDays === 0) {
      today.push(c);
    } else if (diffDays === 1) {
      yesterday.push(c);
    } else if (diffDays <= 7) {
      lastWeek.push(c);
    } else {
      older.push(c);
    }
  });

  const listEl = document.getElementById('historyList');
  listEl.innerHTML = '';

  renderHistoryGroup(today, 'Today', listEl);
  renderHistoryGroup(yesterday, 'Yesterday', listEl);
  renderHistoryGroup(lastWeek, 'Previous 7 Days', listEl);
  renderHistoryGroup(older, 'Older', listEl);

  if (list.length === 0) {
    listEl.innerHTML = '<p style="color:var(--text-muted);font-size:12px;padding:6px;">No chats found.</p>';
  }
}

function renderHistoryGroup(groupList, label, parentEl) {
  if (groupList.length === 0) return;

  const groupWrap = document.createElement('div');
  groupWrap.className = 'history-date-group';

  const labelEl = document.createElement('div');
  labelEl.className = 'history-date-label';
  labelEl.textContent = label;
  groupWrap.appendChild(labelEl);

  groupList.forEach(c => {
    const active = currentConversationId === c.id ? 'active' : '';
    const item = document.createElement('div');
    item.className = `history-item ${active}`;
    item.setAttribute('data-chat-id', c.id);
    item.onclick = () => openConversation(c.id);

    item.innerHTML = `
      <div class="history-item-left">
        <span class="history-item-icon">💬</span>
        <span class="history-item-title">${c.title}</span>
      </div>
      <div class="history-item-actions">
        <button class="history-action-btn" onclick="renameConversation('${c.id}', event)" title="Rename chat">✏️</button>
        <button class="history-action-btn" onclick="deleteConversation('${c.id}', event)" title="Delete chat">🗑️</button>
      </div>
    `;
    groupWrap.appendChild(item);
  });

  parentEl.appendChild(groupWrap);
}


// ───────────────────────────────────────
// Theme (Light/Dark Mode) Manager
// ───────────────────────────────────────
function initTheme() {
  const persisted = localStorage.getItem(KEY_THEME);
  const isLight = persisted === 'light';
  if (isLight) {
    document.documentElement.classList.add('light-mode');
    updateThemeUI(true);
  } else {
    document.documentElement.classList.remove('light-mode');
    updateThemeUI(false);
  }
}

function toggleTheme() {
  const isLight = document.documentElement.classList.toggle('light-mode');
  localStorage.setItem(KEY_THEME, isLight ? 'light' : 'dark');
  updateThemeUI(isLight);
}

function updateThemeUI(isLight) {
  const btn = document.getElementById('themeToggleBtn');
  if (!btn) return;

  const icon = btn.querySelector('.theme-icon');
  const text = btn.querySelector('.theme-text');
  
  if (isLight) {
    icon.textContent = '☀️';
    text.textContent = 'Light Mode';
  } else {
    icon.textContent = '🌙';
    text.textContent = 'Dark Mode';
  }
}


// ─── Init ─────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  initTheme();
  renderHistoryList();
  
  // Set count in bookmark tab stats
  document.getElementById('saved-count').textContent = getBookmarks().length;

  // Initialize page view (Show Mascot welcome layout)
  resetChat();
  document.getElementById('userInput').focus();
});
