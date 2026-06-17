const crypto = require('crypto');
const bcrypt = require('bcrypt');
const passport = require('passport');
const { validationResult } = require('express-validator');
const prisma = require('../lib/prisma');
const { sendPasswordResetEmail } = require('../lib/mailer');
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

async function showRegister(req, res) {
  const departments = await prisma.department.findMany({ orderBy: { name: 'asc' } });
  res.render('auth/register', {
    title: 'ユーザー登録',
    departments,
    errors: [],
    old: {},
  });
}

async function register(req, res) {
  const errors = validationResult(req);
  const departments = await prisma.department.findMany({ orderBy: { name: 'asc' } });

  if (!errors.isEmpty()) {
    return res.status(422).render('auth/register', {
      title: 'ユーザー登録',
      departments,
      errors: errors.array(),
      old: req.body,
    });
  }

  const existingUser = await prisma.user.findUnique({ where: { email: req.body.email } });
  if (existingUser) {
    return res.status(422).render('auth/register', {
      title: 'ユーザー登録',
      departments,
      errors: [{ msg: 'このメールアドレスは既に登録されています。' }],
      old: req.body,
    });
  }

  const passwordHash = await bcrypt.hash(req.body.password, 12);
  const departmentId = await resolveDepartmentId(req.body.departmentId, req.body.newDepartmentName);

  await prisma.user.create({
    data: {
      name: req.body.name,
      email: req.body.email,
      passwordHash,
      departmentId,
      bio: req.body.bio || null,
      favoriteColor: req.body.favoriteColor || null,
    },
  });

  req.flash('success', '登録が完了しました。ログインしてください。');
  return res.redirect('/login');
}

function showLogin(req, res) {
  res.render('auth/login', {
    title: 'ログイン',
  });
}

function login(req, res, next) {
  passport.authenticate('local', (error, user, info) => {
    if (error) {
      return next(error);
    }

    if (!user) {
      req.flash('error', info.message);
      return res.redirect('/login');
    }

    return req.logIn(user, (loginError) => {
      if (loginError) {
        return next(loginError);
      }
      return res.redirect('/dashboard');
    });
  })(req, res, next);
}

function logout(req, res, next) {
  req.logout((error) => {
    if (error) {
      return next(error);
    }

    req.flash('success', 'ログアウトしました。');
    return res.redirect('/login');
  });
}

function showForgotPassword(req, res) {
  res.render('auth/forgot-password', {
    title: 'パスワード再設定',
    errors: [],
    old: {},
  });
}

async function sendResetLink(req, res) {
  const errors = validationResult(req);

  if (!errors.isEmpty()) {
    return res.status(422).render('auth/forgot-password', {
      title: 'パスワード再設定',
      errors: errors.array(),
      old: req.body,
    });
  }

  const user = await prisma.user.findUnique({ where: { email: req.body.email } });

  // 登録有無を推測されにくくするため、存在しないメールでも同じ表示にします。
  if (user) {
    const resetToken = crypto.randomBytes(32).toString('hex');
    const resetTokenExpires = new Date(Date.now() + 1000 * 60 * 60);

    await prisma.user.update({
      where: { id: user.id },
      data: { resetToken, resetTokenExpires },
    });

    const appUrl = process.env.APP_URL || 'http://localhost:3000';
    const resetUrl = `${appUrl}/reset-password/${resetToken}`;
    await sendPasswordResetEmail(user.email, resetUrl);
  }

  req.flash('success', '登録済みのメールアドレスであれば、再設定URLを送信しました。');
  return res.redirect('/login');
}

async function showResetPassword(req, res) {
  const user = await prisma.user.findFirst({
    where: {
      resetToken: req.params.token,
      resetTokenExpires: { gt: new Date() },
    },
  });

  if (!user) {
    req.flash('error', '再設定URLが無効、または期限切れです。');
    return res.redirect('/forgot-password');
  }

  return res.render('auth/reset-password', {
    title: '新しいパスワード',
    token: req.params.token,
    errors: [],
  });
}

async function resetPassword(req, res) {
  const errors = validationResult(req);

  if (!errors.isEmpty()) {
    return res.status(422).render('auth/reset-password', {
      title: '新しいパスワード',
      token: req.params.token,
      errors: errors.array(),
    });
  }

  const user = await prisma.user.findFirst({
    where: {
      resetToken: req.params.token,
      resetTokenExpires: { gt: new Date() },
    },
  });

  if (!user) {
    req.flash('error', '再設定URLが無効、または期限切れです。');
    return res.redirect('/forgot-password');
  }

  const passwordHash = await bcrypt.hash(req.body.password, 12);
  await prisma.user.update({
    where: { id: user.id },
    data: {
      passwordHash,
      resetToken: null,
      resetTokenExpires: null,
    },
  });

  req.flash('success', 'パスワードを変更しました。ログインしてください。');
  return res.redirect('/login');
}

async function showInviteRegister(req, res) {
  const invitation = await prisma.invitation.findFirst({
    where: {
      token: req.params.token,
      status: 'pending',
      expiresAt: { gt: new Date() },
    },
  });

  if (!invitation) {
    req.flash('error', '招待URLが無効、または期限切れです。');
    return res.redirect('/login');
  }

  const departments = await prisma.department.findMany({ orderBy: { name: 'asc' } });

  return res.render('auth/invite-register', {
    title: '招待から登録',
    invitation,
    departments,
    errors: [],
    old: { email: invitation.email },
  });
}

async function acceptInvite(req, res) {
  const errors = validationResult(req);
  const invitation = await prisma.invitation.findFirst({
    where: {
      token: req.params.token,
      status: 'pending',
      expiresAt: { gt: new Date() },
    },
  });
  const departments = await prisma.department.findMany({ orderBy: { name: 'asc' } });

  if (!invitation) {
    req.flash('error', '招待URLが無効、または期限切れです。');
    return res.redirect('/login');
  }

  if (!errors.isEmpty()) {
    return res.status(422).render('auth/invite-register', {
      title: '招待から登録',
      invitation,
      departments,
      errors: errors.array(),
      old: req.body,
    });
  }

  const existingUser = await prisma.user.findUnique({ where: { email: invitation.email } });
  if (existingUser) {
    req.flash('error', 'このメールアドレスは既に登録されています。');
    return res.redirect('/login');
  }

  const passwordHash = await bcrypt.hash(req.body.password, 12);
  const departmentId = await resolveDepartmentId(req.body.departmentId, req.body.newDepartmentName);
  const user = await prisma.user.create({
    data: {
      name: req.body.name,
      email: invitation.email,
      passwordHash,
      role: invitation.role,
      status: 'active',
      departmentId,
      bio: req.body.bio || null,
      favoriteColor: req.body.favoriteColor || null,
    },
  });

  await prisma.invitation.update({
    where: { id: invitation.id },
    data: {
      status: 'accepted',
      acceptedUserId: user.id,
    },
  });

  await logAction(req, 'accept_invitation', {
    targetType: 'User',
    targetId: user.id,
    detail: invitation.email,
  });

  req.flash('success', '招待登録が完了しました。ログインしてください。');
  return res.redirect('/login');
}

module.exports = {
  showRegister,
  register,
  showLogin,
  login,
  logout,
  showForgotPassword,
  sendResetLink,
  showResetPassword,
  resetPassword,
  showInviteRegister,
  acceptInvite,
};
