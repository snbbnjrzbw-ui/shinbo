const express = require('express');
const { body } = require('express-validator');
const departmentController = require('../controllers/departmentController');
const { ensureAdmin } = require('../middleware/auth');

const router = express.Router();

const departmentRules = [
  body('name').trim().notEmpty().withMessage('部署名を入力してください。'),
];

router.use(ensureAdmin);
router.get('/', departmentController.index);
router.post('/', departmentRules, departmentController.create);
router.get('/:id/edit', departmentController.edit);
router.put('/:id', departmentRules, departmentController.update);
router.delete('/:id', departmentController.remove);

module.exports = router;
