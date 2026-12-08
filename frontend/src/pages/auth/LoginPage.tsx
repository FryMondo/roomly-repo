import { zodResolver } from '@hookform/resolvers/zod';
import { useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { z } from 'zod';
import { getUserErrorMessage } from '@/api/apiError';
import { Button } from '@/components/ui/Button';
import { useAuth } from '@/context/AuthContext';
import { useDevSettings } from '@/context/DevSettingsContext';
import { useLocale } from '@/context/LocaleContext';
import styles from './AuthPage.module.css';

interface LoginFormValues {
  email: string;
  password: string;
}

export function LoginPage() {
  const { signIn } = useAuth();
  const { settings } = useDevSettings();
  const { t } = useLocale();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const loginSchema = useMemo(
    () =>
      z.object({
        email: z.string().trim().email(t.cabinets.auth.emailInvalid),
        password: z.string().min(8, t.cabinets.auth.passwordMin),
      }),
    [t],
  );

  const rawReturnTo = searchParams.get('returnTo');
  const returnTo = rawReturnTo && rawReturnTo.startsWith('/') ? rawReturnTo : '/hotels';

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    mode: 'onBlur',
    defaultValues: {
      email: settings.dataSource === 'mock' ? 'client@roomly.local' : '',
      password: settings.dataSource === 'mock' ? 'secret123' : '',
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

  return (
    <section className={styles.card}>
      <h1 className={styles.title}>{t.cabinets.auth.loginTitle}</h1>
      <p className={styles.subtitle}>{t.cabinets.auth.loginSubtitle}</p>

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
          <span>{t.cabinets.auth.emailLabel}</span>
          <input
            type="email"
            autoComplete="email"
            className={styles.input}
            aria-invalid={Boolean(errors.email)}
            {...register('email')}
          />
          {errors.email ? (
            <span className={styles.fieldError}>{errors.email.message}</span>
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

      <p className={styles.footerText}>
        {t.cabinets.auth.noAccount}{' '}
        <Link to="/register">{t.common.nav.signUp}</Link>
      </p>
    </section>
  );
}
