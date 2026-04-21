const store = global.__BANANA_CHAT_STORE__ || (global.__BANANA_CHAT_STORE__ = {
  usersById: new Map(),
  usersByName: new Map(),
  friendsByUserId: new Map(),
  messagesByChatKey: new Map(),
  socketsByUserId: new Map(),
});

module.exports = store;