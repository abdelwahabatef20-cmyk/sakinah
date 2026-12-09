/**
 * Human words for the audit codes.
 *
 * The log stores codes like `license.transition` because they are stable and
 * searchable. A person reading the screen wants the sentence, so every code the
 * server writes gets a label here, and anything unknown falls back to the raw
 * code instead of disappearing.
 */
export const ACTION_LABELS = {
  'user.login': { ar: 'تسجيل دخول', en: 'Signed in' },
  'user.register': { ar: 'حساب جديد', en: 'Account created' },
  'user.verify_email': { ar: 'تأكيد البريد', en: 'Address confirmed' },
  'user.verification_resent': { ar: 'إعادة إرسال رمز التأكيد', en: 'Confirmation code resent' },
  'user.reset_requested': { ar: 'طلب إعادة تعيين كلمة المرور', en: 'Password reset requested' },
  'user.password_reset': { ar: 'تعيين كلمة مرور جديدة', en: 'Password reset' },
  'license.transition': { ar: 'تغيير حالة ترخيص', en: 'Licence status changed' },
  'license.bulk': { ar: 'اعتماد تراخيص دفعة واحدة', en: 'Licences cleared in a batch' },
  'license.source_decision': { ar: 'قرار على مستوى المصدر', en: 'Decision on a whole source' },
  'competition.create': { ar: 'إنشاء مسابقة', en: 'Competition created' },
  'competition.update': { ar: 'تعديل مسابقة', en: 'Competition updated' },
  'competition.register': { ar: 'انضمام إلى مسابقة', en: 'Joined a competition' },
  'competition.finalise': { ar: 'حساب ترتيب مسابقة', en: 'Competition ranked' },
  'submission.create': { ar: 'إرسال عمل', en: 'Entry sent' },
  'submission.review': { ar: 'مراجعة عمل', en: 'Entry judged' },
  'content.publish': { ar: 'نشر محتوى', en: 'Content published' },
  'favourite.create': { ar: 'إضافة إلى المفضلة', en: 'Added to favourites' },
  'mail.failed': { ar: 'فشل إرسال بريد', en: 'Email failed' },
};

export const ENTITY_LABELS = {
  user: { ar: 'مستخدم', en: 'User' },
  content_license: { ar: 'ترخيص', en: 'Licence' },
  license_source: { ar: 'مصدر', en: 'Source' },
  competition: { ar: 'مسابقة', en: 'Competition' },
  submission: { ar: 'عمل', en: 'Entry' },
  ayah: { ar: 'آية', en: 'Ayah' },
  hadith: { ar: 'حديث', en: 'Hadith' },
  media: { ar: 'وسائط', en: 'Media' },
  reciter: { ar: 'قارئ', en: 'Reciter' },
};

const pick = (table, code, lang) => table[code]?.[lang === 'ar' ? 'ar' : 'en'] ?? code;

export const actionLabel = (action, lang) => pick(ACTION_LABELS, action, lang);
export const entityLabel = (entity, lang) => pick(ENTITY_LABELS, entity, lang);
