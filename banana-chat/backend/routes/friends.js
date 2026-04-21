const express = require('express');
const store = require('../store');

const router = express.Router();

function publicUser(user) {
  if (!user) return null;
  const { password, ...safe } = user;
  return safe;
}

function ensureFriendsSet(userId) {
  if (!store.friendsByUserId.has(userId)) {
    store.friendsByUserId.set(userId, new Set());
  }
  return store.friendsByUserId.get(userId);
}

function makeChatKey(a, b) {
  return [a, b].filter(Boolean).sort().join('__');
}

router.get('/:userId', (req, res) => {
  const userId = req.params.userId;
  const friendIds = [...(store.friendsByUserId.get(userId) || new Set())];
  const friends = friendIds
    .map((id) => store.usersById.get(id))
    .filter(Boolean)
    .map(publicUser);

  res.json({ success: true, friends });
});

router.post('/add', (req, res) => {
  const { userId, friendId } = req.body || {};

  if (!userId || !friendId) {
    return res.status(400).json({ error: 'userId and friendId are required' });
  }

  const me = store.usersById.get(userId);
  const friend = store.usersById.get(friendId);

  if (!me || !friend) {
    return res.status(404).json({ error: 'User not found' });
  }

  ensureFriendsSet(userId).add(friendId);
  ensureFriendsSet(friendId).add(userId);

  const io = req.app.get('io');
  const payload = {
    userId,
    friendId,
    chatKey: makeChatKey(userId, friendId),
    friend: publicUser(friend),
    me: publicUser(me),
  };

  if (io) {
    io.to(`user:${userId}`).emit('friend:added', payload);
    io.to(`user:${friendId}`).emit('friend:added', payload);
  }

  const friends = [...(store.friendsByUserId.get(userId) || new Set())]
    .map((id) => store.usersById.get(id))
    .filter(Boolean)
    .map(publicUser);

  return res.json({ success: true, friends, chatKey: payload.chatKey });
});

module.exports = router;