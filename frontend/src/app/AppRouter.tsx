import { Navigate, Route, Routes } from 'react-router-dom';
import { CabinetLayout } from '@/layouts/CabinetLayout';
import { PublicLayout } from '@/layouts/PublicLayout';
import { AdminScaffoldPage } from '@/pages/admin/AdminScaffoldPage';
import { LoginPage } from '@/pages/auth/LoginPage';
import { RegisterPage } from '@/pages/auth/RegisterPage';
import { BookingPage } from '@/pages/client/booking/BookingPage';
import { BookingSuccessPage } from '@/pages/client/booking-success/BookingSuccessPage';
import { ClientBookingDetailsPage } from '@/pages/client/booking-details/ClientBookingDetailsPage';
import { ClientBookingsPage } from '@/pages/client/my-bookings/ClientBookingsPage';
import { ClientProfilePage } from '@/pages/client/profile/ClientProfilePage';
import { ManagerBookingDetailsPage } from '@/pages/manager/booking-details/ManagerBookingDetailsPage';
import { ManagerBookingsPage } from '@/pages/manager/bookings/ManagerBookingsPage';
import { ManagerDashboardPage } from '@/pages/manager/dashboard/ManagerDashboardPage';
import { ManagerGuestsPage } from '@/pages/manager/guests/ManagerGuestsPage';
import { ManagerHotelDetailsPage } from '@/pages/manager/hotel-details/ManagerHotelDetailsPage';
import { ManagerCreateHotelPage } from '@/pages/manager/hotel-form/ManagerCreateHotelPage';
import { ManagerEditHotelPage } from '@/pages/manager/hotel-form/ManagerEditHotelPage';
import { ManagerHotelsPage } from '@/pages/manager/hotels/ManagerHotelsPage';
import { ManagerCreateRoomPage } from '@/pages/manager/room-form/ManagerCreateRoomPage';
import { ManagerEditRoomPage } from '@/pages/manager/room-form/ManagerEditRoomPage';
import { ManagerRoomsPage } from '@/pages/manager/rooms/ManagerRoomsPage';
import { HotelDetailsPage } from '@/pages/public/hotel-details/HotelDetailsPage';
import { HotelsCatalogPage } from '@/pages/public/hotels-catalog/HotelsCatalogPage';
import { RoomsComparisonPage } from '@/pages/public/rooms-comparison/RoomsComparisonPage';
import { RoomsPage } from '@/pages/public/rooms/RoomsPage';
import { AccessDeniedPage } from '@/pages/system/AccessDeniedPage';
import { NotFoundPage } from '@/pages/system/NotFoundPage';
import { ServiceUnavailablePage } from '@/pages/system/ServiceUnavailablePage';
import { ProtectedRoute } from './ProtectedRoute';
import { ROUTES } from './routes';

function renderManagerSubRoutes() {
  return (
    <>
      <Route index element={<Navigate to="dashboard" replace />} />
      <Route path="dashboard" element={<ManagerDashboardPage />} />
      <Route path="hotels" element={<ManagerHotelsPage />} />
      <Route path="hotels/new" element={<ManagerCreateHotelPage />} />
      <Route path="hotels/:hotelId" element={<ManagerHotelDetailsPage />} />
      <Route path="hotels/:hotelId/edit" element={<ManagerEditHotelPage />} />
      <Route path="hotels/:hotelId/rooms" element={<ManagerRoomsPage />} />
      <Route path="hotels/:hotelId/rooms/new" element={<ManagerCreateRoomPage />} />
      <Route path="hotels/:hotelId/rooms/:roomId/edit" element={<ManagerEditRoomPage />} />
      <Route path="bookings" element={<ManagerBookingsPage />} />
      <Route path="bookings/:bookingId" element={<ManagerBookingDetailsPage />} />
      <Route path="guests" element={<ManagerGuestsPage />} />
    </>
  );
}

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
            <ProtectedRoute requiredRole="CLIENT">
              <BookingPage />
            </ProtectedRoute>
          }
        />
        <Route
          path={ROUTES.bookingSuccess}
          element={
            <ProtectedRoute requiredRole="CLIENT">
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
        {renderManagerSubRoutes()}
      </Route>

      <Route
        path={ROUTES.adminManagerCabinet}
        element={
          <ProtectedRoute requiredRole="ADMIN">
            <CabinetLayout section="manager" adminManagerContext />
          </ProtectedRoute>
        }
      >
        {renderManagerSubRoutes()}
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
        <Route path="dashboard" element={<AdminScaffoldPage pageKey="dashboard" />} />
        <Route path="hotels" element={<AdminScaffoldPage pageKey="hotels" />} />
        <Route path="hotels/:hotelId" element={<AdminScaffoldPage pageKey="hotelDetails" />} />
        <Route path="users" element={<AdminScaffoldPage pageKey="users" />} />
        <Route path="users/:userId" element={<AdminScaffoldPage pageKey="userDetails" />} />
        <Route path="managers" element={<AdminScaffoldPage pageKey="managers" />} />
        <Route path="roles" element={<AdminScaffoldPage pageKey="roles" />} />
        <Route path="moderation" element={<AdminScaffoldPage pageKey="moderation" />} />
        <Route
          path="moderation/:requestId"
          element={<AdminScaffoldPage pageKey="moderationDetails" />}
        />
        <Route path="bookings" element={<AdminScaffoldPage pageKey="bookings" />} />
      </Route>
    </Routes>
  );
}
