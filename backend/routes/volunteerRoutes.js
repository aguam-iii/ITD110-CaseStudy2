const express = require('express');
const router = express.Router();
const { getVolunteers, getVolunteer, createVolunteer, updateVolunteer, deleteVolunteer, bulkAssignVolunteers } = require('../controllers/volunteerController');

router.route('/').get(getVolunteers).post(createVolunteer);
router.route('/bulk-assign').post(bulkAssignVolunteers);
router.route('/:id').get(getVolunteer).put(updateVolunteer).delete(deleteVolunteer);

module.exports = router;