import { zodResolver } from '@hookform/resolvers/zod';
import { Plus, Trash2 } from 'lucide-react';
import { useEffect, useId, useMemo } from 'react';
import { useFieldArray, useForm } from 'react-hook-form';
import { FallbackImage } from '@/components/media/FallbackImage';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { useLocale } from '@/context/LocaleContext';
import type { CreateHotelInput, HotelAmenities } from '@/types';
import {
  HOTEL_AMENITY_KEYS,
  createHotelFormSchema,
  type HotelFormValues,
} from '@/utils/managerValidation';
import styles from '../ManagerPages.module.css';

interface HotelFormProps {
  defaultValues: HotelFormValues;
  submitLabel: string;
  onSubmitValues: (input: CreateHotelInput) => Promise<void>;
  onCancel: () => void;
  errorMessage: string | null;
}

export function buildEmptyHotelAmenities(): HotelAmenities {
  return {
    wifi: false,
    parking: false,
    restaurant: false,
    pool: false,
    gym: false,
    spa: false,
    breakfast: false,
    reception24: false,
    petFriendly: false,
    airportShuttle: false,
  };
}

export function HotelForm({
  defaultValues,
  submitLabel,
  onSubmitValues,
  onCancel,
  errorMessage,
}: HotelFormProps) {
  const { t } = useLocale();
  const schema = useMemo(() => createHotelFormSchema(t), [t]);
  const formIdPrefix = useId();

  const {
    register,
    control,
    handleSubmit,
    reset,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<HotelFormValues>({
    resolver: zodResolver(schema),
    mode: 'onBlur',
    defaultValues,
  });

  useEffect(() => {
    reset(defaultValues);
  }, [defaultValues, reset]);

  const { fields, append, remove } = useFieldArray({
    control,
    name: 'images',
  });

  const watchedImages = watch('images');
  const mf = t.cabinets.manager.hotelForm;

  const handleFormSubmit = async (values: HotelFormValues) => {
    await onSubmitValues({
      name: values.name,
      city: values.city,
      district: values.district || undefined,
      street: values.street,
      buildingNumber: values.buildingNumber,
      shortDescription: values.shortDescription,
      description: values.description,
      contacts: {
        phone: values.phone || undefined,
        email: values.email || undefined,
        website: values.website || undefined,
        instagram: values.instagram || undefined,
        telegram: values.telegram || undefined,
      },
      amenities: values.amenities,
      images: values.images.map((item) => ({
        url: item.url,
        alt: item.alt || undefined,
      })),
    });
  };

  return (
    <form className={styles.form} onSubmit={handleSubmit(handleFormSubmit)} noValidate>
      {errorMessage ? (
        <div className={styles.dangerBanner} role="alert">
          {errorMessage}
        </div>
      ) : null}

      <section className={styles.formSection}>
        <h2 className={styles.formSectionTitle}>{mf.sections.basic}</h2>
        <div className={styles.formGrid}>
          <label className={`${styles.field} ${styles.fieldFull}`} htmlFor={`${formIdPrefix}-name`}>
            <span>{mf.fields.name} *</span>
            <input
              id={`${formIdPrefix}-name`}
              type="text"
              placeholder={mf.placeholders.name}
              className={styles.input}
              aria-invalid={Boolean(errors.name)}
              {...register('name')}
            />
            {errors.name ? <span className={styles.fieldError}>{errors.name.message}</span> : null}
          </label>

          <label className={styles.field} htmlFor={`${formIdPrefix}-city`}>
            <span>{mf.fields.city} *</span>
            <input
              id={`${formIdPrefix}-city`}
              type="text"
              placeholder={mf.placeholders.city}
              className={styles.input}
              aria-invalid={Boolean(errors.city)}
              {...register('city')}
            />
            {errors.city ? <span className={styles.fieldError}>{errors.city.message}</span> : null}
          </label>

          <label className={styles.field} htmlFor={`${formIdPrefix}-district`}>
            <span>{mf.fields.district}</span>
            <input
              id={`${formIdPrefix}-district`}
              type="text"
              placeholder={mf.placeholders.district}
              className={styles.input}
              {...register('district')}
            />
          </label>

          <label className={styles.field} htmlFor={`${formIdPrefix}-street`}>
            <span>{mf.fields.street} *</span>
            <input
              id={`${formIdPrefix}-street`}
              type="text"
              placeholder={mf.placeholders.street}
              className={styles.input}
              aria-invalid={Boolean(errors.street)}
              {...register('street')}
            />
            {errors.street ? <span className={styles.fieldError}>{errors.street.message}</span> : null}
          </label>

          <label className={styles.field} htmlFor={`${formIdPrefix}-building`}>
            <span>{mf.fields.buildingNumber} *</span>
            <input
              id={`${formIdPrefix}-building`}
              type="text"
              placeholder={mf.placeholders.buildingNumber}
              className={styles.input}
              aria-invalid={Boolean(errors.buildingNumber)}
              {...register('buildingNumber')}
            />
            {errors.buildingNumber ? (
              <span className={styles.fieldError}>{errors.buildingNumber.message}</span>
            ) : null}
          </label>
        </div>
      </section>

      <section className={styles.formSection}>
        <h2 className={styles.formSectionTitle}>{mf.sections.descriptions}</h2>
        <label className={styles.field} htmlFor={`${formIdPrefix}-shortDesc`}>
          <span>{mf.fields.shortDescription} *</span>
          <textarea
            id={`${formIdPrefix}-shortDesc`}
            rows={2}
            placeholder={mf.placeholders.shortDescription}
            className={styles.textarea}
            aria-invalid={Boolean(errors.shortDescription)}
            {...register('shortDescription')}
          />
          {errors.shortDescription ? (
            <span className={styles.fieldError}>{errors.shortDescription.message}</span>
          ) : null}
        </label>

        <label className={styles.field} htmlFor={`${formIdPrefix}-desc`}>
          <span>{mf.fields.description} *</span>
          <textarea
            id={`${formIdPrefix}-desc`}
            rows={5}
            placeholder={mf.placeholders.description}
            className={styles.textarea}
            aria-invalid={Boolean(errors.description)}
            {...register('description')}
          />
          {errors.description ? (
            <span className={styles.fieldError}>{errors.description.message}</span>
          ) : null}
        </label>
      </section>

      <section className={styles.formSection}>
        <h2 className={styles.formSectionTitle}>{mf.sections.contacts}</h2>
        <div className={styles.formGrid}>
          <label className={styles.field} htmlFor={`${formIdPrefix}-phone`}>
            <span>{mf.fields.phone}</span>
            <input
              id={`${formIdPrefix}-phone`}
              type="tel"
              placeholder={mf.placeholders.phone}
              className={styles.input}
              aria-invalid={Boolean(errors.phone)}
              {...register('phone')}
            />
            {errors.phone ? <span className={styles.fieldError}>{errors.phone.message}</span> : null}
          </label>

          <label className={styles.field} htmlFor={`${formIdPrefix}-email`}>
            <span>{mf.fields.email}</span>
            <input
              id={`${formIdPrefix}-email`}
              type="email"
              placeholder={mf.placeholders.email}
              className={styles.input}
              aria-invalid={Boolean(errors.email)}
              {...register('email')}
            />
            {errors.email ? <span className={styles.fieldError}>{errors.email.message}</span> : null}
          </label>

          <label className={styles.field} htmlFor={`${formIdPrefix}-website`}>
            <span>{mf.fields.website}</span>
            <input
              id={`${formIdPrefix}-website`}
              type="url"
              placeholder={mf.placeholders.website}
              className={styles.input}
              aria-invalid={Boolean(errors.website)}
              {...register('website')}
            />
            {errors.website ? (
              <span className={styles.fieldError}>{errors.website.message}</span>
            ) : null}
          </label>

          <label className={styles.field} htmlFor={`${formIdPrefix}-instagram`}>
            <span>{mf.fields.instagram}</span>
            <input
              id={`${formIdPrefix}-instagram`}
              type="text"
              placeholder={mf.placeholders.instagram}
              className={styles.input}
              {...register('instagram')}
            />
          </label>

          <label className={styles.field} htmlFor={`${formIdPrefix}-telegram`}>
            <span>{mf.fields.telegram}</span>
            <input
              id={`${formIdPrefix}-telegram`}
              type="text"
              placeholder={mf.placeholders.telegram}
              className={styles.input}
              aria-invalid={Boolean(errors.telegram)}
              {...register('telegram')}
            />
            {errors.telegram ? (
              <span className={styles.fieldError}>{errors.telegram.message}</span>
            ) : null}
          </label>
        </div>
      </section>

      <fieldset className={styles.fieldset}>
        <legend className={styles.legend}>{mf.sections.amenities}</legend>
        <div className={styles.checkboxGrid}>
          {HOTEL_AMENITY_KEYS.map((key) => (
            <label key={key} className={styles.checkboxLabel}>
              <input type="checkbox" {...register(`amenities.${key}`)} />
              <span>{t.hotel.amenities[key]}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <section className={styles.formSection}>
        <div className={styles.sectionHeader}>
          <div>
            <h2 className={styles.formSectionTitle}>{mf.sections.photos}</h2>
            <p className={styles.fieldHint}>{mf.photos.hint}</p>
          </div>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => append({ url: '', alt: '' })}
          >
            <Plus size={15} aria-hidden="true" />
            <span>{mf.photos.addButton}</span>
          </Button>
        </div>

        {fields.length === 0 ? (
          <p className={styles.subtitle}>{mf.photos.empty}</p>
        ) : (
          <div className={styles.photoEditorList}>
            {fields.map((field, index) => {
              const previewUrl = watchedImages?.[index]?.url?.trim();
              const photoError = errors.images?.[index]?.url;
              return (
                <div key={field.id} className={styles.photoEditorRow}>
                  <FallbackImage
                    src={previewUrl || undefined}
                    alt={watchedImages?.[index]?.alt || `${mf.sections.photos} ${index + 1}`}
                    fallbackTitle={`#${index + 1}`}
                    className={styles.photoEditorPreview}
                  />
                  <div className={styles.photoEditorInputs}>
                    <div className={styles.cardTitleRow}>
                      <span className={styles.fieldHint}>#{index + 1}</span>
                      {index === 0 ? <Badge tone="brand">{mf.photos.coverBadge}</Badge> : null}
                    </div>
                    <input
                      type="url"
                      placeholder={mf.placeholders.photoUrl}
                      className={styles.input}
                      aria-label={`${mf.fields.photoUrl} #${index + 1}`}
                      aria-invalid={Boolean(photoError)}
                      {...register(`images.${index}.url`)}
                    />
                    {photoError ? (
                      <span className={styles.fieldError}>{photoError.message}</span>
                    ) : null}
                    <input
                      type="text"
                      placeholder={mf.placeholders.photoAlt}
                      className={styles.input}
                      aria-label={`${mf.fields.photoAlt} #${index + 1}`}
                      {...register(`images.${index}.alt`)}
                    />
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => remove(index)}
                    aria-label={`${mf.photos.removeButton} #${index + 1}`}
                  >
                    <Trash2 size={15} aria-hidden="true" />
                    <span>{mf.photos.removeButton}</span>
                  </Button>
                </div>
              );
            })}
          </div>
        )}
      </section>

      <div className={styles.formActions}>
        <Button type="submit" variant="primary" disabled={isSubmitting}>
          {isSubmitting ? mf.actions.saving : submitLabel}
        </Button>
        <Button type="button" variant="secondary" disabled={isSubmitting} onClick={onCancel}>
          {mf.actions.cancel}
        </Button>
      </div>
    </form>
  );
}
