const express = require('express');
const router = express.Router();
const { getTeams, getTeam, createTeam, updateTeam, deleteTeam, recallTeam } = require('../controllers/teamController');

router.route('/').get(getTeams).post(createTeam);
router.route('/:id').get(getTeam).put(updateTeam).delete(deleteTeam);
router.route('/:id/recall').post(recallTeam);

module.exports = router;