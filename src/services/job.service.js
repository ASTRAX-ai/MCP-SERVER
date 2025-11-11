/**
 * Job Service
 * Handle pengambilan dan update job status dari Redis
 */

const redisService = require('./redis.service');
const logger = require('../utils/logger');

/**
 * Ambil job berdasarkan jobId
 * @param {string} jobId - Job ID
 * @returns {object} Job data atau null jika tidak ditemukan
 */
const getJobById = async (jobId) => {
  try {
    const key = `agent:rebalance:job:${jobId}`;
    const data = await redisService.get(key);
    
    if (!data) {
      logger.warn(`Job not found: ${jobId}`);
      return null;
    }
    
    return JSON.parse(data);
  } catch (error) {
    logger.error(`Error getting job ${jobId}`, error.message);
    return null;
  }
};

/**
 * Update status job
 * @param {string} jobId - Job ID
 * @param {string} status - Status baru (processing, result, success, failed)
 * @param {object} result - Hasil eksekusi (optional)
 */
const updateJobStatus = async (jobId, status, result = null) => {
  try {
    const key = `agent:rebalance:job:${jobId}`;
    const jobData = await redisService.get(key);
    
    if (!jobData) {
      logger.error(`Cannot update: Job not found ${jobId}`);
      return false;
    }
    
    const job = JSON.parse(jobData);
    job.status = status;
    job.updatedAt = new Date().toISOString();
    
    if (result) {
      job.result = result;
    }
    
    await redisService.set(key, JSON.stringify(job));
    logger.info(`Job ${jobId} updated to status: ${status}`);
    
    return true;
  } catch (error) {
    logger.error(`Error updating job ${jobId}`, error.message);
    return false;
  }
};

/**
 * Create new job
 * @param {string} jobId - Job ID
 * @param {object} data - Job data
 */
const createJob = async (jobId, data) => {
  try {
    const key = `agent:rebalance:job:${jobId}`;
    const job = {
      jobId,
      status: 'pending',
      data,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    
    await redisService.set(key, JSON.stringify(job));
    logger.info(`Job created: ${jobId}`);
    
    return job;
  } catch (error) {
    logger.error(`Error creating job ${jobId}`, error.message);
    return null;
  }
};

/**
 * Delete job
 * @param {string} jobId - Job ID
 */
const deleteJob = async (jobId) => {
  try {
    const key = `agent:rebalance:job:${jobId}`;
    const result = await redisService.del(key);
    
    if (result > 0) {
      logger.info(`Job deleted: ${jobId}`);
    }
    
    return result > 0;
  } catch (error) {
    logger.error(`Error deleting job ${jobId}`, error.message);
    return false;
  }
};

module.exports = {
  getJobById,
  updateJobStatus,
  createJob,
  deleteJob
};
