import { zodResolver } from '@hookform/resolvers/zod';
import { useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { getUserErrorMessage, isApiError } from '@/api/apiError';
import { Button } from '@/components/ui/Button';
import { useAuth } from '@/context/AuthContext';
import { useDevSettings } from '@/context/DevSettingsContext';
import { useLocale } from '@/context/LocaleContext';
import { createRegisterSchema, type RegisterFormValues } from '@/utils/authValidation';
import { sanitizeReturnTo } from '@/utils/returnTo';
import styles from './AuthPage.module.css';

export function RegisterPage() {
  const { signUp } = useAuth();
  const { settings } = useDevSettings();
  const { t } = useLocale();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const registerSchema = useMemo(() => createRegisterSchema(t), [t]);

  const rawReturnTo = searchParams.get('returnTo');
  const returnTo = sanitizeReturnTo(rawReturnTo);
  const hasReturnTo = Boolean(rawReturnTo);
  const loginUrl = hasReturnTo
    ? `/login?returnTo=${encodeURIComponent(returnTo)}`
    : '/login';

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    mode: 'onBlur',
    defaultValues: {
      fullName: '',
      email: '',
      phone: '',
      password: '',
      confirmPassword: '',
    },
  });

  const onSubmit = async (values: RegisterFormValues) => {
    setErrorMessage(null);
    try {
      await signUp({
        fullName: values.fullName,
        email: values.email,
        phone: values.phone,
        password: values.password,
      });
      navigate(returnTo, { replace: true });
    } catch (error: unknown) {
      if (isApiError(error) && error.code === 'EMAIL_TAKEN') {
        setError('email', { message: error.userMessage });
        return;
      }
      if (isApiError(error) && error.code === 'PHONE_TAKEN') {
        setError('phone', { message: error.userMessage });
        return;
      }
      setErrorMessage(getUserErrorMessage(error));
    }
  };

  return (
    <section className={styles.card}>
      <h1 className={styles.title}>{t.cabinets.auth.registerTitle}</h1>
      <p className={styles.subtitle}>{t.cabinets.auth.registerSubtitle}</p>

      {hasReturnTo ? (
        <p className={styles.infoBanner}>{t.cabinets.auth.returnToNotice}</p>
      ) : null}

      {settings.dataSource === 'mock' ? (
        <p className={styles.demoNotice}>{t.cabinets.auth.registerDemoNotice}</p>
      ) : null}

      {errorMessage ? (
        <div className={styles.errorBanner} role="alert">
          {errorMessage}
        </div>
      ) : null}

      <form className={styles.form} onSubmit={handleSubmit(onSubmit)} noValidate>
        <label className={styles.field}>
          <span>{t.cabinets.auth.fullNameLabel}</span>
          <input
            type="text"
            autoComplete="name"
            className={styles.input}
            aria-invalid={Boolean(errors.fullName)}
            {...register('fullName')}
          />
          {errors.fullName ? (
            <span className={styles.fieldError}>{errors.fullName.message}</span>
          ) : null}
        </label>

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
          <span>{t.cabinets.auth.phoneLabel}</span>
          <input
            type="tel"
            autoComplete="tel"
            placeholder={t.cabinets.auth.phonePlaceholder}
            className={styles.input}
            aria-invalid={Boolean(errors.phone)}
            {...register('phone')}
          />
          {errors.phone ? (
            <span className={styles.fieldError}>{errors.phone.message}</span>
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
        {t.cabinets.auth.hasAccount} <Link to={loginUrl}>{t.common.nav.signIn}</Link>
      </p>
    </section>
  );
}
