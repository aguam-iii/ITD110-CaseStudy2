const express = require('express');
const router = express.Router();
const { getDashboardMetrics, getNetworkGraph, downloadBackup } = require('../controllers/analyticsController');

router.get('/metrics', getDashboardMetrics);
router.get('/network-map', getNetworkGraph);
router.get('/backup/download', downloadBackup);

module.exports = router;