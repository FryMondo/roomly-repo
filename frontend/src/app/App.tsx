import { BrowserRouter } from 'react-router-dom';
import { AuthProvider } from '@/context/AuthContext';
import { DevSettingsProvider } from '@/context/DevSettingsContext';
import { AppRouter } from './AppRouter';

export function App() {
  return (
    <DevSettingsProvider>
      <AuthProvider>
        <BrowserRouter>
          <AppRouter />
        </BrowserRouter>
      </AuthProvider>
    </DevSettingsProvider>
  );
}
