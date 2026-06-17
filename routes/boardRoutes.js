const express = require('express');
const { body } = require('express-validator');
const boardController = require('../controllers/boardController');
const upload = require('../middleware/upload');

const router = express.Router();

const postRules = [
  body('content')
    .optional({ values: 'falsy' })
    .trim()
    .isLength({ max: 280 })
    .withMessage('投稿は280文字以内で入力してください。'),
];

const replyRules = [
  body('content')
    .trim()
    .notEmpty()
    .withMessage('返信を入力してください。')
    .isLength({ max: 160 })
    .withMessage('返信は160文字以内で入力してください。'),
];

router.get('/', boardController.index);
router.post('/posts', upload.single('image'), postRules, boardController.createPost);
router.post('/posts/:id/like', boardController.toggleLike);
router.post('/posts/:id/replies', replyRules, boardController.createReply);
router.delete('/posts/:id', boardController.deletePost);
router.delete('/replies/:id', boardController.deleteReply);

module.exports = router;
