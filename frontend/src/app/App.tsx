import { BrowserRouter } from 'react-router-dom';
import { AuthProvider } from '@/context/AuthContext';
import { DevSettingsProvider } from '@/context/DevSettingsContext';
import { LocaleProvider } from '@/context/LocaleContext';
import { ThemeProvider } from '@/context/ThemeContext';
import { AppRouter } from './AppRouter';

export function App() {
  return (
    <ThemeProvider>
      <LocaleProvider>
        <DevSettingsProvider>
          <AuthProvider>
            <BrowserRouter>
              <AppRouter />
            </BrowserRouter>
          </AuthProvider>
        </DevSettingsProvider>
      </LocaleProvider>
    </ThemeProvider>
  );
}
