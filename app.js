require('dotenv').config();

const path = require('path');
const express = require('express');
const session = require('express-session');
const flash = require('connect-flash');
const passport = require('passport');
const helmet = require('helmet');
const methodOverride = require('method-override');
const csrf = require('csurf');
const PgSession = require('connect-pg-simple')(session);
const { Pool } = require('pg');

const authRoutes = require('./routes/authRoutes');
const userRoutes = require('./routes/userRoutes');
const departmentRoutes = require('./routes/departmentRoutes');
const dashboardRoutes = require('./routes/dashboardRoutes');
const adminRoutes = require('./routes/adminRoutes');
const boardRoutes = require('./routes/boardRoutes');
const matchingRoutes = require('./routes/matchingRoutes');
const configurePassport = require('./config/passport');
const { ensureAuthenticated, ensureAdmin } = require('./middleware/auth');

const app = express();
const PORT = process.env.PORT || 3000;

configurePassport(passport);

if (process.env.NODE_ENV === 'production') {
  app.set('trust proxy', 1);
}

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

app.use(helmet({
  contentSecurityPolicy: false,
}));
app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(methodOverride('_method'));
app.use(express.static(path.join(__dirname, 'public')));
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

app.use(session({
  store: new PgSession({
    pool,
    tableName: 'session',
    createTableIfMissing: true,
  }),
  secret: process.env.SESSION_SECRET || 'local-development-secret',
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    maxAge: 1000 * 60 * 60 * 2,
  },
}));

app.use(flash());
app.use(passport.initialize());
app.use(passport.session());
app.use(csrf());

app.use((req, res, next) => {
  res.locals.currentUser = req.user;
  res.locals.currentPath = req.path;
  res.locals.successMessages = req.flash('success');
  res.locals.errorMessages = req.flash('error');
  res.locals.csrfToken = req.csrfToken();
  next();
});

app.get('/', (req, res) => {
  if (req.isAuthenticated()) {
    return res.redirect('/dashboard');
  }
  return res.render('home', {
    title: 'User Manager',
  });
});

app.use('/', authRoutes);
app.use('/dashboard', ensureAuthenticated, dashboardRoutes);
app.use('/board', ensureAuthenticated, boardRoutes);
app.use('/matching', ensureAuthenticated, matchingRoutes);
app.use('/users', ensureAuthenticated, userRoutes);
app.use('/departments', ensureAuthenticated, departmentRoutes);
app.use('/admin', ensureAuthenticated, ensureAdmin, adminRoutes);

app.use((req, res) => {
  res.status(404).render('error', {
    title: 'ページが見つかりません',
    message: '指定されたページは存在しません。',
  });
});

app.use((error, req, res, next) => {
  console.error(error);

  if (error.code === 'EBADCSRFTOKEN') {
    req.flash('error', '画面の有効期限が切れました。もう一度操作してください。');
    return res.redirect('back');
  }

  if (error.name === 'MulterError' || error.message.includes('アップロード')) {
    req.flash('error', error.message);
    return res.redirect('back');
  }

  return res.status(500).render('error', {
    title: 'エラー',
    message: '予期しないエラーが発生しました。',
  });
});

app.listen(PORT, () => {
  console.log(`Server is running on http://localhost:${PORT}`);
});
