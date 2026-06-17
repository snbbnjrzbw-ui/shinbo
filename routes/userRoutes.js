const express = require('express');
const { body } = require('express-validator');
const userController = require('../controllers/userController');
const { ensureAdmin, ensureSelfOrAdmin } = require('../middleware/auth');
const upload = require('../middleware/upload');

const router = express.Router();

const userValidationRules = [
  body('name').trim().notEmpty().withMessage('名前を入力してください。'),
  body('email').trim().isEmail().withMessage('正しいメールアドレスを入力してください。').normalizeEmail(),
  body('departmentId').optional({ values: 'falsy' }).isInt().withMessage('部署を選択してください。'),
  body('newDepartmentName').trim().optional({ values: 'falsy' }).isLength({ max: 50 }).withMessage('新しい部署名は50文字以内で入力してください。'),
  body('bio').optional({ values: 'falsy' }).isLength({ max: 1000 }).withMessage('自己紹介は1000文字以内で入力してください。'),
  body('favoriteColor').optional({ values: 'falsy' }).isHexColor().withMessage('好きなカラーは色選択から選んでください。'),
  body('password').optional({ values: 'falsy' }).isLength({ min: 8 }).withMessage('パスワードは8文字以上で入力してください。'),
  body('role').optional().isIn(['admin', 'user']).withMessage('権限が不正です。'),
  body('status').optional().isIn(['active', 'inactive', 'invited', 'suspended']).withMessage('ステータスが不正です。'),
  body('loveStyle').optional({ values: 'falsy' }).isLength({ max: 80 }).withMessage('ラブ傾向は80文字以内で入力してください。'),
  body('hobbies').optional({ values: 'falsy' }).isLength({ max: 120 }).withMessage('趣味は120文字以内で入力してください。'),
  body('idealDate').optional({ values: 'falsy' }).isLength({ max: 120 }).withMessage('理想のデートは120文字以内で入力してください。'),
  body('lookingFor').optional({ values: 'falsy' }).isLength({ max: 80 }).withMessage('探している関係は80文字以内で入力してください。'),
];

router.get('/', userController.listUsers);
router.get('/export/csv', ensureAdmin, userController.exportCsv);
router.get('/:id', userController.showUser);
router.get('/:id/edit', ensureSelfOrAdmin, userController.editUser);
router.put('/:id', ensureSelfOrAdmin, upload.single('avatar'), userValidationRules, userController.updateUser);
router.delete('/:id', ensureAdmin, userController.deleteUser);

module.exports = router;
