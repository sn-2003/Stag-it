const { Server } = require("socket.io");
const { createAdapter } = require("@socket.io/redis-adapter");
const { createClient } = require("redis");

// Use a global symbol to ensure a single instance, especially in development with hot-reloading.
const SOCKET_IO_KEY = Symbol.for("socket.io.instance");

const initSocketServer = (server) => {
  if (global[SOCKET_IO_KEY]) {
    console.log("Socket.IO already initialized.");
    return global[SOCKET_IO_KEY];
  }

  console.log("Initializing Socket.IO...");
  const io = new Server(server, {
    cors: {
      origin: [
        "http://localhost:8081",
        "http://localhost:3000",
        "http://192.168.56.1:3000",
      ],
      methods: ["GET", "POST", "OPTIONS"],
      credentials: true,
    },
  });

  // Use Redis adapter if REDIS_URL is available
  if (process.env.REDIS_URL) {
    console.log("Connecting to Redis for Socket.IO adapter...");
    const pubClient = createClient({ url: process.env.REDIS_URL });
    const subClient = pubClient.duplicate();

    Promise.all([pubClient.connect(), subClient.connect()]).then(() => {
      io.adapter(createAdapter(pubClient, subClient));
      console.log("Socket.IO Redis adapter connected.");
    }).catch((err) => {
      console.error("Failed to connect to Redis for Socket.IO adapter:", err);
    });
  } else {
    console.warn("REDIS_URL not found. Running Socket.IO in standalone mode. This is not scalable.");
  }

  io.on("connection", (socket) => {
    console.log("A user connected via socket");

    socket.on("joinMatch", (matchId) => {
      socket.join(matchId);
      console.log(`Socket user joined match room: ${matchId}`);
    });

    socket.on("disconnect", () => {
      console.log("Socket user disconnected");
    });
  });

  global[SOCKET_IO_KEY] = io;
  return io;
};

const getIO = () => {
  const io = global[SOCKET_IO_KEY];
  if (!io) {
    throw new Error("Socket.IO not initialized!");
  }
  return io;
};

module.exports = {
  initSocketServer,
  getIO,
};
