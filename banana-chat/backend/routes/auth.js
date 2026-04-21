const express = require('express');
const crypto = require('crypto');
const store = require('../store');

const router = express.Router();

function normalize(v) {
  return String(v || '').trim().toLowerCase();
}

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

function createUser({ username, password, name }) {
  const u = normalize(username);
  if (!u || !password) return { error: 'Username and password required' };
  if (store.usersByName.has(u)) return { error: 'Duplicate name found! Choose another username.' };

  const user = {
    userId: `${u}-${crypto.randomBytes(4).toString('hex')}`,
    username: u,
    name: name || u.charAt(0).toUpperCase() + u.slice(1),
    password: String(password),
    createdAt: Date.now(),
  };

  store.usersById.set(user.userId, user);
  store.usersByName.set(u, user.userId);
  ensureFriendsSet(user.userId);

  return { user };
}

router.post('/signup', (req, res) => {
  const { username, password, name } = req.body || {};
  const result = createUser({ username, password, name });

  if (result.error) {
    return res.status(400).json({ error: result.error });
  }

  return res.json({ success: true, user: publicUser(result.user) });
});

router.post('/login', (req, res) => {
  const { username, password } = req.body || {};
  const u = normalize(username);
  const userId = store.usersByName.get(u);
  const user = userId ? store.usersById.get(userId) : null;

  if (!user || String(user.password) !== String(password || '')) {
    return res.status(401).json({ error: 'Invalid username or password' });
  }

  return res.json({ success: true, user: publicUser(user) });
});

module.exports = router;