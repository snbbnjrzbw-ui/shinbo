const { validationResult } = require('express-validator');
const prisma = require('../lib/prisma');
const { logAction } = require('../lib/audit');

async function index(req, res) {
  const posts = await prisma.boardPost.findMany({
    include: {
      author: { include: { department: true } },
      likes: {
        where: { authorId: req.user.id },
        select: { id: true },
      },
      replies: {
        include: { author: true },
        orderBy: { createdAt: 'asc' },
        take: 3,
      },
      _count: {
        select: { likes: true, replies: true },
      },
    },
    orderBy: { createdAt: 'desc' },
    take: 50,
  });

  const popularPosts = await prisma.boardPost.findMany({
    include: {
      author: true,
      _count: { select: { likes: true, replies: true } },
    },
    orderBy: [
      { likes: { _count: 'desc' } },
      { replies: { _count: 'desc' } },
      { createdAt: 'desc' },
    ],
    take: 5,
  });

  res.render('board/index', {
    title: '掲示板',
    posts,
    popularPosts,
    errors: [],
    old: {},
  });
}

async function createPost(req, res) {
  const errors = validationResult(req);
  const content = req.body.content ? req.body.content.trim() : '';

  if (!errors.isEmpty() || (!content && !req.file)) {
    req.flash('error', errors.array()[0]?.msg || '本文または画像を入力してください。');
    return res.redirect('/board');
  }

  const post = await prisma.boardPost.create({
    data: {
      content,
      imagePath: req.file ? `/uploads/${req.file.filename}` : null,
      authorId: req.user.id,
    },
  });

  await logAction(req, 'create_board_post', {
    targetType: 'BoardPost',
    targetId: post.id,
  });

  req.flash('success', '投稿しました。');
  return res.redirect('/board');
}

async function toggleLike(req, res) {
  const postId = Number(req.params.id);
  const post = await prisma.boardPost.findUnique({ where: { id: postId } });

  if (!post) {
    req.flash('error', '投稿が見つかりません。');
    return res.redirect('/board');
  }

  const existingLike = await prisma.boardLike.findUnique({
    where: {
      postId_authorId: {
        postId,
        authorId: req.user.id,
      },
    },
  });

  if (existingLike) {
    await prisma.boardLike.delete({ where: { id: existingLike.id } });
  } else {
    await prisma.boardLike.create({
      data: {
        postId,
        authorId: req.user.id,
      },
    });
  }

  return res.redirect('/board');
}

async function createReply(req, res) {
  const errors = validationResult(req);
  const postId = Number(req.params.id);
  const post = await prisma.boardPost.findUnique({ where: { id: postId } });

  if (!post) {
    req.flash('error', '投稿が見つかりません。');
    return res.redirect('/board');
  }

  if (!errors.isEmpty()) {
    req.flash('error', errors.array()[0].msg);
    return res.redirect('/board');
  }

  const reply = await prisma.boardReply.create({
    data: {
      content: req.body.content.trim(),
      postId,
      authorId: req.user.id,
    },
  });

  await logAction(req, 'create_board_reply', {
    targetType: 'BoardReply',
    targetId: reply.id,
  });

  return res.redirect('/board');
}

async function deletePost(req, res) {
  const post = await prisma.boardPost.findUnique({ where: { id: Number(req.params.id) } });

  if (!post) {
    req.flash('error', '投稿が見つかりません。');
    return res.redirect('/board');
  }

  if (post.authorId !== req.user.id && req.user.role !== 'admin') {
    req.flash('error', '自分の投稿だけ削除できます。');
    return res.redirect('/board');
  }

  await prisma.boardPost.delete({ where: { id: post.id } });
  await logAction(req, 'delete_board_post', {
    targetType: 'BoardPost',
    targetId: post.id,
  });

  req.flash('success', '投稿を削除しました。');
  return res.redirect('/board');
}

async function deleteReply(req, res) {
  const reply = await prisma.boardReply.findUnique({ where: { id: Number(req.params.id) } });

  if (!reply) {
    req.flash('error', '返信が見つかりません。');
    return res.redirect('/board');
  }

  if (reply.authorId !== req.user.id && req.user.role !== 'admin') {
    req.flash('error', '自分の返信だけ削除できます。');
    return res.redirect('/board');
  }

  await prisma.boardReply.delete({ where: { id: reply.id } });
  await logAction(req, 'delete_board_reply', {
    targetType: 'BoardReply',
    targetId: reply.id,
  });

  return res.redirect('/board');
}

module.exports = {
  index,
  createPost,
  toggleLike,
  createReply,
  deletePost,
  deleteReply,
};
