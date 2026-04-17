import Redis from 'ioredis';
import dotenv from 'dotenv';

dotenv.config();

const USE_REDIS = process.env.USE_REDIS === 'true';

const redisConfig = {
    host: process.env.REDIS_HOST || '127.0.0.1',
    port: process.env.REDIS_PORT || 6379,
    password: process.env.REDIS_PASSWORD || undefined,
    retryStrategy: (times) => {
        // Slow down retries significantly if it's failing
        // Max delay of 30 seconds
        const delay = Math.min(times * 1000, 30000);
        return delay;
    },
    maxRetriesPerRequest: null,
    enableOfflineQueue: true, // Allow commands to be queued while disconnected
};

let redis;

if (USE_REDIS) {
    try {
        if (process.env.REDIS_URL) {
            redis = new Redis(process.env.REDIS_URL, {
                maxRetriesPerRequest: null,
                retryStrategy: (times) => Math.min(times * 1000, 30000)
            });
        } else {
            redis = new Redis(redisConfig);
        }

        redis.on('connect', () => {
            console.log('✅ Redis connected successfully');
        });

        redis.on('error', (err) => {
            // Silencing specific connection refused errors to avoid log spam
            if (err.code === 'ECONNREFUSED') {
                console.warn('⚠️ Redis connection refused. Ensure Redis is running.');
            } else {
                console.error('❌ Redis connection error:', err);
            }
        });

    } catch (error) {
        console.error('❌ Error initializing Redis:', error);
    }
} else {
    // Mock redis object if disabled to prevent crashes, but log once
    console.log('ℹ️ Redis is disabled via USE_REDIS environment variable.');
    redis = {
        get: async () => null,
        set: async () => null,
        del: async () => null,
        keys: async () => [],
        on: () => { },
        status: 'disabled'
    };
}

export { redis };
export default redis;

