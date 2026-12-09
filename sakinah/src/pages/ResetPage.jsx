import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';

import { useLocale } from '@/i18n/LocaleProvider';
import { useAuth } from '@/providers/AuthProvider';
import { AuthCard } from '@/components/auth/AuthCard';
import { Button } from '@/components/ui/Button';
import { Field, FormError, FormNotice } from '@/components/ui/Field';
import { errorMessage } from '@/lib/errorMessage';

export default function ResetPage() {
  const { t } = useLocale();
  const { reset, configured } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [token, setToken] = useState(searchParams.get('token') ?? '');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [errors, setErrors] = useState({});
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    const nextErrors = {};
    if (token.trim().length < 20) nextErrors.token = t('auth.tokenRule');
    if (password.length < 8 || !/[A-Za-z]/.test(password) || !/[0-9]/.test(password)) {
      nextErrors.password = t('auth.passwordRule');
    }
    if (confirm !== password) nextErrors.confirm = t('auth.confirmMismatch');
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;

    setBusy(true);
    setError('');
    try {
      await reset({ token: token.trim(), password });
      navigate('/signin?reset=1', { replace: true });
    } catch (problem) {
      setError(errorMessage(problem, t));
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthCard
      eyebrow={t('auth.resetEyebrow')}
      title={t('auth.resetTitle')}
      subtitle={t('auth.resetSubtitle')}
      footer={
        <Link to="/signin" className="text-gold hover:underline">
          {t('auth.backToSignIn')}
        </Link>
      }
    >
      {!configured ? <FormNotice>{t('auth.notConnected')}</FormNotice> : null}

      <form onSubmit={submit} className="space-y-4" noValidate>
        <Field
          id="token"
          label={t('auth.token')}
          value={token}
          onChange={setToken}
          dir="ltr"
          hint={t('auth.tokenHint')}
          error={errors.token}
        />
        <Field
          id="password"
          label={t('auth.newPassword')}
          type="password"
          value={password}
          onChange={setPassword}
          autoComplete="new-password"
          dir="ltr"
          hint={t('auth.passwordHint')}
          error={errors.password}
        />
        <Field
          id="confirm"
          label={t('auth.confirmPassword')}
          type="password"
          value={confirm}
          onChange={setConfirm}
          autoComplete="new-password"
          dir="ltr"
          error={errors.confirm}
        />
        <FormError>{error}</FormError>
        <Button type="submit" variant="primary" size="md" className="w-full" disabled={busy}>
          {busy ? t('auth.working') : t('auth.setPassword')}
        </Button>
      </form>
    </AuthCard>
  );
}
