const express = require('express');
const cors = require('cors');
const session = require('express-session');
const { MongoStore } = require('connect-mongo');
const apiRoutes = require('./routes');
const { clientOrigin, env, mongodbUri, sessionSecret } = require('./config/env');
const { notFound, errorHandler } = require('./middleware/errors');

if (!sessionSecret) {
  throw new Error('SESSION_SECRET is missing. Add it to backend/.env.');
}
if (!mongodbUri) {
  throw new Error('MONGODB_URI is missing. Copy .env.example to .env and set it.');
}

const sessionTtlSeconds = 8 * 60 * 60;

const sessionStore = MongoStore.create({
  mongoUrl: mongodbUri,
  collectionName: 'sessions',
  ttl: sessionTtlSeconds,
});

const app = express();

app.use(cors({ origin: clientOrigin || true, credentials: true }));
app.use(express.json());
app.use(session({
  name: 'ganap.sid',
  secret: sessionSecret,
  resave: false,
  saveUninitialized: false,
  store: sessionStore,
  cookie: {
    httpOnly: true,
    sameSite: 'lax',
    secure: env === 'production',
    maxAge: sessionTtlSeconds * 1000,
  },
}));

app.use('/api', apiRoutes);

app.use(notFound);
app.use(errorHandler);

module.exports = app;
