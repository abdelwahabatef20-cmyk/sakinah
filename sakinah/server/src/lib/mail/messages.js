/**
 * The words that leave the server.
 *
 * Two messages exist: the six-digit code that activates an account, and the
 * link that resets a password. Both are bilingual, Arabic first then English,
 * because the account does not know which language the reader will open it in.
 * Plain text carries the same content as the HTML, so a text-only client loses
 * nothing.
 */
const SIGNATURE = 'سَكِينَة · SAKINAH';

function wrap({ title, lines }) {
  const body = lines
    .map((line) => (line.code
      ? `<p style="margin:18px 0;font:600 30px/1.2 ui-monospace,Menlo,monospace;letter-spacing:6px">${line.code}</p>`
      : `<p style="margin:10px 0;font:400 15px/1.7 -apple-system,Segoe UI,Roboto,sans-serif;color:#2b2b2b">${line.text}</p>`))
    .join('');
  return `<!doctype html><html><body style="margin:0;padding:24px;background:#f7f3ea">
  <div style="max-width:520px;margin:0 auto;background:#fffdf8;border:1px solid #e6ddc9;border-radius:14px;padding:24px">
    <p style="margin:0 0 4px;font:600 13px/1.4 -apple-system,Segoe UI,Roboto,sans-serif;letter-spacing:2px;color:#9a7b34">${SIGNATURE}</p>
    <h1 style="margin:0 0 14px;font:600 20px/1.4 -apple-system,Segoe UI,Roboto,sans-serif;color:#1d1d1d">${title}</h1>
    ${body}
    <p style="margin:22px 0 0;font:400 12px/1.6 -apple-system,Segoe UI,Roboto,sans-serif;color:#7a7264">${SIGNATURE}</p>
  </div></body></html>`;
}

export function verificationEmail({ fullName, code, minutes = 60 }) {
  const name = fullName?.trim() || 'صديقنا';
  const text = [
    `السلام عليكم ${name}،`,
    '',
    `رمز تأكيد حسابك في سَكِينَة هو: ${code}`,
    `الرمز صالح لمدة ${minutes} دقيقة. إن لم تطلب هذا الحساب فتجاهل هذه الرسالة.`,
    '',
    'Hello,',
    `Your SAKINAH verification code is ${code}. It expires in ${minutes} minutes.`,
    'If you did not create this account, ignore this message.',
  ].join('\n');
  return {
    subject: 'رمز تأكيد حسابك في سَكِينَة · Your SAKINAH verification code',
    text,
    html: wrap({
      title: 'تأكيد حسابك · Confirm your account',
      lines: [
        { text: `السلام عليكم ${name}،` },
        { text: 'رمز تأكيد حسابك:' },
        { code },
        { text: `الرمز صالح لمدة ${minutes} دقيقة.` },
        { text: `Your verification code expires in ${minutes} minutes.` },
        { text: 'إن لم تطلب هذا الحساب فتجاهل هذه الرسالة. If you did not create this account, ignore this message.' },
      ],
    }),
  };
}

export function resetEmail({ fullName, link, minutes = 60 }) {
  const name = fullName?.trim() || 'صديقنا';
  const text = [
    `السلام عليكم ${name}،`,
    '',
    'لإعادة تعيين كلمة المرور افتح هذا الرابط:',
    link,
    `الرابط صالح لمدة ${minutes} دقيقة. إن لم تطلب إعادة التعيين فتجاهل هذه الرسالة.`,
    '',
    'Hello,',
    'To reset your password, open this link:',
    link,
    `The link expires in ${minutes} minutes. If you did not ask for a reset, ignore this message.`,
  ].join('\n');
  return {
    subject: 'إعادة تعيين كلمة المرور · Reset your SAKINAH password',
    text,
    html: wrap({
      title: 'إعادة تعيين كلمة المرور · Reset your password',
      lines: [
        { text: `السلام عليكم ${name}،` },
        { text: 'لإعادة تعيين كلمة المرور افتح هذا الرابط:' },
        { text: `<a href="${link}" style="color:#9a7b34">${link}</a>` },
        { text: `الرابط صالح لمدة ${minutes} دقيقة. الرابط صالح مرة واحدة.` },
        { text: `This link expires in ${minutes} minutes and works once. If you did not ask for a reset, ignore this message.` },
      ],
    }),
  };
}
