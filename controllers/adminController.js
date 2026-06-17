const crypto = require('crypto');
const { validationResult } = require('express-validator');
const prisma = require('../lib/prisma');
const { sendInvitationEmail } = require('../lib/mailer');
const { logAction } = require('../lib/audit');

async function invitations(req, res) {
  const invitations = await prisma.invitation.findMany({
    orderBy: { createdAt: 'desc' },
    take: 50,
  });

  res.render('admin/invitations', {
    title: '招待管理',
    invitations,
    errors: [],
    old: {},
  });
}

async function createInvitation(req, res) {
  const errors = validationResult(req);
  const invitations = await prisma.invitation.findMany({ orderBy: { createdAt: 'desc' }, take: 50 });

  if (!errors.isEmpty()) {
    return res.status(422).render('admin/invitations', {
      title: '招待管理',
      invitations,
      errors: errors.array(),
      old: req.body,
    });
  }

  const existingUser = await prisma.user.findUnique({ where: { email: req.body.email } });
  if (existingUser) {
    return res.status(422).render('admin/invitations', {
      title: '招待管理',
      invitations,
      errors: [{ msg: 'このメールアドレスは既にユーザー登録されています。' }],
      old: req.body,
    });
  }

  const token = crypto.randomBytes(32).toString('hex');
  const invitation = await prisma.invitation.create({
    data: {
      email: req.body.email,
      role: req.body.role,
      token,
      invitedById: req.user.id,
      expiresAt: new Date(Date.now() + 1000 * 60 * 60 * 24 * 7),
    },
  });

  const appUrl = process.env.APP_URL || 'http://localhost:3000';
  await sendInvitationEmail(invitation.email, `${appUrl}/invite/${token}`);
  await logAction(req, 'invite_user', {
    targetType: 'Invitation',
    targetId: invitation.id,
    detail: `${invitation.email} を ${invitation.role} として招待`,
  });

  req.flash('success', '招待メールを送信しました。');
  return res.redirect('/admin/invitations');
}

async function cancelInvitation(req, res) {
  const invitation = await prisma.invitation.findUnique({ where: { id: Number(req.params.id) } });

  if (!invitation) {
    req.flash('error', '招待が見つかりません。');
    return res.redirect('/admin/invitations');
  }

  await prisma.invitation.update({
    where: { id: invitation.id },
    data: { status: 'expired' },
  });
  await logAction(req, 'cancel_invitation', {
    targetType: 'Invitation',
    targetId: invitation.id,
    detail: invitation.email,
  });

  req.flash('success', '招待を無効にしました。');
  return res.redirect('/admin/invitations');
}

async function auditLogs(req, res) {
  const logs = await prisma.auditLog.findMany({
    orderBy: { createdAt: 'desc' },
    take: 100,
  });

  res.render('admin/audit-logs', {
    title: '操作ログ',
    logs,
  });
}

module.exports = {
  invitations,
  createInvitation,
  cancelInvitation,
  auditLogs,
};
