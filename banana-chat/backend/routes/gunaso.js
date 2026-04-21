const express = require('express');
const router = express.Router();

let feedbacks = [];

router.post('/', (req, res) => {
  const { text, username } = req.body;
  if (!text) return res.status(400).json({ error: "Feedback text is required" });

  const feedback = {
    id: Date.now(),
    username: username || "anonymous",
    text,
    time: new Date()
  };
  feedbacks.push(feedback);
  console.log("📣 New Gunaso:", feedback);
  res.json({ success: true, message: "Thank you! Feedback received." });
});

module.exports = router;