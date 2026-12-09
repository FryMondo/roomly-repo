import { ArrowLeft, ExternalLink } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { getUserErrorMessage, isApiError } from '@/api/apiError';
import { ROUTES } from '@/app/routes';
import { FallbackImage } from '@/components/media/FallbackImage';
import { EmptyState } from '@/components/states/EmptyState';
import { ErrorState } from '@/components/states/ErrorState';
import { LoadingState } from '@/components/states/LoadingState';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { useAuth } from '@/context/AuthContext';
import { useDevSettings } from '@/context/DevSettingsContext';
import { useLocale } from '@/context/LocaleContext';
import { interpolate } from '@/i18n';
import { ConfirmActionDialog } from '@/pages/manager/components/ConfirmActionDialog';
import { getServices } from '@/services';
import type {
  AdminModerationRequestDetails,
  HotelAmenityKey,
  HotelSignificantChanges,
} from '@/types';
import { formatDateUk } from '@/utils/stayDates';
import { ModerationRequestStatusBadge } from '../components/ModerationRequestStatusBadge';
import styles from '../AdminPages.module.css';

const DIFF_FIELDS: readonly (keyof HotelSignificantChanges)[] = [
  'name',
  'city',
  'district',
  'street',
  'buildingNumber',
  'address',
  'shortDescription',
  'description',
];

export function AdminModerationDetailsPage() {
  const { requestId = '' } = useParams<{ requestId: string }>();
  const { user } = useAuth();
  const { settings } = useDevSettings();
  const { t } = useLocale();

  const [details, setDetails] = useState<AdminModerationRequestDetails | null>(null);
  const [rejectComment, setRejectComment] = useState('');
  const [rejectError, setRejectError] = useState<string | null>(null);
  const [isApproveDialogOpen, setIsApproveDialogOpen] = useState(false);
  const [isRejectDialogOpen, setIsRejectDialogOpen] = useState(false);
  const [isBusy, setIsBusy] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [feedbackNotice, setFeedbackNotice] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setIsLoading(true);
    setNotFound(false);
    setErrorMessage(null);

    getServices()
      .admin.getModerationRequest(requestId)
      .then((res) => {
        if (!cancelled) setDetails(res);
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          if (isApiError(error) && error.status === 404) {
            setNotFound(true);
          } else {
            setErrorMessage(getUserErrorMessage(error));
          }
        }
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [requestId, user?.id, settings.dataSource, settings.delayMs, settings.scenario, reloadKey]);

  const handleConfirmApprove = async () => {
    if (!details) return;
    setIsBusy(true);
    setFeedbackNotice(null);
    setErrorMessage(null);
    try {
      const updated = await getServices().admin.approveModerationRequest(details.request.id);
      setDetails(updated);
      setFeedbackNotice(
        interpolate(
          updated.request.type === 'new_hotel'
            ? t.cabinets.admin.moderationDetails.decision.approvedNoticeNew
            : t.cabinets.admin.moderationDetails.decision.approvedNoticeUpdate,
          { hotel: updated.hotel.name },
        ),
      );
      setIsApproveDialogOpen(false);
    } catch (error: unknown) {
      setErrorMessage(getUserErrorMessage(error));
      setIsApproveDialogOpen(false);
    } finally {
      setIsBusy(false);
    }
  };

  const handleOpenRejectDialog = () => {
    const trimmed = rejectComment.trim();
    if (trimmed.length < 5) {
      setRejectError(t.errors.admin.rejectionCommentRequired);
      return;
    }
    setRejectError(null);
    setIsRejectDialogOpen(true);
  };

  const handleConfirmReject = async () => {
    if (!details) return;
    setIsBusy(true);
    setFeedbackNotice(null);
    setErrorMessage(null);
    try {
      const updated = await getServices().admin.rejectModerationRequest(
        details.request.id,
        rejectComment,
      );
      setDetails(updated);
      setFeedbackNotice(t.cabinets.admin.moderationDetails.decision.rejectedNotice);
      setIsRejectDialogOpen(false);
    } catch (error: unknown) {
      setErrorMessage(getUserErrorMessage(error));
      setIsRejectDialogOpen(false);
    } finally {
      setIsBusy(false);
    }
  };

  if (isLoading) return <LoadingState />;

  if (notFound) {
    return (
      <EmptyState
        title={t.cabinets.admin.moderationDetails.notFoundTitle}
        description={t.cabinets.admin.moderationDetails.notFoundDescription}
        action={
          <Link to={ROUTES.adminModeration} className={styles.primaryLink}>
            {t.cabinets.admin.moderationDetails.backToQueue}
          </Link>
        }
      />
    );
  }

  if (errorMessage && !details) {
    return (
      <ErrorState
        message={errorMessage}
        onRetry={() => setReloadKey((prev) => prev + 1)}
      />
    );
  }

  if (!details) return null;

  const { request, hotel, manager, roomsCount } = details;
  const md = t.cabinets.admin.moderationDetails;
  const isApprovedHotel = (hotel.moderationStatus ?? 'approved') === 'approved';
  const activeAmenities = (Object.keys(hotel.amenities) as HotelAmenityKey[]).filter(
    (key) => hotel.amenities[key],
  );
  const contactEntries = Object.entries(hotel.contacts ?? {}).filter(([, value]) =>
    Boolean(value),
  );

  const changedFields = DIFF_FIELDS.filter(
    (field) => request.proposedChanges?.[field] !== undefined,
  );

  return (
    <div className={styles.panel}>
      <Link to={ROUTES.adminModeration} className={styles.backLink}>
        <ArrowLeft size={16} aria-hidden="true" />
        <span>{md.backToQueue}</span>
      </Link>

      <div className={styles.headerRow}>
        <div>
          <div className={styles.cardTitleRow}>
            <h1 className={styles.title}>{request.hotelName}</h1>
            <Badge tone={request.type === 'new_hotel' ? 'info' : 'brand'}>
              {t.cabinets.admin.moderationRequestTypes[request.type]}
            </Badge>
            <ModerationRequestStatusBadge status={request.status} />
          </div>
          <p className={styles.subtitle}>{hotel.address}</p>
        </div>

        <div className={styles.headerActions}>
          <Link to={`/admin/hotels/${hotel.id}`} className={styles.secondaryLink}>
            {md.openHotelDetails}
          </Link>
          {isApprovedHotel ? (
            <Link to={`/hotels/${hotel.id}`} className={styles.primaryLink}>
              <ExternalLink size={15} aria-hidden="true" />
              <span>{md.viewPublicHotel}</span>
            </Link>
          ) : null}
        </div>
      </div>

      {feedbackNotice ? (
        <div className={styles.successBanner} role="status">
          <span>{feedbackNotice}</span>
          {request.status === 'approved' && isApprovedHotel ? (
            <div className={styles.headerActions}>
              <Link to={`/hotels/${hotel.id}`} className={styles.bannerLink}>
                {md.viewPublicHotel}
              </Link>
              <Link to={ROUTES.hotels} className={styles.bannerLink}>
                {md.viewPublicCatalog}
              </Link>
            </div>
          ) : null}
        </div>
      ) : null}

      {errorMessage ? (
        <div className={styles.dangerBanner} role="alert">
          {errorMessage}
        </div>
      ) : null}

      <dl className={styles.dl}>
        <div className={styles.dlItem}>
          <dt>{md.meta.requestId}</dt>
          <dd className={styles.mono}>{request.id}</dd>
        </div>
        <div className={styles.dlItem}>
          <dt>{md.meta.type}</dt>
          <dd>{t.cabinets.admin.moderationRequestTypes[request.type]}</dd>
        </div>
        <div className={styles.dlItem}>
          <dt>{md.meta.status}</dt>
          <dd>{t.cabinets.admin.moderationRequestStatuses[request.status]}</dd>
        </div>
        <div className={styles.dlItem}>
          <dt>{md.meta.submittedAt}</dt>
          <dd>{formatDateUk(request.submittedAt.slice(0, 10))}</dd>
        </div>
        {request.reviewedAt ? (
          <div className={styles.dlItem}>
            <dt>{md.meta.reviewedAt}</dt>
            <dd>{formatDateUk(request.reviewedAt.slice(0, 10))}</dd>
          </div>
        ) : null}
        <div className={styles.dlItem}>
          <dt>{md.meta.manager}</dt>
          <dd>
            {manager ? (
              <Link to={`/admin/users/${manager.id}`} className={styles.inlineLink}>
                {manager.fullName} ({manager.email})
              </Link>
            ) : (
              '—'
            )}
          </dd>
        </div>
        <div className={styles.dlItem}>
          <dt>{md.meta.roomsCount}</dt>
          <dd>{roomsCount}</dd>
        </div>
      </dl>

      {request.type === 'hotel_update' ? (
        <section className={styles.section}>
          <div>
            <h2 className={styles.sectionTitle}>{md.diffSection.title}</h2>
            <p className={styles.subtitle}>{md.diffSection.subtitle}</p>
          </div>

          <div className={styles.diffList}>
            {changedFields.map((field) => {
              const beforeVal =
                request.previousValues?.[field] ??
                (hotel[field] ? String(hotel[field]) : '');
              const afterVal = request.proposedChanges?.[field] ?? '';

              return (
                <article key={field} className={styles.diffCard}>
                  <h3 className={styles.diffFieldTitle}>{md.diffSection.fields[field]}</h3>
                  <div className={styles.diffGrid}>
                    <div className={styles.diffBefore}>
                      <span className={styles.diffLabel}>{md.diffSection.beforeLabel}</span>
                      <p className={styles.diffValue}>
                        {beforeVal.trim() || md.diffSection.emptyValue}
                      </p>
                    </div>
                    <div className={styles.diffAfter}>
                      <span className={styles.diffLabel}>{md.diffSection.afterLabel}</span>
                      <p className={styles.diffValue}>
                        {afterVal.trim() || md.diffSection.emptyValue}
                      </p>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      ) : null}

      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>
          {request.type === 'hotel_update'
            ? md.newHotelSection.currentTitle
            : md.newHotelSection.title}
        </h2>
        <p className={styles.proseBlock}>
          <strong>{md.newHotelSection.address}:</strong> {hotel.address}
        </p>
        <p className={styles.proseBlock}>
          <strong>{md.newHotelSection.shortDescription}:</strong> {hotel.shortDescription}
        </p>
        <p className={styles.proseBlock}>{hotel.description}</p>

        <div>
          <h3 className={styles.sectionTitle}>{md.newHotelSection.amenities}</h3>
          {activeAmenities.length === 0 ? (
            <p className={styles.subtitle}>{md.newHotelSection.noAmenities}</p>
          ) : (
            <div className={styles.amenitiesBadges}>
              {activeAmenities.map((key) => (
                <Badge key={key} tone="neutral">
                  {t.hotel.amenities[key]}
                </Badge>
              ))}
            </div>
          )}
        </div>

        <div>
          <h3 className={styles.sectionTitle}>{md.newHotelSection.contacts}</h3>
          {contactEntries.length === 0 ? (
            <p className={styles.subtitle}>{md.newHotelSection.noContacts}</p>
          ) : (
            <dl className={styles.dl}>
              {contactEntries.map(([key, value]) => (
                <div key={key} className={styles.dlItem}>
                  <dt>{t.hotel.contacts[key as keyof typeof t.hotel.contacts] ?? key}</dt>
                  <dd>{value}</dd>
                </div>
              ))}
            </dl>
          )}
        </div>

        <div>
          <h3 className={styles.sectionTitle}>{md.newHotelSection.photos}</h3>
          {hotel.images.length === 0 ? (
            <p className={styles.subtitle}>{md.newHotelSection.noPhotos}</p>
          ) : (
            <div className={styles.photoGrid}>
              {hotel.images.map((img) => (
                <figure key={img.id} className={styles.photoTile}>
                  <FallbackImage src={img.url} alt={img.alt} fallbackTitle={hotel.name} />
                </figure>
              ))}
            </div>
          )}
        </div>
      </section>

      {request.status === 'pending' ? (
        <section className={styles.section}>
          <h2 className={styles.sectionTitle}>{md.decision.title}</h2>
          <div className={styles.decisionGrid}>
            <div className={styles.decisionCard}>
              <p className={styles.subtitle}>
                {request.type === 'new_hotel'
                  ? md.decision.approveHintNew
                  : md.decision.approveHintUpdate}
              </p>
              <div>
                <Button
                  variant="primary"
                  disabled={isBusy}
                  onClick={() => setIsApproveDialogOpen(true)}
                >
                  {isBusy ? md.decision.approvingButton : md.decision.approveButton}
                </Button>
              </div>
            </div>

            <div className={styles.decisionCard}>
              <label className={styles.filterField}>
                <span>{md.decision.rejectLabel}</span>
                <textarea
                  value={rejectComment}
                  onChange={(event) => {
                    setRejectComment(event.target.value);
                    if (rejectError) setRejectError(null);
                  }}
                  placeholder={md.decision.rejectPlaceholder}
                  className={styles.textarea}
                  aria-invalid={Boolean(rejectError)}
                />
              </label>
              {rejectError ? <span className={styles.fieldError}>{rejectError}</span> : null}
              <div>
                <Button
                  variant="danger"
                  disabled={isBusy}
                  onClick={handleOpenRejectDialog}
                >
                  {isBusy ? md.decision.rejectingButton : md.decision.rejectButton}
                </Button>
              </div>
            </div>
          </div>
        </section>
      ) : (
        <div
          className={
            request.status === 'approved' ? styles.successBanner : styles.dangerBanner
          }
          role="status"
        >
          <strong>
            {interpolate(
              request.status === 'approved'
                ? md.decision.alreadyApprovedBanner
                : md.decision.alreadyRejectedBanner,
              {
                date: request.reviewedAt
                  ? formatDateUk(request.reviewedAt.slice(0, 10))
                  : '',
              },
            )}
          </strong>
          {request.comment ? (
            <span>
              {md.decision.moderatorCommentLabel} {request.comment}
            </span>
          ) : null}
        </div>
      )}

      <ConfirmActionDialog
        isOpen={isApproveDialogOpen}
        title={md.decision.confirmApproveTitle}
        message={interpolate(md.decision.confirmApproveMessage, {
          hotel: request.hotelName,
        })}
        keepLabel={md.decision.cancelButton}
        confirmLabel={
          isBusy ? md.decision.approvingButton : md.decision.confirmApproveButton
        }
        confirmVariant="primary"
        isBusy={isBusy}
        onClose={() => setIsApproveDialogOpen(false)}
        onConfirm={() => void handleConfirmApprove()}
      />

      <ConfirmActionDialog
        isOpen={isRejectDialogOpen}
        title={md.decision.confirmRejectTitle}
        message={interpolate(md.decision.confirmRejectMessage, {
          hotel: request.hotelName,
        })}
        keepLabel={md.decision.cancelButton}
        confirmLabel={
          isBusy ? md.decision.rejectingButton : md.decision.confirmRejectButton
        }
        confirmVariant="danger"
        isBusy={isBusy}
        onClose={() => setIsRejectDialogOpen(false)}
        onConfirm={() => void handleConfirmReject()}
      />
    </div>
  );
}
