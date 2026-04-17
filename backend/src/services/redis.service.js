import redis from '../db/redis.js';

// ────────────────────────────────────────────────────────────────
//  Named TTL constants so callers never hard-code seconds
// ────────────────────────────────────────────────────────────────
export const TTL = {
    SHORT:     60,          //  1 minute  – volatile counters
    MEDIUM:    300,         //  5 minutes – dashboard stats, lead lists
    LONG:      1800,        // 30 minutes – user profiles, hospital/doctor lists
    AUTH:      3600,        //  1 hour    – auth token → user cache
    DAY:       86400,       // 24 hours   – very stable reference data
};

/**
 * Centralised Redis service with ergonomic helpers.
 * All methods are safe-by-default: errors are logged but never thrown,
 * so a Redis outage never crashes the application.
 */
class RedisService {

    // ── Core ─────────────────────────────────────────────────────

    /**
     * Get a JSON-parsed value.
     * @returns {Promise<any|null>}
     */
    async get(key) {
        try {
            const data = await redis.get(key);
            return data ? JSON.parse(data) : null;
        } catch (err) {
            console.error(`[Redis] GET error (${key}):`, err.message);
            return null;
        }
    }

    /**
     * Set a JSON-serialised value with an expiry (in seconds).
     * @param {string}  key
     * @param {any}     value
     * @param {number}  ttl  seconds (default: 5 minutes)
     */
    async set(key, value, ttl = TTL.MEDIUM) {
        try {
            await redis.set(key, JSON.stringify(value), 'EX', ttl);
            return true;
        } catch (err) {
            console.error(`[Redis] SET error (${key}):`, err.message);
            return false;
        }
    }

    /**
     * Delete one or more keys.
     */
    async del(...keys) {
        try {
            if (keys.length > 0) await redis.del(...keys);
            return true;
        } catch (err) {
            console.error(`[Redis] DEL error (${keys}):`, err.message);
            return false;
        }
    }

    /**
     * Delete all keys matching a glob pattern.
     * E.g.  delByPattern('leads:*')  or  delByPattern('user:abc123:*')
     */
    async delByPattern(pattern) {
        try {
            const keys = await redis.keys(pattern);
            if (keys.length > 0) await redis.del(...keys);
            return true;
        } catch (err) {
            console.error(`[Redis] DEL_PATTERN error (${pattern}):`, err.message);
            return false;
        }
    }

    // ── Advanced Helpers ─────────────────────────────────────────

    /**
     * Cache-aside / "read-through" helper.
     * Returns cached value if present; otherwise calls `fetchFn`, caches
     * its result, and returns it.
     *
     * @param {string}    key
     * @param {Function}  fetchFn  async function that returns the fresh value
     * @param {number}    ttl      seconds
     */
    async getOrSet(key, fetchFn, ttl = TTL.MEDIUM) {
        try {
            const cached = await this.get(key);
            if (cached !== null) {
                return { data: cached, fromCache: true };
            }
            const fresh = await fetchFn();
            await this.set(key, fresh, ttl);
            return { data: fresh, fromCache: false };
        } catch (err) {
            // If Redis is down just fall through to the DB call
            console.error(`[Redis] GET_OR_SET error (${key}):`, err.message);
            const fresh = await fetchFn();
            return { data: fresh, fromCache: false };
        }
    }

    /**
     * Check if a key exists.
     * @returns {Promise<boolean>}
     */
    async exists(key) {
        try {
            const result = await redis.exists(key);
            return result === 1;
        } catch (err) {
            console.error(`[Redis] EXISTS error (${key}):`, err.message);
            return false;
        }
    }

    /**
     * Atomic increment counter. Creates the key if it doesn't exist.
     * Optionally set an expiry on first creation (ignored if key exists).
     * @returns {Promise<number>}  new counter value, or -1 on error
     */
    async incr(key, ttl = null) {
        try {
            const newVal = await redis.incr(key);
            if (newVal === 1 && ttl) {
                await redis.expire(key, ttl);
            }
            return newVal;
        } catch (err) {
            console.error(`[Redis] INCR error (${key}):`, err.message);
            return -1;
        }
    }

    /**
     * Set / refresh the TTL on an existing key without touching its value.
     */
    async expire(key, ttl) {
        try {
            await redis.expire(key, ttl);
            return true;
        } catch (err) {
            console.error(`[Redis] EXPIRE error (${key}):`, err.message);
            return false;
        }
    }

    /**
     * Ping Redis – useful for health-check endpoints.
     * @returns {Promise<boolean>}
     */
    async ping() {
        try {
            const reply = await redis.ping();
            return reply === 'PONG';
        } catch (err) {
            return false;
        }
    }
}

export default new RedisService();
