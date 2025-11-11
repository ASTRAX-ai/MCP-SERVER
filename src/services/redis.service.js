/**
 * Redis Service
 * Setup Redis client dengan Pub/Sub untuk komunikasi real-time
 */

const Redis = require('ioredis');
const logger = require('../utils/logger');

// Initialize Redis client
const redis = new Redis(process.env.UPSTASH_REDIS_URL, {
  maxRetriesPerRequest: null,
  enableReadyCheck: false,
  enableOfflineQueue: false,
  retryStrategy: (times) => {
    const delay = Math.min(times * 50, 2000);
    return delay;
  }
});

// Subscribe instance untuk Pub/Sub
const subscriber = redis.duplicate();

// Event listeners
redis.on('connect', () => {
  logger.info('Redis connected');
});

redis.on('error', (err) => {
  logger.error('Redis error', err.message);
});

subscriber.on('message', (channel, message) => {
  logger.debug(`[Redis Event] ${channel}`, message);
});

/**
 * Subscribe ke channel Redis
 * @param {string} channel - Channel name
 * @param {function} callback - Callback saat menerima message
 */
const subscribe = async (channel, callback) => {
  try {
    await subscriber.subscribe(channel);
    logger.info(`Subscribed to channel: ${channel}`);
    
    subscriber.on('message', (ch, msg) => {
      if (ch === channel) {
        callback(msg);
      }
    });
  } catch (error) {
    logger.error('Subscribe error', error.message);
  }
};

/**
 * Publish message ke Redis channel
 * @param {string} channel - Channel name
 * @param {object} data - Data to publish
 */
const publish = async (channel, data) => {
  try {
    const message = typeof data === 'string' ? data : JSON.stringify(data);
    await redis.publish(channel, message);
    logger.debug(`Published to ${channel}`, data);
  } catch (error) {
    logger.error('Publish error', error.message);
  }
};

/**
 * Get value dari Redis
 * @param {string} key - Key name
 */
const get = async (key) => {
  try {
    return await redis.get(key);
  } catch (error) {
    logger.error(`Redis get error for key ${key}`, error.message);
    return null;
  }
};

/**
 * Set value di Redis
 * @param {string} key - Key name
 * @param {string} value - Value
 * @param {number} expiration - TTL dalam detik (optional)
 */
const set = async (key, value, expiration = null) => {
  try {
    if (expiration) {
      await redis.setex(key, expiration, value);
    } else {
      await redis.set(key, value);
    }
    logger.debug(`Redis set: ${key}`);
  } catch (error) {
    logger.error(`Redis set error for key ${key}`, error.message);
  }
};

/**
 * Delete key dari Redis
 * @param {string} key - Key name
 */
const del = async (key) => {
  try {
    return await redis.del(key);
  } catch (error) {
    logger.error(`Redis delete error for key ${key}`, error.message);
    return 0;
  }
};

/**
 * Close Redis connection
 */
const close = async () => {
  try {
    await redis.quit();
    await subscriber.quit();
    logger.info('Redis connections closed');
  } catch (error) {
    logger.error('Redis close error', error.message);
  }
};

module.exports = {
  redis,
  subscriber,
  subscribe,
  publish,
  get,
  set,
  del,
  close
};
