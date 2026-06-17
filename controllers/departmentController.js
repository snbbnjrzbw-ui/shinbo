const { validationResult } = require('express-validator');
const prisma = require('../lib/prisma');
const { logAction } = require('../lib/audit');

async function index(req, res) {
  const departments = await prisma.department.findMany({
    include: { _count: { select: { users: true } } },
    orderBy: { name: 'asc' },
  });

  res.render('departments/index', {
    title: '部署管理',
    departments,
    errors: [],
    old: {},
  });
}

async function create(req, res) {
  const errors = validationResult(req);

  if (!errors.isEmpty()) {
    const departments = await prisma.department.findMany({
      include: { _count: { select: { users: true } } },
      orderBy: { name: 'asc' },
    });

    return res.status(422).render('departments/index', {
      title: '部署管理',
      departments,
      errors: errors.array(),
      old: req.body,
    });
  }

  try {
    const department = await prisma.department.create({ data: { name: req.body.name } });
    await logAction(req, 'create_department', {
      targetType: 'Department',
      targetId: department.id,
      detail: department.name,
    });
    req.flash('success', '部署を追加しました。');
    return res.redirect('/departments');
  } catch (error) {
    if (error.code === 'P2002') {
      const departments = await prisma.department.findMany({
        include: { _count: { select: { users: true } } },
        orderBy: { name: 'asc' },
      });

      return res.status(422).render('departments/index', {
        title: '部署管理',
        departments,
        errors: [{ msg: '同じ部署名が既にあります。' }],
        old: req.body,
      });
    }

    throw error;
  }
}

async function edit(req, res) {
  const [department, departments] = await Promise.all([
    prisma.department.findUnique({ where: { id: Number(req.params.id) } }),
    prisma.department.findMany({
      include: { _count: { select: { users: true } } },
      orderBy: { name: 'asc' },
    }),
  ]);

  if (!department) {
    req.flash('error', '部署が見つかりません。');
    return res.redirect('/departments');
  }

  return res.render('departments/edit', {
    title: '部署編集',
    department,
    departments,
    errors: [],
  });
}

async function update(req, res) {
  const errors = validationResult(req);
  const department = await prisma.department.findUnique({ where: { id: Number(req.params.id) } });

  if (!department) {
    req.flash('error', '部署が見つかりません。');
    return res.redirect('/departments');
  }

  if (!errors.isEmpty()) {
    const departments = await prisma.department.findMany({
      include: { _count: { select: { users: true } } },
      orderBy: { name: 'asc' },
    });

    return res.status(422).render('departments/edit', {
      title: '部署編集',
      department,
      departments,
      errors: errors.array(),
    });
  }

  try {
    const updatedDepartment = await prisma.department.update({
      where: { id: department.id },
      data: { name: req.body.name },
    });
    await logAction(req, 'update_department', {
      targetType: 'Department',
      targetId: updatedDepartment.id,
      detail: updatedDepartment.name,
    });

    req.flash('success', '部署を更新しました。');
    return res.redirect('/departments');
  } catch (error) {
    if (error.code === 'P2002') {
      const departments = await prisma.department.findMany({
        include: { _count: { select: { users: true } } },
        orderBy: { name: 'asc' },
      });

      return res.status(422).render('departments/edit', {
        title: '部署編集',
        department,
        departments,
        errors: [{ msg: '同じ部署名が既にあります。' }],
      });
    }

    throw error;
  }
}

async function remove(req, res) {
  const departmentId = Number(req.params.id);
  await prisma.department.delete({ where: { id: departmentId } });
  await logAction(req, 'delete_department', {
    targetType: 'Department',
    targetId: departmentId,
  });
  req.flash('success', '部署を削除しました。所属ユーザーの部署は未設定になります。');
  return res.redirect('/departments');
}

module.exports = {
  index,
  create,
  edit,
  update,
  remove,
};
