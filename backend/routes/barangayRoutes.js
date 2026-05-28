const express = require('express');
const router = express.Router();
const { getBarangays, getBarangay, createBarangay, updateBarangay, deleteBarangay } = require('../controllers/barangayController');

router.route('/').get(getBarangays).post(createBarangay);
router.route('/:id').get(getBarangay).put(updateBarangay).delete(deleteBarangay);

module.exports = router;