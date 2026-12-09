import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';

import { useLocale } from '@/i18n/LocaleProvider';
import { useAuth } from '@/providers/AuthProvider';
import { AuthCard } from '@/components/auth/AuthCard';
import { Button } from '@/components/ui/Button';
import { Field, FormError, FormNotice } from '@/components/ui/Field';
import { errorMessage } from '@/lib/errorMessage';

export default function SignInPage() {
  const { t } = useLocale();
  const { signIn, configured } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const params = new URLSearchParams(location.search);
  const next = params.get('next') ?? '/';
  const justVerified = params.get('verified') === '1';
  const justReset = params.get('reset') === '1';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState({});
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    const nextErrors = {};
    if (!email.includes('@')) nextErrors.email = t('auth.emailInvalid');
    if (!password) nextErrors.password = t('auth.passwordRequired');
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;

    setBusy(true);
    setError('');
    try {
      await signIn({ email, password });
      navigate(next, { replace: true });
    } catch (problem) {
      setError(errorMessage(problem, t));
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthCard
      eyebrow={t('auth.signInEyebrow')}
      title={t('auth.signInTitle')}
      subtitle={t('auth.signInSubtitle')}
      footer={
        <>
          {t('auth.noAccount')}{' '}
          <Link to="/register" className="font-medium text-gold hover:underline">
            {t('auth.createAccount')}
          </Link>
        </>
      }
    >
      {!configured ? <FormNotice>{t('auth.notConnected')}</FormNotice> : null}
      {justVerified ? <FormNotice>{t('auth.verifiedNow')}</FormNotice> : null}
      {justReset ? <FormNotice>{t('auth.resetNow')}</FormNotice> : null}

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
        <Field
          id="password"
          label={t('auth.password')}
          type="password"
          value={password}
          onChange={setPassword}
          autoComplete="current-password"
          dir="ltr"
          error={errors.password}
        />
        <FormError>{error}</FormError>
        <Button type="submit" variant="primary" size="md" className="w-full" disabled={busy}>
          {busy ? t('auth.working') : t('auth.signIn')}
        </Button>
      </form>

      <p className="text-center text-[0.8rem]">
        <Link to="/forgot" className="text-gold hover:underline">
          {t('auth.forgotLink')}
        </Link>
      </p>
    </AuthCard>
  );
}
