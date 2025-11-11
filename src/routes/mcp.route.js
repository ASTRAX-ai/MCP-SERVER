/**
 * MCP Routes
 * Endpoint utama untuk MCP Server
 */

const express = require('express');
const { v4: uuidv4 } = require('uuid');
const router = express.Router();

const jobService = require('../services/job.service');
const redisService = require('../services/redis.service');
const x402Sim = require('../services/x402.simulation');
const logger = require('../utils/logger');

/**
 * POST /api/v1/mcp/confirm
 * Endpoint untuk menerima konfirmasi dari frontend
 * Flow: Frontend → MCP Server → X402 Simulation → Redis Publish
 */
router.post('/confirm', async (req, res) => {
  try {
    const { jobId } = req.body;
    
    // Validate input
    if (!jobId) {
      return res.status(400).json({
        success: false,
        message: 'jobId is required'
      });
    }
    
    logger.info(`[MCP] Received confirmation for jobId: ${jobId}`);
    
    // 1. Ambil job dari Redis
    const job = await jobService.getJobById(jobId);
    if (!job) {
      return res.status(404).json({
        success: false,
        message: 'Job not found',
        jobId
      });
    }
    
    // 2. Update status ke 'processing'
    await jobService.updateJobStatus(jobId, 'processing');
    
    // 3. Publish status processing ke Redis
    await redisService.publish('rebalance:status', {
      jobId,
      status: 'processing',
      message: 'X402 simulation started'
    });
    
    logger.info(`[MCP] Job ${jobId} status updated to processing`);
    
    // 4. Validate job data
    if (!x402Sim.validateJob(job)) {
      await jobService.updateJobStatus(jobId, 'failed');
      return res.status(400).json({
        success: false,
        message: 'Invalid job data',
        jobId
      });
    }
    
    // 5. Run X402 simulation
    logger.info(`[MCP] Running X402 simulation for jobId: ${jobId}`);
    const simulationResult = await x402Sim.run(job);
    
    // 6. Check simulation result
    const isSuccess = simulationResult.status === 'success';
    const finalStatus = isSuccess ? 'result' : 'failed';
    
    // 7. Update job status dengan hasil simulasi
    await jobService.updateJobStatus(jobId, finalStatus, simulationResult);
    
    logger.info(`[MCP] X402 simulation completed`, {
      jobId,
      status: finalStatus,
      txHash: simulationResult.txHash || 'N/A'
    });
    
    // 8. Publish hasil ke Redis untuk frontend
    await redisService.publish('rebalance:status', {
      jobId,
      status: finalStatus,
      data: simulationResult,
      message: isSuccess 
        ? 'X402 simulation successful. Please sign transaction.'
        : 'X402 simulation failed.'
    });
    
    // 9. Return response
    return res.status(200).json({
      success: true,
      message: 'Job confirmed and executed',
      jobId,
      status: finalStatus,
      result: simulationResult
    });
    
  } catch (error) {
    logger.error('[MCP] Error in /confirm endpoint', error.message);
    
    const { jobId } = req.body;
    if (jobId) {
      await jobService.updateJobStatus(jobId, 'failed');
      await redisService.publish('rebalance:status', {
        jobId,
        status: 'failed',
        message: `Error: ${error.message}`
      });
    }
    
    return res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: error.message
    });
  }
});

/**
 * POST /api/v1/mcp/sign-transaction
 * Endpoint untuk finalisasi setelah user sign transaction
 */
router.post('/sign-transaction', async (req, res) => {
  try {
    const { jobId, signature } = req.body;
    
    if (!jobId || !signature) {
      return res.status(400).json({
        success: false,
        message: 'jobId and signature are required'
      });
    }
    
    logger.info(`[MCP] Received signature for jobId: ${jobId}`);
    
    // Update status ke success
    await jobService.updateJobStatus(jobId, 'success', { signature });
    
    // Publish final status
    await redisService.publish('rebalance:status', {
      jobId,
      status: 'success',
      message: 'Transaction signed and completed',
      signature
    });
    
    logger.info(`[MCP] Job ${jobId} marked as success`);
    
    return res.status(200).json({
      success: true,
      message: 'Transaction signed successfully',
      jobId,
      status: 'success'
    });
    
  } catch (error) {
    logger.error('[MCP] Error in /sign-transaction endpoint', error.message);
    return res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: error.message
    });
  }
});

/**
 * GET /api/v1/mcp/job/:jobId
 * Get job status dan data
 */
router.get('/job/:jobId', async (req, res) => {
  try {
    const { jobId } = req.params;
    
    const job = await jobService.getJobById(jobId);
    if (!job) {
      return res.status(404).json({
        success: false,
        message: 'Job not found',
        jobId
      });
    }
    
    return res.status(200).json({
      success: true,
      data: job
    });
    
  } catch (error) {
    logger.error('[MCP] Error in /job/:jobId endpoint', error.message);
    return res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: error.message
    });
  }
});

/**
 * POST /api/v1/mcp/health
 * Health check endpoint
 */
router.post('/health', (req, res) => {
  return res.status(200).json({
    success: true,
    message: 'MCP Server is running',
    timestamp: new Date().toISOString()
  });
});

module.exports = router;
