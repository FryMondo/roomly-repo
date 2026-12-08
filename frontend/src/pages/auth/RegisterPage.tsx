import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate } from 'react-router-dom';
import { z } from 'zod';
import { getUserErrorMessage } from '@/api/apiError';
import { Button } from '@/components/ui/Button';
import { useAuth } from '@/context/AuthContext';
import { useDevSettings } from '@/context/DevSettingsContext';
import { uk } from '@/i18n';
import styles from './AuthPage.module.css';

const registerSchema = z
  .object({
    email: z.string().trim().email(uk.cabinets.auth.emailInvalid),
    password: z.string().min(8, uk.cabinets.auth.passwordMin),
    confirmPassword: z.string().min(8, uk.cabinets.auth.passwordMin),
  })
  .refine((data) => data.password === data.confirmPassword, {
    path: ['confirmPassword'],
    message: uk.cabinets.auth.passwordMismatch,
  });

type RegisterFormValues = z.infer<typeof registerSchema>;

export function RegisterPage() {
  const { signUp } = useAuth();
  const { settings } = useDevSettings();
  const navigate = useNavigate();
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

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
      <h1 className={styles.title}>{uk.cabinets.auth.registerTitle}</h1>
      <p className={styles.subtitle}>{uk.cabinets.auth.registerSubtitle}</p>

      {settings.dataSource === 'mock' ? (
        <p className={styles.demoNotice}>{uk.cabinets.auth.demoNotice}</p>
      ) : null}

      {errorMessage ? (
        <div className={styles.errorBanner} role="alert">
          {errorMessage}
        </div>
      ) : null}

      <form className={styles.form} onSubmit={handleSubmit(onSubmit)} noValidate>
        <label className={styles.field}>
          <span>{uk.cabinets.auth.emailLabel}</span>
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
          <span>{uk.cabinets.auth.passwordLabel}</span>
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
          <span>{uk.cabinets.auth.confirmPasswordLabel}</span>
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
          {uk.cabinets.auth.signUpButton}
        </Button>
      </form>

      <p className={styles.footerText}>
        {uk.cabinets.auth.hasAccount} <Link to="/login">{uk.common.nav.signIn}</Link>
      </p>
    </section>
  );
}
