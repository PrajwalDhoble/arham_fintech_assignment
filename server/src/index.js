const http = require('http');
const express = require('express');
const cors = require('cors');
const morgan = require('morgan');

const { port } = require('./config/env');
const { connectDb } = require('./config/db');
const { initSockets } = require('./sockets');
const { startOrchestrator } = require('./services/syncOrchestrator');

const authRoutes = require('./routes/auth');
const clientsRoutes = require('./routes/clients');
const tradesRoutes = require('./routes/trades');
const employeesRoutes = require('./routes/employees');
const mappingsRoutes = require('./routes/mappings');
const incentivesRoutes = require('./routes/incentives');
const syncRoutes = require('./routes/sync');

async function main() {
  await connectDb();

  const app = express();
  app.use(cors());
  app.use(express.json());
  app.use(morgan('dev'));

  const httpServer = http.createServer(app);
  const io = initSockets(httpServer);
  app.set('io', io);

  app.get('/health', (req, res) => res.json({ ok: true, service: 'arham-portal-server', time: Date.now() }));

  app.use('/api/auth', authRoutes);
  app.use('/api/clients', clientsRoutes);
  app.use('/api/trades', tradesRoutes);
  app.use('/api/employees', employeesRoutes);
  app.use('/api/mappings', mappingsRoutes);
  app.use('/api/incentives', incentivesRoutes);
  app.use('/api/sync', syncRoutes);

  // Centralized error handler so a thrown error never returns HTML/hangs
  app.use((err, req, res, next) => { // eslint-disable-line no-unused-vars
    console.error(err);
    res.status(500).json({ error: 'INTERNAL_ERROR', message: err.message });
  });

  httpServer.listen(port, () => {
    console.log(`[server] listening on http://localhost:${port}`);
  });

  // Background sync is fully decoupled from the request/response cycle -
  // this is what lets every screen respond in well under a second regardless
  // of how BSE is currently behaving.
  startOrchestrator(io);
}

main().catch((err) => {
  console.error('[server] fatal startup error', err);
  process.exit(1);
});
