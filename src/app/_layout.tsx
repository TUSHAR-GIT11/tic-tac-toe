import {
  DarkTheme,
  DefaultTheme,
  Stack,
  ThemeProvider,
  usePathname,
  useRouter,
} from 'expo-router';
import { useEffect } from 'react';
import { useColorScheme } from 'react-native';
import { AuthProvider, useAuth } from '@/contexts/auth-context';
import '@/global.css';

function AuthNavigationGuard() {
  const { session, isLoading } = useAuth();
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    if (isLoading || pathname === '/') {
      return;
    }

    const isAuthRoute = pathname.startsWith('/auth/');
    const isPasswordReset = pathname === '/auth/reset-password';
    const isSignupRoute = pathname === '/auth/signup';
    const isWelcomeRoute = pathname === '/auth/welcome';
    if (!session && !isAuthRoute) {
      router.replace('/auth/login');
    } else if (
      session &&
      isAuthRoute &&
      !isPasswordReset &&
      !isSignupRoute &&
      !isWelcomeRoute
    ) {
      router.replace('/home');
    }
  }, [isLoading, pathname, router, session]);

  return null;
}

function RootNavigator() {
  const colorScheme = useColorScheme();

  return (
    <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
      <AuthNavigationGuard />
      <Stack screenOptions={{ headerShown: false }} />
    </ThemeProvider>
  );
}

export default function RootLayout() {
  return (
    <AuthProvider>
      <RootNavigator />
    </AuthProvider>
  );
}
