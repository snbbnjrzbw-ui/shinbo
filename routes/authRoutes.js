const express = require('express');
const { body } = require('express-validator');
const authController = require('../controllers/authController');

const router = express.Router();

const passwordRules = [
  body('password')
    .isLength({ min: 8 })
    .withMessage('パスワードは8文字以上で入力してください。'),
  body('passwordConfirm')
    .custom((value, { req }) => value === req.body.password)
    .withMessage('確認用パスワードが一致しません。'),
];

router.get('/register', authController.showRegister);
router.post('/register', [
  body('name').trim().notEmpty().withMessage('名前を入力してください。'),
  body('email').trim().isEmail().withMessage('正しいメールアドレスを入力してください。').normalizeEmail(),
  body('departmentId').optional({ values: 'falsy' }).isInt().withMessage('部署を選択してください。'),
  body('newDepartmentName').trim().optional({ values: 'falsy' }).isLength({ max: 50 }).withMessage('新しい部署名は50文字以内で入力してください。'),
  body('bio').optional({ values: 'falsy' }).isLength({ max: 1000 }).withMessage('自己紹介は1000文字以内で入力してください。'),
  body('favoriteColor').optional({ values: 'falsy' }).isHexColor().withMessage('好きなカラーは色選択から選んでください。'),
  ...passwordRules,
], authController.register);

router.get('/invite/:token', authController.showInviteRegister);
router.post('/invite/:token', [
  body('name').trim().notEmpty().withMessage('名前を入力してください。'),
  body('departmentId').optional({ values: 'falsy' }).isInt().withMessage('部署を選択してください。'),
  body('newDepartmentName').trim().optional({ values: 'falsy' }).isLength({ max: 50 }).withMessage('新しい部署名は50文字以内で入力してください。'),
  body('bio').optional({ values: 'falsy' }).isLength({ max: 1000 }).withMessage('自己紹介は1000文字以内で入力してください。'),
  body('favoriteColor').optional({ values: 'falsy' }).isHexColor().withMessage('好きなカラーは色選択から選んでください。'),
  ...passwordRules,
], authController.acceptInvite);

router.get('/login', authController.showLogin);
router.post('/login', [
  body('email').trim().isEmail().withMessage('正しいメールアドレスを入力してください。').normalizeEmail(),
  body('password').notEmpty().withMessage('パスワードを入力してください。'),
], authController.login);

router.post('/logout', authController.logout);

router.get('/forgot-password', authController.showForgotPassword);
router.post('/forgot-password', [
  body('email').trim().isEmail().withMessage('正しいメールアドレスを入力してください。').normalizeEmail(),
], authController.sendResetLink);

router.get('/reset-password/:token', authController.showResetPassword);
router.post('/reset-password/:token', passwordRules, authController.resetPassword);

module.exports = router;
