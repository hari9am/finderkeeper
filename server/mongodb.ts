import mongoose from 'mongoose';

let connectionPromise: Promise<void> | null = null;

export async function connectToMongoDB() {
  // Check actual mongoose connection state (0=disconnected, 1=connected, 2=connecting, 3=disconnecting)
  const state = mongoose.connection.readyState;
  if (state === 1) return; // already connected
  if (state === 2) return connectionPromise!; // connecting in progress

  if (!process.env.MONGODB_URI) {
    console.warn("⚠️ MONGODB_URI not set. Running without database connection.");
    return;
  }

  const MONGODB_URI = process.env.MONGODB_URI.trim();
  console.log(`📡 MONGODB_URI (trimmed) starts with: ${MONGODB_URI.substring(0, 15)}... (Length: ${MONGODB_URI.length})`);

  connectionPromise = (async () => {
    try {
      await mongoose.connect(MONGODB_URI, {
        dbName: 'finderskeepers',
        ssl: true,
        tls: true,
        tlsInsecure: false,
        authSource: 'admin',
        retryWrites: true,
        w: 'majority',
        serverSelectionTimeoutMS: 10000,
        connectTimeoutMS: 10000,
        socketTimeoutMS: 45000,
        // Keep alive across serverless warm containers
        maxPoolSize: 10,
        minPoolSize: 1,
        maxIdleTimeMS: 60000,
      });
      console.log('✅ Connected to MongoDB');
    } catch (error) {
      connectionPromise = null;
      console.error('❌ MongoDB connection error:', error);
      console.warn('⚠️ Continuing without database connection. Some features may not work.');
    }
  })();

  return connectionPromise;
}

// Reset promise on disconnect so next call reconnects
mongoose.connection.on('disconnected', () => {
  connectionPromise = null;
  console.log('MongoDB disconnected — will reconnect on next request');
});

mongoose.connection.on('error', (error) => {
  connectionPromise = null;
  console.error('MongoDB error:', error);
});

// Ensure reconnect is called before any DB operation in serverless
export async function ensureMongoConnected() {
  await connectToMongoDB();
}

export { mongoose };
