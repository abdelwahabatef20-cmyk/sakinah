import 'dotenv/config';
import { createApp } from './app.js';
import { getDb } from './lib/db.js';
import { describeMailer, resolveMailProvider } from './lib/mail/index.js';

const port = Number(process.env.PORT ?? 4000);
const mailProvider = resolveMailProvider(process.env);
const config = {
  sessionSecret: process.env.SESSION_SECRET ?? '',
  secureCookies: process.env.NODE_ENV === 'production',
  // A code comes back in the response only on the echo transport, outside
  // production. With a real provider the code exists only in the email.
  exposeDevCodes: process.env.NODE_ENV !== 'production' && mailProvider === 'echo',
  mailProvider,
  mailApiKey: process.env.MAIL_API_KEY ?? '',
  mailFrom: process.env.MAIL_FROM ?? '',
  mailBaseUrl: process.env.MAIL_BASE_URL ?? '',
  appUrl: (process.env.APP_URL ?? process.env.APP_ORIGIN ?? 'http://localhost:5173').replace(/\/+$/, ''),
  // Off until a cleared licence exists for the English translation edition.
  translationPublished: process.env.TRANSLATION_PUBLISHED === 'true',
  appOrigin: process.env.APP_ORIGIN ?? 'http://localhost:5173',
};

if (!config.sessionSecret) {
  console.error('SESSION_SECRET is not set; refusing to start.');
  process.exit(1);
}

let app;
try {
  app = createApp({ db: getDb(), config });
} catch (error) {
  // A transport asked for without its key is a configuration mistake; say so
  // in one line rather than a stack trace.
  console.error(`Cannot start: ${error.message}`);
  process.exit(1);
}
app.listen(port, () => {
  console.log(`sakinah-api listening on http://localhost:${port}`);
  console.log(describeMailer(app.locals.mailer));
});
