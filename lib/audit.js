const prisma = require('./prisma');

async function logAction(req, action, options = {}) {
  try {
    await prisma.auditLog.create({
      data: {
        actorId: req.user ? req.user.id : null,
        actorEmail: req.user ? req.user.email : null,
        action,
        targetType: options.targetType || null,
        targetId: options.targetId || null,
        detail: options.detail || null,
      },
    });
  } catch (error) {
    // 操作ログの保存に失敗しても、ユーザー操作自体は止めません。
    console.error('Audit log failed:', error);
  }
}

module.exports = {
  logAction,
};
