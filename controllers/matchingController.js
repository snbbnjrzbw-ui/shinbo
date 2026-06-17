const prisma = require('../lib/prisma');
const { logAction } = require('../lib/audit');

async function getMatches(userId) {
  const myLikes = await prisma.matchAction.findMany({
    where: { actorId: userId, action: 'like' },
    select: { targetId: true },
  });
  const likedIds = myLikes.map((like) => like.targetId);

  if (!likedIds.length) {
    return [];
  }

  const mutualLikes = await prisma.matchAction.findMany({
    where: {
      actorId: { in: likedIds },
      targetId: userId,
      action: 'like',
    },
    include: {
      actor: { include: { department: true, matchProfile: true } },
    },
    orderBy: { updatedAt: 'desc' },
  });

  return mutualLikes.map((like) => like.actor);
}

async function index(req, res) {
  const actedTargets = await prisma.matchAction.findMany({
    where: { actorId: req.user.id },
    select: { targetId: true },
  });
  const actedTargetIds = actedTargets.map((item) => item.targetId);

  const candidates = await prisma.user.findMany({
    where: {
      id: {
        not: req.user.id,
        notIn: actedTargetIds,
      },
      status: 'active',
      matchProfile: {
        is: { active: true },
      },
    },
    include: { department: true, matchProfile: true },
    orderBy: { createdAt: 'desc' },
    take: 12,
  });

  const [matches, myProfile] = await Promise.all([
    getMatches(req.user.id),
    prisma.matchProfile.findUnique({ where: { userId: req.user.id } }),
  ]);

  res.render('matching/index', {
    title: 'じょぷこい',
    candidates,
    matches,
    myProfile,
  });
}

async function updateProfile(req, res) {
  await prisma.matchProfile.upsert({
    where: { userId: req.user.id },
    update: {
      loveStyle: req.body.loveStyle || null,
      hobbies: req.body.hobbies || null,
      idealDate: req.body.idealDate || null,
      lookingFor: req.body.lookingFor || null,
      active: req.body.active === 'on',
    },
    create: {
      userId: req.user.id,
      loveStyle: req.body.loveStyle || null,
      hobbies: req.body.hobbies || null,
      idealDate: req.body.idealDate || null,
      lookingFor: req.body.lookingFor || null,
      active: req.body.active === 'on',
    },
  });

  await logAction(req, 'update_jopukoi_profile', {
    targetType: 'MatchProfile',
    targetId: req.user.id,
  });

  req.flash('success', 'じょぷこいプロフィールを保存しました。');
  return res.redirect('/matching');
}

async function act(req, res) {
  const targetId = Number(req.params.id);
  const action = req.body.action;

  if (!['like', 'pass'].includes(action)) {
    req.flash('error', '操作が不正です。');
    return res.redirect('/matching');
  }

  if (targetId === req.user.id) {
    req.flash('error', '自分自身には操作できません。');
    return res.redirect('/matching');
  }

  const target = await prisma.user.findUnique({ where: { id: targetId } });
  if (!target) {
    req.flash('error', 'ユーザーが見つかりません。');
    return res.redirect('/matching');
  }

  await prisma.matchAction.upsert({
    where: {
      actorId_targetId: {
        actorId: req.user.id,
        targetId,
      },
    },
    update: { action },
    create: {
      actorId: req.user.id,
      targetId,
      action,
    },
  });

  await logAction(req, `matching_${action}`, {
    targetType: 'User',
    targetId,
    detail: target.email,
  });

  if (action === 'like') {
    const mutual = await prisma.matchAction.findUnique({
      where: {
        actorId_targetId: {
          actorId: targetId,
          targetId: req.user.id,
        },
      },
    });

    if (mutual && mutual.action === 'like') {
      req.flash('success', `${target.name}さんとマッチしました。`);
    }
  }

  return res.redirect('/matching');
}

module.exports = {
  index,
  updateProfile,
  act,
};
