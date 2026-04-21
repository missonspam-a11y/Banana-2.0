const express = require('express');
const store = require('../store');

const router = express.Router();

function publicUser(user) {
  if (!user) return null;
  const { password, ...safe } = user;
  return safe;
}

router.get('/search', (req, res) => {
  const q = String(req.query.q || '').trim().toLowerCase();
  const results = [...store.usersById.values()]
    .filter((u) =>
      !q ||
      u.username.includes(q) ||
      u.name.toLowerCase().includes(q) ||
      u.userId.toLowerCase().includes(q)
    )
    .map(publicUser);

  res.json({ success: true, users: results });
});

router.get('/:userId', (req, res) => {
  const user = store.usersById.get(req.params.userId);
  if (!user) return res.status(404).json({ error: 'User not found' });
  res.json({ success: true, user: publicUser(user) });
});

module.exports = router;