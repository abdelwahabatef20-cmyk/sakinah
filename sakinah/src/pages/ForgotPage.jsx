import { useState } from 'react';
import { Link } from 'react-router-dom';

import { useLocale } from '@/i18n/LocaleProvider';
import { useAuth } from '@/providers/AuthProvider';
import { AuthCard } from '@/components/auth/AuthCard';
import { Button } from '@/components/ui/Button';
import { Field, FormError, FormNotice } from '@/components/ui/Field';
import { errorMessage } from '@/lib/errorMessage';

export default function ForgotPage() {
  const { t } = useLocale();
  const { forgot, configured } = useAuth();

  const [email, setEmail] = useState('');
  const [errors, setErrors] = useState({});
  const [error, setError] = useState('');
  const [sent, setSent] = useState(null);
  const [busy, setBusy] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    if (!email.includes('@')) {
      setErrors({ email: t('auth.emailInvalid') });
      return;
    }
    setErrors({});
    setBusy(true);
    setError('');
    try {
      setSent(await forgot({ email }));
    } catch (problem) {
      setError(errorMessage(problem, t));
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthCard
      eyebrow={t('auth.forgotEyebrow')}
      title={t('auth.forgotTitle')}
      subtitle={t('auth.forgotSubtitle')}
      footer={
        <Link to="/signin" className="text-gold hover:underline">
          {t('auth.backToSignIn')}
        </Link>
      }
    >
      {!configured ? <FormNotice>{t('auth.notConnected')}</FormNotice> : null}
      {sent ? <FormNotice>{t('auth.forgotSent')}</FormNotice> : null}
      {sent?.devResetToken ? (
        <Link to={`/reset?token=${encodeURIComponent(sent.devResetToken)}`} className="block text-center text-[0.82rem] font-medium text-gold hover:underline">
          {t('auth.devResetLink')}
        </Link>
      ) : null}

      <form onSubmit={submit} className="space-y-4" noValidate>
        <Field
          id="email"
          label={t('auth.email')}
          type="email"
          value={email}
          onChange={setEmail}
          autoComplete="email"
          dir="ltr"
          error={errors.email}
        />
        <FormError>{error}</FormError>
        <Button type="submit" variant="primary" size="md" className="w-full" disabled={busy}>
          {busy ? t('auth.working') : t('auth.sendReset')}
        </Button>
      </form>
    </AuthCard>
  );
}
