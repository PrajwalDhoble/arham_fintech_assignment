const { Server } = require('socket.io');

function initSockets(httpServer) {
  const io = new Server(httpServer, {
    cors: { origin: '*' },
  });

  io.on('connection', (socket) => {
    socket.emit('connected', { at: Date.now() });
    socket.on('disconnect', () => {});
  });

  return io;
}

module.exports = { initSockets };
