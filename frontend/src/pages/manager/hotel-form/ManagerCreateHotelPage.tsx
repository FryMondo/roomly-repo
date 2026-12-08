import { ArrowLeft } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { getUserErrorMessage } from '@/api/apiError';
import { useLocale } from '@/context/LocaleContext';
import { getServices } from '@/services';
import type { CreateHotelInput } from '@/types';
import type { HotelFormValues } from '@/utils/managerValidation';
import { buildEmptyHotelAmenities, HotelForm } from '../components/HotelForm';
import { useManagerCabinetContext } from '../useManagerCabinetContext';
import styles from '../ManagerPages.module.css';

export function ManagerCreateHotelPage() {
  const { t } = useLocale();
  const navigate = useNavigate();
  const { effectiveManagerId, buildPath } = useManagerCabinetContext();
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const defaultValues = useMemo<HotelFormValues>(
    () => ({
      name: '',
      city: '',
      district: '',
      street: '',
      buildingNumber: '',
      shortDescription: '',
      description: '',
      phone: '',
      email: '',
      website: '',
      instagram: '',
      telegram: '',
      amenities: buildEmptyHotelAmenities(),
      images: [],
    }),
    [],
  );

  const handleCreate = async (input: CreateHotelInput) => {
    setErrorMessage(null);
    try {
      const created = await getServices().manager.createHotel(effectiveManagerId, input);
      navigate(buildPath(`hotels/${created.id}`), { replace: true });
    } catch (error: unknown) {
      setErrorMessage(getUserErrorMessage(error));
    }
  };

  return (
    <div className={styles.panel}>
      <Link to={buildPath('hotels')} className={styles.backLink}>
        <ArrowLeft size={16} aria-hidden="true" />
        <span>{t.cabinets.manager.hotelDetails.backToHotels}</span>
      </Link>

      <div>
        <h1 className={styles.title}>{t.cabinets.manager.hotelForm.createTitle}</h1>
        <p className={styles.subtitle}>{t.cabinets.manager.hotelForm.createSubtitle}</p>
      </div>

      <HotelForm
        defaultValues={defaultValues}
        submitLabel={t.cabinets.manager.hotelForm.actions.createSubmit}
        onSubmitValues={handleCreate}
        onCancel={() => navigate(buildPath('hotels'))}
        errorMessage={errorMessage}
      />
    </div>
  );
}
