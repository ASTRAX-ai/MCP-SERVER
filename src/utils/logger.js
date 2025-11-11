/**
 * Logger Utility
 * Simple logging dengan timestamp
 */

const LOG_LEVELS = {
  error: 'ERROR',
  warn: 'WARN',
  info: 'INFO',
  debug: 'DEBUG'
};

const getTimestamp = () => new Date().toISOString();

const log = (level, message, data = null) => {
  const timestamp = getTimestamp();
  const levelStr = LOG_LEVELS[level] || 'INFO';
  
  if (data) {
    console.log(`[${timestamp}] [${levelStr}] ${message}`, data);
  } else {
    console.log(`[${timestamp}] [${levelStr}] ${message}`);
  }
};

module.exports = {
  error: (message, data) => log('error', message, data),
  warn: (message, data) => log('warn', message, data),
  info: (message, data) => log('info', message, data),
  debug: (message, data) => log('debug', message, data)
};
