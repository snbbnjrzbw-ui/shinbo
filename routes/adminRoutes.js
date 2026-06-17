const express = require('express');
const { body } = require('express-validator');
const adminController = require('../controllers/adminController');

const router = express.Router();

router.get('/invitations', adminController.invitations);
router.post('/invitations', [
  body('email').trim().isEmail().withMessage('正しいメールアドレスを入力してください。').normalizeEmail(),
  body('role').isIn(['admin', 'user']).withMessage('権限が不正です。'),
], adminController.createInvitation);
router.post('/invitations/:id/cancel', adminController.cancelInvitation);
router.get('/audit-logs', adminController.auditLogs);

module.exports = router;
