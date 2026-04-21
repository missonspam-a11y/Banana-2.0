const express = require('express');
const store = require('../store');

const router = express.Router();

router.get('/:chatKey', (req, res) => {
  const chatKey = req.params.chatKey;
  const messages = store.messagesByChatKey.get(chatKey) || [];
  res.json({ success: true, messages });
});

module.exports = router;