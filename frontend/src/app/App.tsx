import { BrowserRouter } from 'react-router-dom';
import { AuthProvider } from '@/context/AuthContext';
import { DevSettingsProvider } from '@/context/DevSettingsContext';
import { LocaleProvider } from '@/context/LocaleContext';
import { RoomComparisonProvider } from '@/context/RoomComparisonContext';
import { ThemeProvider } from '@/context/ThemeContext';
import { AppRouter } from './AppRouter';

export function App() {
  return (
    <ThemeProvider>
      <LocaleProvider>
        <DevSettingsProvider>
          <AuthProvider>
            <RoomComparisonProvider>
              <BrowserRouter>
                <AppRouter />
              </BrowserRouter>
            </RoomComparisonProvider>
          </AuthProvider>
        </DevSettingsProvider>
      </LocaleProvider>
    </ThemeProvider>
  );
}
