function ensureAuthenticated(req, res, next) {
  if (req.isAuthenticated()) {
    return next();
  }

  req.flash('error', 'ログインしてください。');
  return res.redirect('/login');
}

function ensureAdmin(req, res, next) {
  if (req.isAuthenticated() && req.user.role === 'admin') {
    return next();
  }

  req.flash('error', '管理者権限が必要です。');
  return res.redirect('/users');
}

function ensureSelfOrAdmin(req, res, next) {
  const targetUserId = Number(req.params.id);

  if (req.user.role === 'admin' || req.user.id === targetUserId) {
    return next();
  }

  req.flash('error', '自分のプロフィールのみ編集できます。');
  return res.redirect(`/users/${req.user.id}`);
}

module.exports = {
  ensureAuthenticated,
  ensureAdmin,
  ensureSelfOrAdmin,
};
