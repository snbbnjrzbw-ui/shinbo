const express = require('express');
const matchingController = require('../controllers/matchingController');

const router = express.Router();

router.get('/', matchingController.index);
router.post('/profile', matchingController.updateProfile);
router.post('/:id/action', matchingController.act);

module.exports = router;
