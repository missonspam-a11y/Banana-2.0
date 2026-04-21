const crypto = require('crypto');
const store = require('../store');

function ensureSocketSet(userId) {
  if (!store.socketsByUserId.has(userId)) {
    store.socketsByUserId.set(userId, new Set());
  }
  return store.socketsByUserId.get(userId);
}

function onlineUserIds() {
  return [...store.socketsByUserId.keys()];
}

function pushMessage(chatKey, message) {
  if (!store.messagesByChatKey.has(chatKey)) {
    store.messagesByChatKey.set(chatKey, []);
  }
  store.messagesByChatKey.get(chatKey).push(message);
}

module.exports = function attachSocket(io) {
  io.on('connection', (socket) => {
    socket.on('register', ({ userId }) => {
      if (!userId) return;

      socket.data.userId = userId;
      socket.join(`user:${userId}`);

      ensureSocketSet(userId).add(socket.id);
      io.emit('presence:update', { onlineUserIds: onlineUserIds() });
    });

    socket.on('joinChat', ({ chatKey }) => {
      if (!chatKey) return;
      socket.join(`chat:${chatKey}`);
    });

    socket.on('leaveChat', ({ chatKey }) => {
      if (!chatKey) return;
      socket.leave(`chat:${chatKey}`);
    });

    socket.on('sendMessage', (payload, ack) => {
      const chatKey = String(payload?.chatKey || '').trim();
      const text = String(payload?.text || '').trim();
      const fromUserId = String(payload?.fromUserId || socket.data.userId || '').trim();
      const clientId = String(payload?.clientId || '').trim();

      if (!chatKey || !text || !fromUserId) {
        if (typeof ack === 'function') ack({ ok: false });
        return;
      }

      const message = {
        id: crypto.randomUUID(),
        chatKey,
        fromUserId,
        text,
        clientId,
        createdAt: Date.now(),
      };

      pushMessage(chatKey, message);

      io.to(`chat:${chatKey}`).emit('message:new', message);

      if (typeof ack === 'function') ack({ ok: true, message });
    });

    socket.on('disconnect', () => {
      const userId = socket.data.userId;
      if (userId && store.socketsByUserId.has(userId)) {
        const set = store.socketsByUserId.get(userId);
        set.delete(socket.id);
        if (set.size === 0) store.socketsByUserId.delete(userId);
      }
      io.emit('presence:update', { onlineUserIds: onlineUserIds() });
    });
  });
};