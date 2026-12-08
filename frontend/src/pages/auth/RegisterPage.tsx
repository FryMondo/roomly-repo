import { zodResolver } from '@hookform/resolvers/zod';
import { useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate } from 'react-router-dom';
import { z } from 'zod';
import { getUserErrorMessage } from '@/api/apiError';
import { Button } from '@/components/ui/Button';
import { useAuth } from '@/context/AuthContext';
import { useDevSettings } from '@/context/DevSettingsContext';
import { useLocale } from '@/context/LocaleContext';
import styles from './AuthPage.module.css';

interface RegisterFormValues {
  email: string;
  password: string;
  confirmPassword: string;
}

export function RegisterPage() {
  const { signUp } = useAuth();
  const { settings } = useDevSettings();
  const { t } = useLocale();
  const navigate = useNavigate();
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const registerSchema = useMemo(
    () =>
      z
        .object({
          email: z.string().trim().email(t.cabinets.auth.emailInvalid),
          password: z.string().min(8, t.cabinets.auth.passwordMin),
          confirmPassword: z.string().min(8, t.cabinets.auth.passwordMin),
        })
        .refine((data) => data.password === data.confirmPassword, {
          path: ['confirmPassword'],
          message: t.cabinets.auth.passwordMismatch,
        }),
    [t],
  );

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    mode: 'onBlur',
    defaultValues: {
      email: '',
      password: '',
      confirmPassword: '',
    },
  });

  const onSubmit = async (values: RegisterFormValues) => {
    setErrorMessage(null);
    try {
      await signUp({
        email: values.email,
        password: values.password,
      });
      navigate('/hotels', { replace: true });
    } catch (error: unknown) {
      setErrorMessage(getUserErrorMessage(error));
    }
  };

  return (
    <section className={styles.card}>
      <h1 className={styles.title}>{t.cabinets.auth.registerTitle}</h1>
      <p className={styles.subtitle}>{t.cabinets.auth.registerSubtitle}</p>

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
            autoComplete="new-password"
            className={styles.input}
            aria-invalid={Boolean(errors.password)}
            {...register('password')}
          />
          {errors.password ? (
            <span className={styles.fieldError}>{errors.password.message}</span>
          ) : null}
        </label>

        <label className={styles.field}>
          <span>{t.cabinets.auth.confirmPasswordLabel}</span>
          <input
            type="password"
            autoComplete="new-password"
            className={styles.input}
            aria-invalid={Boolean(errors.confirmPassword)}
            {...register('confirmPassword')}
          />
          {errors.confirmPassword ? (
            <span className={styles.fieldError}>{errors.confirmPassword.message}</span>
          ) : null}
        </label>

        <Button type="submit" variant="primary" size="lg" fullWidth disabled={isSubmitting}>
          {t.cabinets.auth.signUpButton}
        </Button>
      </form>

      <p className={styles.footerText}>
        {t.cabinets.auth.hasAccount} <Link to="/login">{t.common.nav.signIn}</Link>
      </p>
    </section>
  );
}
