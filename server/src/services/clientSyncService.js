const Client = require('../models/Client');
const { runResourceSync } = require('./syncEngine');

async function syncClients(io) {
  return runResourceSync({
    resource: 'clients',
    apiPath: '/api/clients',
    Model: Client,
    getUpdatedAt: (raw) => raw.updatedAt,
    toUpsertOp: (raw) => ({
      filter: { clientId: raw.clientId },
      update: {
        clientId: raw.clientId,
        name: raw.name,
        pan: raw.pan,
        email: raw.email,
        phone: raw.phone,
        city: raw.city,
        kycStatus: raw.kycStatus,
        bseUpdatedAt: raw.updatedAt,
        bseCreatedAt: raw.createdAt,
      },
    }),
    io,
  });
}

module.exports = { syncClients };
