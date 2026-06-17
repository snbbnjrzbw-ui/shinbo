const bcrypt = require('bcrypt');
const { Parser } = require('json2csv');
const { validationResult } = require('express-validator');
const prisma = require('../lib/prisma');
const { logAction } = require('../lib/audit');

async function resolveDepartmentId(departmentId, newDepartmentName) {
  const trimmedName = newDepartmentName ? newDepartmentName.trim() : '';

  if (trimmedName) {
    const department = await prisma.department.upsert({
      where: { name: trimmedName },
      update: {},
      create: { name: trimmedName },
    });

    return department.id;
  }

  return departmentId ? Number(departmentId) : null;
}

async function listUsers(req, res) {
  const keyword = req.query.keyword || '';
  const departmentId = req.query.departmentId || '';
  const statusOptions = ['active', 'inactive', 'invited', 'suspended'];
  const status = statusOptions.includes(req.query.status) ? req.query.status : '';
  const page = Math.max(Number(req.query.page || 1), 1);
  const perPage = 10;
  const sortOptions = ['createdAt', 'name', 'email', 'role', 'status'];
  const sort = sortOptions.includes(req.query.sort) ? req.query.sort : 'createdAt';
  const order = req.query.order === 'asc' ? 'asc' : 'desc';

  const where = {
    AND: [
      keyword
        ? {
            OR: [
              { name: { contains: keyword, mode: 'insensitive' } },
              { email: { contains: keyword, mode: 'insensitive' } },
              { department: { name: { contains: keyword, mode: 'insensitive' } } },
            ],
          }
        : {},
      departmentId ? { departmentId: Number(departmentId) } : {},
      status ? { status } : {},
    ],
  };

  const [users, totalUsers, departments] = await Promise.all([
    prisma.user.findMany({
      where,
      include: { department: true },
      orderBy: { [sort]: order },
      skip: (page - 1) * perPage,
      take: perPage,
    }),
    prisma.user.count({ where }),
    prisma.department.findMany({ orderBy: { name: 'asc' } }),
  ]);

  res.render('users/index', {
    title: 'ユーザー一覧',
    users,
    departments,
    keyword,
    departmentId,
    status,
    sort,
    order,
    page,
    totalPages: Math.max(Math.ceil(totalUsers / perPage), 1),
    totalUsers,
  });
}

async function showUser(req, res) {
  const user = await prisma.user.findUnique({
    where: { id: Number(req.params.id) },
    include: { department: true },
  });

  if (!user) {
    req.flash('error', 'ユーザーが見つかりません。');
    return res.redirect('/users');
  }

  return res.render('users/show', {
    title: 'ユーザー詳細',
    user,
  });
}

async function editUser(req, res) {
  const user = await prisma.user.findUnique({
    where: { id: Number(req.params.id) },
    include: { matchProfile: true },
  });
  const departments = await prisma.department.findMany({ orderBy: { name: 'asc' } });

  if (!user) {
    req.flash('error', 'ユーザーが見つかりません。');
    return res.redirect('/users');
  }

  return res.render('users/edit', {
    title: 'ユーザー編集',
    user,
    matchProfile: user.matchProfile,
    departments,
    errors: [],
    old: user,
  });
}

async function updateUser(req, res) {
  const userId = Number(req.params.id);
  const targetUser = await prisma.user.findUnique({ where: { id: userId } });
  const departments = await prisma.department.findMany({ orderBy: { name: 'asc' } });
  const errors = validationResult(req);

  if (!targetUser) {
    req.flash('error', 'ユーザーが見つかりません。');
    return res.redirect('/users');
  }

  if (!errors.isEmpty()) {
    return res.status(422).render('users/edit', {
      title: 'ユーザー編集',
      user: targetUser,
      matchProfile: {
        active: req.body.loveMode === 'on',
        loveStyle: req.body.loveStyle || '',
        hobbies: req.body.hobbies || '',
        idealDate: req.body.idealDate || '',
        lookingFor: req.body.lookingFor || '',
      },
      departments,
      errors: errors.array(),
      old: {
        ...req.body,
        profilePublic: req.body.profilePublic === 'on',
        emailPublic: req.body.emailPublic === 'on',
      },
    });
  }

  const duplicateEmail = await prisma.user.findFirst({
    where: {
      email: req.body.email,
      NOT: { id: userId },
    },
  });

  if (duplicateEmail) {
    return res.status(422).render('users/edit', {
      title: 'ユーザー編集',
      user: targetUser,
      matchProfile: {
        active: req.body.loveMode === 'on',
        loveStyle: req.body.loveStyle || '',
        hobbies: req.body.hobbies || '',
        idealDate: req.body.idealDate || '',
        lookingFor: req.body.lookingFor || '',
      },
      departments,
      errors: [{ msg: 'このメールアドレスは既に使われています。' }],
      old: {
        ...req.body,
        profilePublic: req.body.profilePublic === 'on',
        emailPublic: req.body.emailPublic === 'on',
      },
    });
  }

  const departmentId = await resolveDepartmentId(req.body.departmentId, req.body.newDepartmentName);

  const data = {
    name: req.body.name,
    email: req.body.email,
    departmentId,
    bio: req.body.bio || null,
    favoriteColor: req.body.favoriteColor || null,
    profilePublic: req.body.profilePublic === 'on',
    emailPublic: req.body.emailPublic === 'on',
  };

  if (req.user.role === 'admin') {
    data.role = req.body.role;
    data.status = req.body.status;
  }

  if (req.body.removeAvatar === 'on') {
    data.avatarPath = null;
  }

  if (req.file) {
    data.avatarPath = `/uploads/${req.file.filename}`;
  }

  if (req.body.password) {
    data.passwordHash = await bcrypt.hash(req.body.password, 12);
  }

  await prisma.user.update({
    where: { id: userId },
    data,
  });

  await prisma.matchProfile.upsert({
    where: { userId },
    update: {
      active: req.body.loveMode === 'on',
      loveStyle: req.body.loveStyle || null,
      hobbies: req.body.hobbies || null,
      idealDate: req.body.idealDate || null,
      lookingFor: req.body.lookingFor || null,
    },
    create: {
      userId,
      active: req.body.loveMode === 'on',
      loveStyle: req.body.loveStyle || null,
      hobbies: req.body.hobbies || null,
      idealDate: req.body.idealDate || null,
      lookingFor: req.body.lookingFor || null,
    },
  });

  await logAction(req, 'update_user', {
    targetType: 'User',
    targetId: userId,
    detail: req.body.email,
  });

  req.flash('success', 'ユーザー情報を更新しました。');
  return res.redirect(`/users/${userId}`);
}

async function deleteUser(req, res) {
  const userId = Number(req.params.id);

  if (req.user.id === userId) {
    req.flash('error', '自分自身は削除できません。');
    return res.redirect('/users');
  }

  await prisma.user.delete({ where: { id: userId } });
  await logAction(req, 'delete_user', {
    targetType: 'User',
    targetId: userId,
  });
  req.flash('success', 'ユーザーを削除しました。');
  return res.redirect('/users');
}

async function exportCsv(req, res) {
  const users = await prisma.user.findMany({
    include: { department: true },
    orderBy: { createdAt: 'desc' },
  });

  const rows = users.map((user) => ({
    名前: user.name,
    メールアドレス: user.email,
    部署: user.department ? user.department.name : '',
    権限: user.role,
    作成日: user.createdAt.toISOString(),
  }));

  const parser = new Parser({ fields: ['名前', 'メールアドレス', '部署', '権限', '作成日'] });
  const csv = parser.parse(rows);
  await logAction(req, 'export_users_csv', {
    targetType: 'User',
    detail: `${users.length}件を出力`,
  });

  res.header('Content-Type', 'text/csv; charset=utf-8');
  res.attachment('users.csv');
  return res.send(`\uFEFF${csv}`);
}

module.exports = {
  listUsers,
  showUser,
  editUser,
  updateUser,
  deleteUser,
  exportCsv,
};
