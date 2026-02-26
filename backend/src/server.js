// FILE: backend/src/server.js
const app = require('./app');

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`🚀 IFIS Server running on http://localhost:${PORT}`);
  console.log(`📖 API Base: http://localhost:${PORT}/api`);
});
