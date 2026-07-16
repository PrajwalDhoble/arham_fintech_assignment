// Deterministic-ish fake data generator (no external faker dep, so `npm install`
// has zero network-fragile transitive deps beyond express/cors/morgan/dotenv).

const CITIES = ['Mumbai', 'Nagpur', 'Pune', 'Delhi', 'Bengaluru', 'Chennai', 'Kolkata', 'Ahmedabad', 'Jaipur', 'Indore'];
const FIRST_NAMES = ['Aarav', 'Vivaan', 'Aditya', 'Vihaan', 'Arjun', 'Sai', 'Reyansh', 'Krishna', 'Ishaan', 'Rohan',
  'Ananya', 'Diya', 'Saanvi', 'Aadhya', 'Kiara', 'Myra', 'Anika', 'Navya', 'Riya', 'Sara'];
const LAST_NAMES = ['Sharma', 'Verma', 'Gupta', 'Iyer', 'Reddy', 'Nair', 'Patel', 'Mehta', 'Joshi', 'Kulkarni',
  'Agarwal', 'Bhatt', 'Chatterjee', 'Deshmukh', 'Rao'];
const SYMBOLS = ['RELIANCE', 'TCS', 'HDFCBANK', 'INFY', 'ICICIBANK', 'SBIN', 'BHARTIARTL', 'ITC', 'LT', 'HCLTECH',
  'AXISBANK', 'KOTAKBANK', 'MARUTI', 'SUNPHARMA', 'TITAN', 'WIPRO', 'ADANIENT', 'NTPC', 'ONGC', 'TATASTEEL'];

// Simple seeded PRNG (mulberry32) so re-seeding is reproducible across restarts.
function mulberry32(seed) {
  return function () {
    seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const rand = mulberry32(42);
const pick = (arr) => arr[Math.floor(rand() * arr.length)];
const randInt = (min, max) => Math.floor(rand() * (max - min + 1)) + min;
const pad = (n, len) => String(n).padStart(len, '0');

function buildSeed({ numClients, numTrades, numEmployees }) {
  const now = Date.now();

  // Employees (internal app - always available)
  const employees = [];
  for (let i = 1; i <= numEmployees; i++) {
    const first = pick(FIRST_NAMES);
    const last = pick(LAST_NAMES);
    employees.push({
      employeeId: `EMP${pad(i, 3)}`,
      name: `${first} ${last}`,
      email: `${first}.${last}${i}@arhamfintech.ai`.toLowerCase(),
      role: i === 1 ? 'MANAGEMENT' : (i <= 3 ? 'MANAGEMENT' : 'RM'),
      designation: i <= 3 ? 'Management' : 'Relationship Manager',
      updatedAt: now,
    });
  }

  // Clients (BSE - slow/flaky to fetch)
  const clients = [];
  for (let i = 1; i <= numClients; i++) {
    const first = pick(FIRST_NAMES);
    const last = pick(LAST_NAMES);
    const createdAt = now - randInt(1, 900) * 86400000;
    clients.push({
      clientId: `CLI${pad(i, 5)}`,
      name: `${first} ${last}`,
      pan: `${pick(['AAA', 'ABC', 'BCD', 'XYZ'])}${randInt(1000, 9999)}${pick(['A', 'B', 'C'])}`,
      email: `${first}.${last}${i}@example.com`.toLowerCase(),
      phone: `9${randInt(100000000, 999999999)}`,
      city: pick(CITIES),
      kycStatus: pick(['VERIFIED', 'VERIFIED', 'VERIFIED', 'PENDING', 'REJECTED']),
      createdAt,
      updatedAt: createdAt,
    });
  }

  // Employee <-> Client mappings (internal app). Every client mapped to exactly
  // one RM; RMs get a roughly even split.
  const rms = employees.filter(e => e.role === 'RM');
  const mappings = clients.map((c, idx) => ({
    employeeId: rms[idx % rms.length].employeeId,
    clientId: c.clientId,
  }));

  // Trades (BSE - slow/flaky to fetch)
  const trades = [];
  for (let i = 1; i <= numTrades; i++) {
    const client = pick(clients);
    const tradeDate = now - randInt(0, 365) * 86400000;
    const qty = randInt(1, 500);
    const price = randInt(50, 4000) + rand();
    const value = qty * price;
    const brokerage = Math.round(value * 0.0005 * 100) / 100; // 0.05% brokerage
    trades.push({
      tradeId: `TRD${pad(i, 6)}`,
      clientId: client.clientId,
      symbol: pick(SYMBOLS),
      side: rand() > 0.5 ? 'BUY' : 'SELL',
      quantity: qty,
      price: Math.round(price * 100) / 100,
      value: Math.round(value * 100) / 100,
      brokerage,
      exchange: 'BSE',
      tradeDate,
      updatedAt: tradeDate,
    });
  }
  trades.sort((a, b) => a.tradeDate - b.tradeDate);

  return { employees, clients, mappings, trades };
}

module.exports = { buildSeed };
