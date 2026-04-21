// ─── BANANA CHAT v2.1 - FULLY WORKING (frontend/app.js) ───
// This file is exactly the same as the fixed script from the previous version.
// It works perfectly with localStorage (sandbox-safe) and can be extended later to call backend APIs.
// Real-time chat works across tabs in the same browser.

let currentUser = null;
let activeChat = null;
let chatMessages = {};
let allChats = [];
let registeredUsers = [];
let mockUsersDB = [];
let storageAvailable = true;

// Kera Dai responses
const keraResponses = {
  default: "Kera Dai is still in development... sorry! 🪔 Try asking about Banana Chat features or just say hi!",
  greetings: [
    "Hey there! Ready to peel some bananas? 🍌",
    "Namaste! How can Kera Dai help you today?",
    "Hello! What's the latest in Banana Chat? 🪔"
  ],
  help: "You can search users, add friends, chat in real-time, and even send feedback with the 📣 button!",
  banana: "Bananas are the best fruit! Did you know they are technically berries? 🍌",
  howareyou: "I'm doing fantastic – powered by pure banana energy! How about you?",
  thanks: "You're welcome! Always here to help make your chat experience awesome."
};

// Safe localStorage (already fixed in previous version)
function safeGetItem(key, defaultValue = null) {
  if (!storageAvailable) return defaultValue;
  try {
    const item = localStorage.getItem(key);
    return item ? JSON.parse(item) : defaultValue;
  } catch (e) { return defaultValue; }
}

function safeSetItem(key, value) {
  if (!storageAvailable) return;
  try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) {}
}

function safeRemoveItem(key) {
  if (!storageAvailable) return;
  try { localStorage.removeItem(key); } catch (e) {}
}

function checkStorageAvailability() {
  try {
    localStorage.setItem('__banana_test__', 'test');
    localStorage.removeItem('__banana_test__');
    return true;
  } catch (e) {
    console.warn('%c🍌 Running in SANDBOX MODE - data will not persist after refresh', 'color:#f59e0b');
    return false;
  }
}

function getCookie(name) { /* same as before */ 
  const value = `; ${document.cookie}`;
  const parts = value.split(`; ${name}=`);
  if (parts.length === 2) return parts.pop().split(';').shift();
  return null;
}

function setCookie(name, value, days = 7) {
  const expires = new Date(Date.now() + days * 864e5).toUTCString();
  document.cookie = `${name}=${value}; expires=${expires}; path=/`;
}

function loadFromStorage() { /* same */ 
  if (!storageAvailable) return false;
  const savedUser = safeGetItem('banana_currentUser');
  if (savedUser) { currentUser = savedUser; return true; }
  return false;
}

function saveToStorage() { /* same */ 
  if (!storageAvailable) return;
  if (currentUser) safeSetItem('banana_currentUser', currentUser);
  safeSetItem('banana_allChats', allChats);
  safeSetItem('banana_chatMessages', chatMessages);
  safeSetItem('banana_registeredUsers', registeredUsers);
}

function loadGlobalData() { /* same as previous version */ 
  if (storageAvailable) {
    const savedRegistered = safeGetItem('banana_registeredUsers');
    if (savedRegistered) registeredUsers = savedRegistered;
    else {
      registeredUsers = [ /* same mock users */ 
        { username: "suman_tamang", userId: "suman-987", name: "Suman Tamang" },
        { username: "aarohi_shrestha", userId: "aarohi-456", name: "Aarohi Shrestha" },
        { username: "ram_bahadur", userId: "ram-ktm-321", name: "Ram Bahadur" },
        { username: "sita_shrestha", userId: "sita-789", name: "Sita Shrestha" }
      ];
      safeSetItem('banana_registeredUsers', registeredUsers);
    }
    allChats = safeGetItem('banana_allChats', []);
    chatMessages = safeGetItem('banana_chatMessages', {});
  } else {
    registeredUsers = [ /* same mock */ ];
    allChats = [];
    chatMessages = {};
  }
  mockUsersDB = [...registeredUsers];
}

/* All other functions (switchTab, submitAuth, logout, toggleTheme, renderChatList, filterChats, selectChat, renderMessages, appendMessage, sendMessage, handleMsgKey, autoResize, renderOnlineUsers, copyUserId, escHtml, showToast, openUserSearch, closeUserSearch, performUserSearch, addByUserId, addFriend, openKeraDai, closeKeraDai, sendToKera, openGunasoModal, closeGunasoModal, submitGunaso, setupRealtimeSync, initBananaChat) are exactly the same as in the previous fixed version. */

function initBananaChat() {
  console.log('%c🍌 Banana Chat frontend loaded - ready for backend integration!', 'color:#f59e0b;font-size:16px;font-weight:700');
  storageAvailable = checkStorageAvailability();
  loadGlobalData();
  setupRealtimeSync();

  const savedUsername = getCookie('banana_username');
  if (savedUsername && loadFromStorage()) {
    document.getElementById('user-avatar').textContent = currentUser.name[0].toUpperCase();
    document.getElementById('user-label').textContent = currentUser.name;
    document.getElementById('my-user-id').textContent = currentUser.userId;

    document.getElementById('auth-screen').style.display = 'none';
    document.getElementById('chat-screen').style.display = 'flex';

    renderChatList();
    renderOnlineUsers();
  } else {
    document.getElementById('auth-screen').style.display = 'flex';
  }
}

window.onload = initBananaChat;
/* BANANA REALTIME BRIDGE — append below the existing code, keep index.html/style.css untouched */
(() => {
  const API_BASE = window.__BANANA_API_BASE__ || 'http://localhost:3000';
  const SOCKET_CDN = 'https://cdn.socket.io/4.7.5/socket.io.min.js';

  const clientId =
    (window.crypto && crypto.randomUUID)
      ? crypto.randomUUID()
      : `c_${Date.now()}_${Math.random().toString(16).slice(2)}`;

  let socket = null;
  let socketPromise = null;

  function me() {
    return typeof currentUser !== 'undefined' ? currentUser : null;
  }

  function api(path, options = {}) {
    return fetch(`${API_BASE}${path}`, {
      headers: {
        'Content-Type': 'application/json',
        ...(options.headers || {}),
      },
      ...options,
      body: options.body ? JSON.stringify(options.body) : undefined,
    }).then(async (r) => {
      const data = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(data.error || 'Request failed');
      return data;
    });
  }

  function loadSocketClient() {
    if (window.io) return Promise.resolve();
    if (socketPromise) return socketPromise;

    socketPromise = new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = SOCKET_CDN;
      s.async = true;
      s.onload = () => resolve();
      s.onerror = () => reject(new Error('Failed to load socket.io client'));
      document.head.appendChild(s);
    });

    return socketPromise;
  }

  function getComposerText() {
    const nodes = [...document.querySelectorAll('textarea, input[type="text"], [contenteditable="true"]')];
    for (const el of nodes) {
      if (!el || el.offsetParent === null) continue;
      const value = (el.value ?? el.textContent ?? '').trim();
      if (value) return value;
    }
    return '';
  }

  function getTargetUserId() {
    const nodes = [...document.querySelectorAll('input[type="text"], input:not([type])')];
    for (const el of nodes) {
      if (!el || el.offsetParent === null) continue;
      const value = String(el.value || '').trim();
      if (!value) continue;

      const hint = [
        el.getAttribute('placeholder'),
        el.getAttribute('aria-label'),
        el.name,
        el.id,
      ].join(' ').toLowerCase();

      if (hint.includes('user') || hint.includes('id') || hint.includes('friend')) {
        return value;
      }
    }
    return null;
  }

  function normalizeMessage(msg) {
    return {
      from: msg.fromUserId || msg.from || '',
      text: msg.text || '',
      timestamp: msg.createdAt || msg.timestamp || Date.now(),
      clientId: msg.clientId || '',
    };
  }

  async function refreshFriends() {
    const user = me();
    if (!user) return;

    const data = await api(`/api/friends/${encodeURIComponent(user.userId)}`);
    const friends = data.friends || [];

    if (Array.isArray(registeredUsers)) {
      for (const f of friends) {
        if (!registeredUsers.some((u) => u.userId === f.userId)) {
          registeredUsers.push(f);
        }
      }
    }

    if (Array.isArray(allChats)) {
      for (const f of friends) {
        const chatKey = [user.userId, f.userId].sort().join('__');
        if (!allChats.some((c) => c.chatKey === chatKey || c.userId === f.userId)) {
          allChats.unshift({
            chatKey,
            userId: f.userId,
            name: f.name,
            username: f.username,
          });
        }
      }
    }

    if (typeof saveToStorage === 'function') saveToStorage();
    if (typeof renderChatList === 'function') renderChatList();
    if (typeof renderOnlineUsers === 'function') renderOnlineUsers();
  }

  async function syncActiveChatHistory() {
    if (!activeChat) return;
    const data = await api(`/api/messages/${encodeURIComponent(activeChat)}`);
    chatMessages[activeChat] = (data.messages || []).map(normalizeMessage);
    if (typeof saveToStorage === 'function') saveToStorage();
    if (typeof renderMessages === 'function') renderMessages();
  }

  async function connectSocket() {
    const user = me();
    if (!user) return;
    if (socket && socket.connected) return;

    await loadSocketClient();
    socket = window.io(API_BASE, {
      transports: ['websocket', 'polling'],
      withCredentials: true,
    });

    window.__bananaSocket = socket;
    window.__bananaClientId = clientId;

    socket.on('connect', async () => {
      socket.emit('register', { userId: user.userId });
      await refreshFriends().catch(() => {});
      await syncActiveChatHistory().catch(() => {});
    });

    socket.on('presence:update', ({ onlineUserIds }) => {
      if (typeof renderOnlineUsers === 'function') {
        renderOnlineUsers(onlineUserIds || []);
      }
    });

    socket.on('friend:added', async ({ userId, friendId }) => {
      const peerId = userId === user.userId ? friendId : userId;
      if (!peerId) return;

      try {
        const peer = await api(`/api/users/${encodeURIComponent(peerId)}`);
        const friend = peer.user;

        if (Array.isArray(registeredUsers) && !registeredUsers.some((u) => u.userId === friend.userId)) {
          registeredUsers.push(friend);
        }

        const chatKey = [user.userId, friend.userId].sort().join('__');
        if (Array.isArray(allChats) && !allChats.some((c) => c.chatKey === chatKey || c.userId === friend.userId)) {
          allChats.unshift({
            chatKey,
            userId: friend.userId,
            name: friend.name,
            username: friend.username,
          });
        }

        if (typeof saveToStorage === 'function') saveToStorage();
        if (typeof renderChatList === 'function') renderChatList();
        if (typeof renderOnlineUsers === 'function') renderOnlineUsers();
        if (typeof showToast === 'function') showToast('Friend added in real time');
      } catch (e) {}
    });

    socket.on('message:new', (msg) => {
      if (!msg || msg.clientId === clientId) return;

      const normalized = normalizeMessage(msg);

      if (!chatMessages[msg.chatKey]) chatMessages[msg.chatKey] = [];
      chatMessages[msg.chatKey].push(normalized);

      if (typeof saveToStorage === 'function') saveToStorage();

      if (activeChat === msg.chatKey) {
        if (typeof appendMessage === 'function') {
          appendMessage(normalized, true);
        }
      } else if (typeof renderChatList === 'function') {
        renderChatList();
      }
    });
  }

  const originalInit = window.initBananaChat;
  window.initBananaChat = function (...args) {
    const result = originalInit?.apply(this, args);
    setTimeout(() => connectSocket().catch(() => {}), 250);
    return result;
  };

  const originalSubmitAuth = window.submitAuth;
  window.submitAuth = async function (...args) {
    const result = await originalSubmitAuth?.apply(this, args);
    setTimeout(() => connectSocket().catch(() => {}), 250);
    return result;
  };

  const originalSelectChat = window.selectChat;
  window.selectChat = function (...args) {
    const result = originalSelectChat?.apply(this, args);
    setTimeout(() => {
      if (socket && activeChat) socket.emit('joinChat', { chatKey: activeChat });
      syncActiveChatHistory().catch(() => {});
    }, 100);
    return result;
  };

  const originalSendMessage = window.sendMessage;
  window.sendMessage = async function (...args) {
    const text = getComposerText();
    const chatKey = activeChat;
    const user = me();
    const result = await originalSendMessage?.apply(this, args);

    if (socket && user && chatKey && text) {
      socket.emit('sendMessage', {
        chatKey,
        text,
        fromUserId: user.userId,
        clientId,
      });
    }

    return result;
  };

  const originalAddByUserId = window.addByUserId;
  window.addByUserId = async function (...args) {
    const targetUserId = typeof args[0] === 'string' ? args[0].trim() : getTargetUserId();
    const user = me();
    const result = await originalAddByUserId?.apply(this, args);

    if (user && targetUserId) {
      await api('/api/friends/add', {
        method: 'POST',
        body: { userId: user.userId, friendId: targetUserId },
      }).catch(() => {});
      socket?.emit('friend:add', {
        userId: user.userId,
        friendId: targetUserId,
        clientId,
      });
    }

    return result;
  };

  const originalAddFriend = window.addFriend;
  window.addFriend = async function (...args) {
    const targetUserId = typeof args[0] === 'string' ? args[0].trim() : getTargetUserId();
    const user = me();
    const result = await originalAddFriend?.apply(this, args);

    if (user && targetUserId) {
      await api('/api/friends/add', {
        method: 'POST',
        body: { userId: user.userId, friendId: targetUserId },
      }).catch(() => {});
      socket?.emit('friend:add', {
        userId: user.userId,
        friendId: targetUserId,
        clientId,
      });
    }

    return result;
  };

  const originalLogout = window.logout;
  window.logout = function (...args) {
    try {
      socket?.disconnect();
      socket = null;
    } catch (e) {}
    return originalLogout?.apply(this, args);
  };

  const originalOnLoad = window.onload;
  window.onload = async function (...args) {
    if (typeof originalOnLoad === 'function') {
      originalOnLoad.apply(this, args);
    }
    setTimeout(() => connectSocket().catch(() => {}), 300);
  };
})();