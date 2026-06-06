import mongoose from 'mongoose';

interface ConnectionCache {
  conn: typeof mongoose | null;
  promise: Promise<typeof mongoose> | null;
}

declare global {
  // eslint-disable-next-line no-var
  var mongoose: ConnectionCache | undefined;
}

const MONGODB_URI = process.env.MONGODB_URI;

let cached = global.mongoose;

if (!cached) {
  cached = global.mongoose = { conn: null, promise: null };
}

async function connectToDatabase(): Promise<typeof mongoose> {
  if (cached!.conn) {
    return cached!.conn;
  }

  if (!cached!.promise) {
    // In test environment, skip connection if no URI provided
    if (!MONGODB_URI) {
      throw new Error('MongoDB URI is required for database connection');
    }

    const opts = {
      bufferCommands: false,
      maxPoolSize: 10, // Connection pooling
      serverSelectionTimeoutMS: 5000, // Keep trying to send operations for 5 seconds
      socketTimeoutMS: 45000, // Close sockets after 45 seconds of inactivity
      family: 4, // Use IPv4, skip trying IPv6
    };

    cached!.promise = mongoose
      .connect(MONGODB_URI, opts)
      .then((mongoose) => {
        console.log(
          '✅ MongoDB connected successfully to:',
          MONGODB_URI?.substring(0, 50) + '...',
        );
        console.log('✅ MongoDB connection state:', mongoose.connection.readyState);
        return mongoose;
      });

    // Attach a no-op catch so an unawaited failure (e.g. between request
    // hops) never becomes a Node unhandledRejection. The real awaiter
    // below still receives the rejection through cached.promise.
    cached!.promise.catch(() => {
      /* handled by the try/catch below; this just marks the promise as caught */
    });
  }

  try {
    cached!.conn = await cached!.promise;
    console.log('✅ MongoDB cached connection established');
  } catch (e) {
    // Clear the cached promise so the next call retries instead of replaying
    // the same dead promise indefinitely.
    cached!.promise = null;
    const reason = e instanceof Error ? e.message : String(e);
    console.error('❌ MongoDB connection failed:', reason);
    throw e;
  }

  return cached!.conn;
}

export default connectToDatabase;