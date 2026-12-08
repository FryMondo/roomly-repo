import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect, useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { getUserErrorMessage, isApiError } from '@/api/apiError';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { useAuth } from '@/context/AuthContext';
import { useLocale } from '@/context/LocaleContext';
import { interpolate } from '@/i18n';
import type { User } from '@/types';
import { createProfileSchema, type ProfileFormValues } from '@/utils/authValidation';
import { formatPhoneDisplay } from '@/utils/phone';
import styles from '../ClientPages.module.css';

function toFormValues(user: User | null): ProfileFormValues {
  return {
    fullName: user?.fullName ?? '',
    email: user?.email ?? '',
    phone: formatPhoneDisplay(user?.phone),
    telegram: user?.telegram ?? '',
  };
}

export function ClientProfilePage() {
  const { user, updateProfile } = useAuth();
  const { locale, t } = useLocale();
  const [savedNotice, setSavedNotice] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const profileSchema = useMemo(() => createProfileSchema(t), [t]);

  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isDirty, isSubmitting },
  } = useForm<ProfileFormValues>({
    resolver: zodResolver(profileSchema),
    mode: 'onBlur',
    defaultValues: toFormValues(user),
  });

  useEffect(() => {
    reset(toFormValues(user));
    setSavedNotice(false);
    setErrorMessage(null);
  }, [user?.id, reset]);

  useEffect(() => {
    if (isDirty) {
      setSavedNotice(false);
    }
  }, [isDirty]);

  const showRoleBadge = user?.role === 'HOTEL_STAFF' || user?.role === 'ADMIN';
  const memberSinceDate = user?.createdAt
    ? new Date(user.createdAt).toLocaleDateString(locale === 'uk' ? 'uk-UA' : 'en-US')
    : null;

  const onSubmit = async (values: ProfileFormValues) => {
    setErrorMessage(null);
    setSavedNotice(false);
    try {
      const updated = await updateProfile({
        fullName: values.fullName,
        email: values.email,
        phone: values.phone,
        telegram: values.telegram,
      });
      reset(toFormValues(updated));
      setSavedNotice(true);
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

  if (!user) {
    return null;
  }

  return (
    <div className={styles.panel}>
      <div className={styles.headerRow}>
        <h1 className={styles.title}>{t.cabinets.client.profileTitle}</h1>
        {showRoleBadge ? (
          <Badge tone={user.role === 'ADMIN' ? 'info' : 'warning'}>
            {t.common.roles[user.role]}
          </Badge>
        ) : null}
      </div>

      <p className={styles.subtitle}>{t.cabinets.client.profile.subtitle}</p>

      <dl className={styles.dl}>
        <div className={styles.dlItem}>
          <dt>{t.cabinets.client.profile.accountIdLabel}</dt>
          <dd className={styles.mono}>{user.id}</dd>
        </div>
        {memberSinceDate ? (
          <div className={styles.dlItem}>
            <dt>{t.cabinets.client.cabinetTitle}</dt>
            <dd>
              {interpolate(t.cabinets.client.profile.memberSince, { date: memberSinceDate })}
            </dd>
          </div>
        ) : null}
      </dl>

      {savedNotice ? (
        <div className={styles.successBanner} role="status">
          {t.cabinets.client.profile.saved}
        </div>
      ) : null}

      {errorMessage ? (
        <div className={styles.errorBanner} role="alert">
          {errorMessage}
        </div>
      ) : null}

      <form className={styles.form} onSubmit={handleSubmit(onSubmit)} noValidate>
        <div className={styles.formSection}>
          <h2 className={styles.formSectionTitle}>
            {t.cabinets.client.profile.personalSection}
          </h2>
          <div className={styles.formGrid}>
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
          </div>
        </div>

        <div className={styles.formSection}>
          <h2 className={styles.formSectionTitle}>
            {t.cabinets.client.profile.contactsSection}
          </h2>
          <div className={styles.formGrid}>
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
              <span>{t.cabinets.client.profile.telegramLabel}</span>
              <input
                type="text"
                placeholder={t.cabinets.client.profile.telegramPlaceholder}
                className={styles.input}
                aria-invalid={Boolean(errors.telegram)}
                {...register('telegram')}
              />
              <span className={styles.fieldHint}>{t.cabinets.client.profile.telegramHint}</span>
              {errors.telegram ? (
                <span className={styles.fieldError}>{errors.telegram.message}</span>
              ) : null}
            </label>
          </div>
        </div>

        <div className={styles.formActions}>
          <Button type="submit" variant="primary" disabled={!isDirty || isSubmitting}>
            {isSubmitting
              ? t.cabinets.client.profile.saving
              : t.cabinets.client.profile.saveButton}
          </Button>
          <Button
            type="button"
            variant="secondary"
            disabled={!isDirty || isSubmitting}
            onClick={() => {
              reset(toFormValues(user));
              setErrorMessage(null);
              setSavedNotice(false);
            }}
          >
            {t.cabinets.client.profile.resetButton}
          </Button>
        </div>
      </form>
    </div>
  );
}
