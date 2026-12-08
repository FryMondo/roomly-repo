import { Navigate, Route, Routes } from 'react-router-dom';
import { CabinetLayout } from '@/layouts/CabinetLayout';
import { PublicLayout } from '@/layouts/PublicLayout';
import { uk } from '@/i18n';
import { AdminScaffoldPage } from '@/pages/admin/AdminScaffoldPage';
import { LoginPage } from '@/pages/auth/LoginPage';
import { RegisterPage } from '@/pages/auth/RegisterPage';
import { BookingPage } from '@/pages/client/booking/BookingPage';
import { BookingSuccessPage } from '@/pages/client/booking-success/BookingSuccessPage';
import { ClientBookingDetailsPage } from '@/pages/client/booking-details/ClientBookingDetailsPage';
import { ClientBookingsPage } from '@/pages/client/my-bookings/ClientBookingsPage';
import { ClientProfilePage } from '@/pages/client/profile/ClientProfilePage';
import { ManagerScaffoldPage } from '@/pages/manager/ManagerScaffoldPage';
import { HotelDetailsPage } from '@/pages/public/hotel-details/HotelDetailsPage';
import { HotelsCatalogPage } from '@/pages/public/hotels-catalog/HotelsCatalogPage';
import { RoomsComparisonPage } from '@/pages/public/rooms-comparison/RoomsComparisonPage';
import { RoomsPage } from '@/pages/public/rooms/RoomsPage';
import { AccessDeniedPage } from '@/pages/system/AccessDeniedPage';
import { NotFoundPage } from '@/pages/system/NotFoundPage';
import { ServiceUnavailablePage } from '@/pages/system/ServiceUnavailablePage';
import { ProtectedRoute } from './ProtectedRoute';
import { ROUTES } from './routes';

export function AppRouter() {
  return (
    <Routes>
      <Route element={<PublicLayout />}>
        <Route path={ROUTES.root} element={<Navigate to={ROUTES.hotels} replace />} />
        <Route path={ROUTES.hotels} element={<HotelsCatalogPage />} />
        <Route path={ROUTES.hotelDetails} element={<HotelDetailsPage />} />
        <Route path={ROUTES.hotelRooms} element={<RoomsPage />} />
        <Route path={ROUTES.roomsComparison} element={<RoomsComparisonPage />} />

        <Route path={ROUTES.login} element={<LoginPage />} />
        <Route path={ROUTES.register} element={<RegisterPage />} />

        <Route
          path={ROUTES.booking}
          element={
            <ProtectedRoute requiredRole="CLIENT" allowMockGuest>
              <BookingPage />
            </ProtectedRoute>
          }
        />
        <Route
          path={ROUTES.bookingSuccess}
          element={
            <ProtectedRoute requiredRole="CLIENT" allowMockGuest>
              <BookingSuccessPage />
            </ProtectedRoute>
          }
        />

        <Route path={ROUTES.forbidden} element={<AccessDeniedPage />} />
        <Route path={ROUTES.unavailable} element={<ServiceUnavailablePage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>

      <Route
        path="/client"
        element={
          <ProtectedRoute requiredRole="CLIENT">
            <CabinetLayout section="client" />
          </ProtectedRoute>
        }
      >
        <Route index element={<Navigate to={ROUTES.clientBookings} replace />} />
        <Route path="profile" element={<ClientProfilePage />} />
        <Route path="bookings" element={<ClientBookingsPage />} />
        <Route path="bookings/:bookingId" element={<ClientBookingDetailsPage />} />
      </Route>

      <Route
        path="/manager"
        element={
          <ProtectedRoute requiredRole="HOTEL_STAFF">
            <CabinetLayout section="manager" />
          </ProtectedRoute>
        }
      >
        <Route index element={<Navigate to={ROUTES.managerDashboard} replace />} />
        <Route
          path="dashboard"
          element={<ManagerScaffoldPage title={uk.cabinets.manager.nav.dashboard} />}
        />
        <Route
          path="hotels"
          element={<ManagerScaffoldPage title={uk.cabinets.manager.nav.hotels} />}
        />
        <Route
          path="hotels/new"
          element={<ManagerScaffoldPage title={uk.cabinets.manager.nav.createHotel} />}
        />
        <Route
          path="hotels/:hotelId"
          element={<ManagerScaffoldPage title="Деталі готелю (Менеджер)" />}
        />
        <Route
          path="hotels/:hotelId/edit"
          element={<ManagerScaffoldPage title="Редагування готелю" />}
        />
        <Route
          path="hotels/:hotelId/rooms"
          element={<ManagerScaffoldPage title="Керування номерами готелю" />}
        />
        <Route
          path="hotels/:hotelId/rooms/new"
          element={<ManagerScaffoldPage title="Створення номера" />}
        />
        <Route
          path="hotels/:hotelId/rooms/:roomId/edit"
          element={<ManagerScaffoldPage title="Редагування номера" />}
        />
        <Route
          path="bookings"
          element={<ManagerScaffoldPage title={uk.cabinets.manager.nav.bookings} />}
        />
        <Route
          path="bookings/:bookingId"
          element={<ManagerScaffoldPage title="Деталі бронювання (Менеджер)" />}
        />
        <Route
          path="guests"
          element={<ManagerScaffoldPage title={uk.cabinets.manager.nav.guests} />}
        />
      </Route>

      <Route
        path="/admin"
        element={
          <ProtectedRoute requiredRole="ADMIN">
            <CabinetLayout section="admin" />
          </ProtectedRoute>
        }
      >
        <Route index element={<Navigate to={ROUTES.adminDashboard} replace />} />
        <Route
          path="dashboard"
          element={<AdminScaffoldPage title={uk.cabinets.admin.nav.dashboard} />}
        />
        <Route
          path="hotels"
          element={<AdminScaffoldPage title={uk.cabinets.admin.nav.hotels} />}
        />
        <Route
          path="hotels/:hotelId"
          element={<AdminScaffoldPage title="Деталі готелю (Адмін)" />}
        />
        <Route
          path="users"
          element={<AdminScaffoldPage title={uk.cabinets.admin.nav.users} />}
        />
        <Route
          path="users/:userId"
          element={<AdminScaffoldPage title="Профіль користувача (Адмін)" />}
        />
        <Route
          path="managers"
          element={<AdminScaffoldPage title={uk.cabinets.admin.nav.managers} />}
        />
        <Route
          path="roles"
          element={<AdminScaffoldPage title={uk.cabinets.admin.nav.roles} />}
        />
        <Route
          path="moderation"
          element={<AdminScaffoldPage title={uk.cabinets.admin.nav.moderation} />}
        />
        <Route
          path="moderation/:requestId"
          element={<AdminScaffoldPage title="Деталі заявки на модерацію" />}
        />
        <Route
          path="bookings"
          element={<AdminScaffoldPage title={uk.cabinets.admin.nav.bookings} />}
        />
      </Route>
    </Routes>
  );
}
