require('dotenv').config();
const express = require('express');
const session = require('express-session');
const PgSession = require('connect-pg-simple')(session);
const helmet = require('helmet');
const morgan = require('morgan');
const flash = require('connect-flash');
const path = require('path');
const { pool } = require('./src/utils/db');

const app = express();
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
app.use(helmet({ contentSecurityPolicy: false }));
app.use(morgan('combined'));
app.use(express.urlencoded({ extended: true }));
app.use(express.json({ limit: '10mb' }));
app.use(express.static(path.join(__dirname, 'public')));
app.use(session({
  store: new PgSession({ pool, tableName: 'user_sessions', createTableIfMissing: true }),
  secret: process.env.SESSION_SECRET || 'dev-secret',
  resave: false,
  saveUninitialized: false,
  cookie: { httpOnly: true, secure: process.env.NODE_ENV === 'production', maxAge: 1000 * 60 * 60 * 8 }
}));
app.use(flash());
app.use((req, res, next) => {
  res.locals.appName = process.env.APP_NAME || 'Smart Data Task Management';
  res.locals.user = req.session.user || null;
  res.locals.error = req.flash('error');
  res.locals.success = req.flash('success');
  next();
});

app.use('/', require('./src/routes/auth'));
app.use('/superadmin', require('./src/routes/superadmin'));
app.use('/employee', require('./src/routes/employee'));
app.use('/client', require('./src/routes/client'));
app.use('/api', require('./src/routes/api'));

app.get('/health', (req, res) => res.json({ ok: true, version: '5.0.0' }));
app.use((req, res) => res.status(404).render('404'));

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Smart Data SaaS running on ${PORT}`));
