import {
  DarkTheme,
  DefaultTheme,
  Stack,
  ThemeProvider,
  usePathname,
  useRouter,
} from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect } from 'react';
import { useColorScheme } from 'react-native';
import { AuthProvider, useAuth } from '@/contexts/auth-context';
import '@/global.css';

// Keep the native splash (logo on black) up until the animated splash in
// src/app/index.tsx has loaded its video, so there is no blank frame between.
void SplashScreen.preventAutoHideAsync();
SplashScreen.setOptions({ duration: 300, fade: true });

function NativeSplashFallback() {
  const pathname = usePathname();

  useEffect(() => {
    // Any route other than the animated splash (e.g. a deep link) hides the
    // native splash immediately.
    if (pathname !== '/') {
      SplashScreen.hide();
    }
  }, [pathname]);

  return null;
}

function AuthNavigationGuard() {
  const { session, isLoading } = useAuth();
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    if (isLoading || pathname === '/') {
      return;
    }

    const isAuthRoute = pathname.startsWith('/auth/');
    const isSignupRoute = pathname === '/auth/signup';
    const isWelcomeRoute = pathname === '/auth/welcome';
    if (!session && !isAuthRoute) {
      router.replace('/auth/login');
    } else if (
      session && isAuthRoute && !isSignupRoute && !isWelcomeRoute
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
      <NativeSplashFallback />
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
