const bcrypt = require('bcrypt');
const LocalStrategy = require('passport-local').Strategy;
const prisma = require('../lib/prisma');

module.exports = function configurePassport(passport) {
  passport.use(new LocalStrategy(
    { usernameField: 'email', passwordField: 'password' },
    async (email, password, done) => {
      try {
        const user = await prisma.user.findUnique({ where: { email } });
        if (!user) {
          return done(null, false, { message: 'メールアドレスまたはパスワードが違います。' });
        }

        const isMatch = await bcrypt.compare(password, user.passwordHash);
        if (!isMatch) {
          return done(null, false, { message: 'メールアドレスまたはパスワードが違います。' });
        }

        return done(null, user);
      } catch (error) {
        return done(error);
      }
    },
  ));

  passport.serializeUser((user, done) => {
    done(null, user.id);
  });

  passport.deserializeUser(async (id, done) => {
    try {
      const user = await prisma.user.findUnique({
        where: { id },
        include: { department: true },
      });
      done(null, user);
    } catch (error) {
      done(error);
    }
  });
};
