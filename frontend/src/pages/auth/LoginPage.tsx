import { zodResolver } from '@hookform/resolvers/zod';
import { useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { getUserErrorMessage } from '@/api/apiError';
import { Button } from '@/components/ui/Button';
import { useAuth } from '@/context/AuthContext';
import { useDevSettings } from '@/context/DevSettingsContext';
import { useLocale } from '@/context/LocaleContext';
import { interpolate } from '@/i18n';
import { DEMO_ACCOUNTS } from '@/services';
import { createLoginSchema, type LoginFormValues } from '@/utils/authValidation';
import { formatPhoneDisplay } from '@/utils/phone';
import { sanitizeReturnTo } from '@/utils/returnTo';
import styles from './AuthPage.module.css';

export function LoginPage() {
  const { signIn } = useAuth();
  const { settings } = useDevSettings();
  const { t } = useLocale();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const loginSchema = useMemo(() => createLoginSchema(t), [t]);

  const rawReturnTo = searchParams.get('returnTo');
  const returnTo = sanitizeReturnTo(rawReturnTo);
  const hasReturnTo = Boolean(rawReturnTo);
  const registerUrl = hasReturnTo
    ? `/register?returnTo=${encodeURIComponent(returnTo)}`
    : '/register';

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    mode: 'onBlur',
    defaultValues: {
      identifier: '',
      password: '',
    },
  });

  const onSubmit = async (values: LoginFormValues) => {
    setErrorMessage(null);
    try {
      await signIn(values);
      navigate(returnTo, { replace: true });
    } catch (error: unknown) {
      setErrorMessage(getUserErrorMessage(error));
    }
  };

  const handlePickDemoAccount = (email: string, password: string) => {
    setErrorMessage(null);
    setValue('identifier', email, { shouldValidate: true });
    setValue('password', password, { shouldValidate: true });
  };

  return (
    <section className={styles.card}>
      <h1 className={styles.title}>{t.cabinets.auth.loginTitle}</h1>
      <p className={styles.subtitle}>{t.cabinets.auth.loginSubtitle}</p>

      {hasReturnTo ? (
        <p className={styles.infoBanner}>{t.cabinets.auth.returnToNotice}</p>
      ) : null}

      {settings.dataSource === 'mock' ? (
        <p className={styles.demoNotice}>{t.cabinets.auth.demoNotice}</p>
      ) : null}

      {errorMessage ? (
        <div className={styles.errorBanner} role="alert">
          {errorMessage}
        </div>
      ) : null}

      <form className={styles.form} onSubmit={handleSubmit(onSubmit)} noValidate>
        <label className={styles.field}>
          <span>{t.cabinets.auth.identifierLabel}</span>
          <input
            type="text"
            inputMode="email"
            autoComplete="username"
            placeholder={t.cabinets.auth.identifierPlaceholder}
            className={styles.input}
            aria-invalid={Boolean(errors.identifier)}
            {...register('identifier')}
          />
          {errors.identifier ? (
            <span className={styles.fieldError}>{errors.identifier.message}</span>
          ) : null}
        </label>

        <label className={styles.field}>
          <span>{t.cabinets.auth.passwordLabel}</span>
          <input
            type="password"
            autoComplete="current-password"
            className={styles.input}
            aria-invalid={Boolean(errors.password)}
            {...register('password')}
          />
          {errors.password ? (
            <span className={styles.fieldError}>{errors.password.message}</span>
          ) : null}
        </label>

        <Button type="submit" variant="primary" size="lg" fullWidth disabled={isSubmitting}>
          {t.cabinets.auth.signInButton}
        </Button>
      </form>

      {settings.dataSource === 'mock' ? (
        <div className={styles.demoAccounts}>
          <p className={styles.demoAccountsTitle}>{t.cabinets.auth.demoAccounts.title}</p>
          <p className={styles.demoAccountsHint}>{t.cabinets.auth.demoAccounts.hint}</p>
          <div className={styles.demoAccountList}>
            {DEMO_ACCOUNTS.map((account) => (
              <button
                key={account.id}
                type="button"
                className={styles.demoAccountButton}
                onClick={() => handlePickDemoAccount(account.email, account.password)}
                aria-label={interpolate(t.cabinets.auth.demoAccounts.useAccount, {
                  email: account.email,
                })}
              >
                <span className={styles.demoAccountRole}>{t.common.roles[account.role]}</span>
                <span className={styles.demoAccountCreds}>
                  {account.email} · {formatPhoneDisplay(account.phone)}
                </span>
                <span className={styles.demoAccountPass}>
                  {interpolate(t.cabinets.auth.demoAccounts.passwordLabel, {
                    password: account.password,
                  })}
                </span>
              </button>
            ))}
          </div>
        </div>
      ) : null}

      <p className={styles.footerText}>
        {t.cabinets.auth.noAccount}{' '}
        <Link to={registerUrl}>{t.common.nav.signUp}</Link>
      </p>
    </section>
  );
}
