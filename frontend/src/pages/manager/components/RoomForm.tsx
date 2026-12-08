import { zodResolver } from '@hookform/resolvers/zod';
import { Plus, Trash2 } from 'lucide-react';
import { useEffect, useId, useMemo } from 'react';
import { useFieldArray, useForm } from 'react-hook-form';
import { isApiError } from '@/api/apiError';
import { FallbackImage } from '@/components/media/FallbackImage';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { useLocale } from '@/context/LocaleContext';
import { KNOWN_ROOM_TYPES, type CreateRoomInput, type RoomAmenities } from '@/types';
import {
  ROOM_AMENITY_KEYS,
  createRoomFormSchema,
  type RoomFormValues,
} from '@/utils/managerValidation';
import styles from '../ManagerPages.module.css';

interface RoomFormProps {
  defaultValues: RoomFormValues;
  submitLabel: string;
  onSubmitValues: (input: CreateRoomInput) => Promise<void>;
  onCancel: () => void;
  errorMessage: string | null;
}

export function buildEmptyRoomAmenities(): RoomAmenities {
  return {
    airConditioning: false,
    tv: false,
    balcony: false,
    minibar: false,
    privateBathroom: false,
    workDesk: false,
    safe: false,
    hairdryer: false,
    coffeeMaker: false,
    soundproofing: false,
  };
}

export function RoomForm({
  defaultValues,
  submitLabel,
  onSubmitValues,
  onCancel,
  errorMessage,
}: RoomFormProps) {
  const { t } = useLocale();
  const schema = useMemo(() => createRoomFormSchema(t), [t]);
  const formIdPrefix = useId();

  const {
    register,
    control,
    handleSubmit,
    reset,
    watch,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<RoomFormValues>({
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
  const rf = t.cabinets.manager.roomForm;
  const mf = t.cabinets.manager.hotelForm;

  const handleFormSubmit = async (values: RoomFormValues) => {
    try {
      await onSubmitValues({
        roomNumber: values.roomNumber,
        roomType: values.roomType,
        capacity: Number(values.capacity),
        areaSqm:
          values.areaSqm === '' || values.areaSqm === undefined
            ? undefined
            : Number(values.areaSqm),
        pricePerNight: Number(values.pricePerNight),
        description: values.description || undefined,
        operationalStatus: values.operationalStatus,
        amenities: values.amenities,
        images: values.images.map((item) => ({
          url: item.url,
          alt: item.alt || undefined,
        })),
      });
    } catch (error: unknown) {
      if (isApiError(error) && error.code === 'ROOM_NUMBER_TAKEN') {
        setError('roomNumber', { message: error.userMessage });
        return;
      }
      throw error;
    }
  };

  return (
    <form className={styles.form} onSubmit={handleSubmit(handleFormSubmit)} noValidate>
      {errorMessage ? (
        <div className={styles.dangerBanner} role="alert">
          {errorMessage}
        </div>
      ) : null}

      <section className={styles.formSection}>
        <h2 className={styles.formSectionTitle}>{rf.sections.main}</h2>
        <div className={styles.formGrid}>
          <label className={styles.field} htmlFor={`${formIdPrefix}-roomNumber`}>
            <span>{rf.fields.roomNumber} *</span>
            <input
              id={`${formIdPrefix}-roomNumber`}
              type="text"
              placeholder={rf.placeholders.roomNumber}
              className={styles.input}
              aria-invalid={Boolean(errors.roomNumber)}
              {...register('roomNumber')}
            />
            {errors.roomNumber ? (
              <span className={styles.fieldError}>{errors.roomNumber.message}</span>
            ) : null}
          </label>

          <label className={styles.field} htmlFor={`${formIdPrefix}-roomType`}>
            <span>{rf.fields.roomType} *</span>
            <select
              id={`${formIdPrefix}-roomType`}
              className={styles.select}
              aria-invalid={Boolean(errors.roomType)}
              {...register('roomType')}
            >
              {KNOWN_ROOM_TYPES.map((roomType) => (
                <option key={roomType} value={roomType}>
                  {roomType}
                </option>
              ))}
            </select>
            {errors.roomType ? (
              <span className={styles.fieldError}>{errors.roomType.message}</span>
            ) : null}
          </label>

          <label className={styles.field} htmlFor={`${formIdPrefix}-capacity`}>
            <span>{rf.fields.capacity} *</span>
            <input
              id={`${formIdPrefix}-capacity`}
              type="number"
              min={1}
              max={12}
              className={styles.input}
              aria-invalid={Boolean(errors.capacity)}
              {...register('capacity')}
            />
            {errors.capacity ? (
              <span className={styles.fieldError}>{errors.capacity.message}</span>
            ) : null}
          </label>

          <label className={styles.field} htmlFor={`${formIdPrefix}-area`}>
            <span>{rf.fields.areaSqm}</span>
            <input
              id={`${formIdPrefix}-area`}
              type="number"
              min={8}
              max={500}
              placeholder={rf.placeholders.areaSqm}
              className={styles.input}
              aria-invalid={Boolean(errors.areaSqm)}
              {...register('areaSqm')}
            />
            {errors.areaSqm ? (
              <span className={styles.fieldError}>{errors.areaSqm.message}</span>
            ) : null}
          </label>

          <label className={styles.field} htmlFor={`${formIdPrefix}-price`}>
            <span>{rf.fields.pricePerNight} *</span>
            <input
              id={`${formIdPrefix}-price`}
              type="number"
              min={100}
              step={50}
              placeholder={rf.placeholders.pricePerNight}
              className={styles.input}
              aria-invalid={Boolean(errors.pricePerNight)}
              {...register('pricePerNight')}
            />
            {errors.pricePerNight ? (
              <span className={styles.fieldError}>{errors.pricePerNight.message}</span>
            ) : null}
          </label>

          <label className={`${styles.field} ${styles.fieldFull}`} htmlFor={`${formIdPrefix}-desc`}>
            <span>{rf.fields.description}</span>
            <textarea
              id={`${formIdPrefix}-desc`}
              rows={3}
              placeholder={rf.placeholders.description}
              className={styles.textarea}
              aria-invalid={Boolean(errors.description)}
              {...register('description')}
            />
            {errors.description ? (
              <span className={styles.fieldError}>{errors.description.message}</span>
            ) : null}
          </label>
        </div>
      </section>

      <fieldset className={styles.fieldset}>
        <legend className={styles.legend}>{rf.sections.status}</legend>
        <div className={styles.radioGroup}>
          <label className={styles.radioOption}>
            <input type="radio" value="active" {...register('operationalStatus')} />
            <span className={styles.radioText}>
              <strong>{t.cabinets.manager.roomStatuses.active}</strong>
              <span className={styles.fieldHint}>{rf.statusHints.active}</span>
            </span>
          </label>
          <label className={styles.radioOption}>
            <input type="radio" value="maintenance" {...register('operationalStatus')} />
            <span className={styles.radioText}>
              <strong>{t.cabinets.manager.roomStatuses.maintenance}</strong>
              <span className={styles.fieldHint}>{rf.statusHints.maintenance}</span>
            </span>
          </label>
        </div>
      </fieldset>

      <fieldset className={styles.fieldset}>
        <legend className={styles.legend}>{rf.sections.amenities}</legend>
        <div className={styles.checkboxGrid}>
          {ROOM_AMENITY_KEYS.map((key) => (
            <label key={key} className={styles.checkboxLabel}>
              <input type="checkbox" {...register(`amenities.${key}`)} />
              <span>{t.rooms.amenities[key]}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <section className={styles.formSection}>
        <div className={styles.sectionHeader}>
          <div>
            <h2 className={styles.formSectionTitle}>{rf.sections.photos}</h2>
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
                    alt={watchedImages?.[index]?.alt || `${rf.sections.photos} ${index + 1}`}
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
          {isSubmitting ? rf.actions.saving : submitLabel}
        </Button>
        <Button type="button" variant="secondary" disabled={isSubmitting} onClick={onCancel}>
          {rf.actions.cancel}
        </Button>
      </div>
    </form>
  );
}
