const express = require('express');
const router = express.Router();

module.exports = function (store) {
  // Instant, reliable - no delay, no simulated failures (represents our own app).
  router.get('/employees', (req, res) => {
    res.json({ data: store.employees, totalRecords: store.employees.length, serverTime: Date.now() });
  });

  router.get('/mappings', (req, res) => {
    res.json({ data: store.mappings, totalRecords: store.mappings.length, serverTime: Date.now() });
  });

  return router;
};
