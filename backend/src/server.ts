import 'dotenv/config';
import http from 'http';
import mongoose from 'mongoose';
import Redis from 'ioredis';
import app from './app';
import { wsManager } from './websocket/manager';

const PORT = parseInt(process.env.PORT || '4000');
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/vedaai';
const REDIS_URL = process.env.REDIS_URL || 'redis://localhost:6379';

const server = http.createServer(app);

wsManager.init(server);

// Subscribe to Redis pub/sub for worker broadcast events
const subClient = new Redis(REDIS_URL, { maxRetriesPerRequest: null });
subClient.subscribe('ws:broadcast', (err) => {
  if (err) console.error('Redis subscribe error:', err);
  else console.log('Subscribed to ws:broadcast channel');
});

subClient.on('message', (channel: string, message: string) => {
  if (channel === 'ws:broadcast') {
    try {
      const data = JSON.parse(message);
      const { assignmentId, ...payload } = data;
      if (assignmentId) {
        wsManager.broadcast(assignmentId, payload);
      }
    } catch {
      // ignore
    }
  }
});

async function start() {
  try {
    await mongoose.connect(MONGODB_URI);
    console.log('MongoDB connected');

    server.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
      console.log(`WebSocket available at ws://localhost:${PORT}/ws`);
    });
  } catch (err) {
    console.error('Failed to start server:', err);
    process.exit(1);
  }
}

start();
