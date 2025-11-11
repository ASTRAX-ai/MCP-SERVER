/**
 * Main Entry Point - MCP Server
 * Executor & Orchestrator untuk Agent Reasoning
 */

require('dotenv').config();

const express = require('express');
const cors = require('cors');
const logger = require('./utils/logger');
const redisService = require('./services/redis.service');
const mcpRoutes = require('./routes/mcp.route');

// Initialize Express app
const app = express();
const PORT = process.env.PORT || 4002;

// =====================
// Middleware Setup
// =====================

// Body parser
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// CORS
app.use(cors({
  origin: '*',
  methods: ['GET', 'POST', 'PUT', 'DELETE'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

// Request logger middleware
app.use((req, res, next) => {
  logger.info(`${req.method} ${req.path}`);
  next();
});

// =====================
// Routes
// =====================

// Health check
app.get('/health', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'MCP Server is healthy',
    timestamp: new Date().toISOString()
  });
});

// MCP API routes
app.use('/api/v1/mcp', mcpRoutes);

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: 'Route not found',
    path: req.path
  });
});

// Error handler middleware
app.use((err, req, res, next) => {
  logger.error('Unhandled error', err.message);
  res.status(500).json({
    success: false,
    message: 'Internal server error',
    error: err.message
  });
});

// =====================
// Redis Pub/Sub Setup
// =====================

const setupRedisPubSub = async () => {
  try {
    // Subscribe ke channel untuk monitoring
    await redisService.subscribe('rebalance:status', (message) => {
      logger.debug('[Redis Subscriber]', message);
    });
    
    logger.info('Redis Pub/Sub setup completed');
  } catch (error) {
    logger.error('Redis Pub/Sub setup error', error.message);
  }
};

// =====================
// Server Startup
// =====================

const startServer = async () => {
  try {
    // Setup Redis
    await setupRedisPubSub();
    
    // Start Express server
    app.listen(PORT, () => {
      logger.info(`MCP Server running on http://localhost:${PORT}`);
      logger.info(`Environment: ${process.env.NODE_ENV || 'development'}`);
    });
    
  } catch (error) {
    logger.error('Failed to start server', error.message);
    process.exit(1);
  }
};

// =====================
// Graceful Shutdown
// =====================

process.on('SIGINT', async () => {
  logger.info('SIGINT received, shutting down gracefully...');
  await redisService.close();
  process.exit(0);
});

process.on('SIGTERM', async () => {
  logger.info('SIGTERM received, shutting down gracefully...');
  await redisService.close();
  process.exit(0);
});

// Start the server
startServer();

module.exports = app;
