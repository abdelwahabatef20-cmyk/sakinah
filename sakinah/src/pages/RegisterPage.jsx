import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';

import { useLocale } from '@/i18n/LocaleProvider';
import { useAuth } from '@/providers/AuthProvider';
import { AuthCard } from '@/components/auth/AuthCard';
import { Button } from '@/components/ui/Button';
import { Field, FormError, FormNotice } from '@/components/ui/Field';
import { errorMessage } from '@/lib/errorMessage';

export default function RegisterPage() {
  const { t } = useLocale();
  const { register, configured } = useAuth();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState({});
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    const nextErrors = {};
    if (fullName.trim().length < 2) nextErrors.fullName = t('auth.nameTooShort');
    if (!email.includes('@')) nextErrors.email = t('auth.emailInvalid');
    if (password.length < 8 || !/[A-Za-z]/.test(password) || !/[0-9]/.test(password)) {
      nextErrors.password = t('auth.passwordRule');
    }
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;

    setBusy(true);
    setError('');
    try {
      const result = await register({ fullName: fullName.trim(), email, password });
      navigate(`/verify?email=${encodeURIComponent(email)}`, {
        replace: true,
        state: { devCode: result.devVerificationCode ?? null, emailSent: result.emailSent !== false },
      });
    } catch (problem) {
      setError(errorMessage(problem, t));
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthCard
      eyebrow={t('auth.registerEyebrow')}
      title={t('auth.registerTitle')}
      subtitle={t('auth.registerSubtitle')}
      footer={
        <>
          {t('auth.haveAccount')}{' '}
          <Link to="/signin" className="font-medium text-gold hover:underline">
            {t('auth.signIn')}
          </Link>
        </>
      }
    >
      {!configured ? <FormNotice>{t('auth.notConnected')}</FormNotice> : null}

      <form onSubmit={submit} className="space-y-4" noValidate>
        <Field
          id="fullName"
          label={t('auth.fullName')}
          value={fullName}
          onChange={setFullName}
          autoComplete="name"
          error={errors.fullName}
        />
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
          autoComplete="new-password"
          dir="ltr"
          hint={t('auth.passwordHint')}
          error={errors.password}
        />
        <FormError>{error}</FormError>
        <Button type="submit" variant="primary" size="md" className="w-full" disabled={busy}>
          {busy ? t('auth.working') : t('auth.createAccount')}
        </Button>
      </form>
    </AuthCard>
  );
}
