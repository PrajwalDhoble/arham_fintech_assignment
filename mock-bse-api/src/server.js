require('dotenv').config();
const express = require('express');
const cors = require('cors');
const morgan = require('morgan');

const { buildSeed } = require('./data/seed');
const { bseFlakiness } = require('./middleware/simulateNetwork');
const clientsRoute = require('./routes/clients');
const tradesRoute = require('./routes/trades');
const internalRoute = require('./routes/internal');
const adminRoute = require('./routes/admin');

const PORT = process.env.PORT || 4001;

const store = buildSeed({
  numClients: Number(process.env.SEED_CLIENTS || 300),
  numTrades: Number(process.env.SEED_TRADES || 5000),
  numEmployees: Number(process.env.SEED_EMPLOYEES || 20),
});

const app = express();
app.use(cors());
app.use(express.json());
app.use(morgan('dev'));
app.use(bseFlakiness());

app.get('/health', (req, res) => res.json({ ok: true, service: 'mock-bse-api', time: Date.now() }));

// BSE Exchange API - slow, paginated, ~20% mid-pull failures
app.use('/api/clients', clientsRoute(store));
app.use('/api/trades', tradesRoute(store));

// Internal application API - instant, reliable
app.use('/api/internal', internalRoute(store));

// Live-tune the simulator (dev/demo convenience)
app.use('/api/admin', adminRoute);

app.listen(PORT, () => {
  console.log(`[mock-bse-api] listening on http://localhost:${PORT}`);
  console.log(`[mock-bse-api] seeded ${store.clients.length} clients, ${store.trades.length} trades, ${store.employees.length} employees, ${store.mappings.length} mappings`);
});
