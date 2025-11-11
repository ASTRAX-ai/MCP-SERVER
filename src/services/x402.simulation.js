/**
 * X402 Simulation Service
 * Mock simulasi eksekusi X402 (rebalance transaksi)
 */

const logger = require('../utils/logger');

/**
 * Generate mock transaction hash
 */
const generateTxHash = () => {
  return `0x${Math.random().toString(16).substring(2, 64)}`;
};

/**
 * Simulate X402 rebalance execution
 * @param {object} job - Job data yang berisi instruksi rebalance
 * @returns {object} Hasil simulasi rebalance
 */
const run = async (job) => {
  try {
    logger.info(`[X402 Simulation] Starting rebalance for job: ${job.jobId}`);
    
    // Extract user data
    const { data } = job;
    const { user, rebalanceStrategy } = data;
    
    if (!user || !user.publicKey) {
      throw new Error('Invalid job data: missing user.publicKey');
    }
    
    logger.debug(`[X402] User public key: ${user.publicKey}`);
    logger.debug(`[X402] Rebalance strategy: ${JSON.stringify(rebalanceStrategy)}`);
    
    // Simulasi proses rebalance (tunggu 2 detik)
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    // Generate mock result
    const result = {
      txHash: generateTxHash(),
      jobId: job.jobId,
      userPublicKey: user.publicKey,
      
      // Mock hasil rebalance
      rebalanceResult: {
        previousRatio: rebalanceStrategy?.previousRatio || '95% TOKEN A / 5% SOL',
        newRatio: rebalanceStrategy?.targetRatio || '90% TOKEN A / 10% SOL',
        tokensSwapped: {
          from: 'TOKEN A',
          to: 'SOL',
          amount: '5%'
        }
      },
      
      // Timestamp dan status
      executedAt: new Date().toISOString(),
      blockNumber: Math.floor(Math.random() * 1000000),
      status: 'success'
    };
    
    logger.info(`[X402 Simulation] Rebalance completed successfully`, {
      jobId: job.jobId,
      txHash: result.txHash
    });
    
    return result;
  } catch (error) {
    logger.error('[X402 Simulation] Error during rebalance', error.message);
    
    return {
      jobId: job.jobId,
      status: 'failed',
      error: error.message,
      executedAt: new Date().toISOString()
    };
  }
};

/**
 * Validate job data sebelum simulasi
 * @param {object} job - Job data
 * @returns {boolean} Valid atau tidak
 */
const validateJob = (job) => {
  if (!job || typeof job !== 'object') {
    logger.error('Invalid job: not an object');
    return false;
  }
  
  if (!job.jobId) {
    logger.error('Invalid job: missing jobId');
    return false;
  }
  
  if (!job.data || !job.data.user || !job.data.user.publicKey) {
    logger.error('Invalid job: missing user data');
    return false;
  }
  
  return true;
};

module.exports = {
  run,
  validateJob,
  generateTxHash
};
