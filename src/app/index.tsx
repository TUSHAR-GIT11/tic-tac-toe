import { useRouter } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect, useState } from 'react';
import { Image } from 'expo-image';
import { Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '@/contexts/auth-context';
import { ArcadeTheme } from '@/constants/theme';

const SPLASH_DURATION_MS = 2000;

export default function SplashScreenRoute() {
  const router = useRouter();
  const { session, isLoading, authError } = useAuth();
  const [splashFinished, setSplashFinished] = useState(false);

  useEffect(() => {
    SplashScreen.hide();
  }, []);

  useEffect(() => {
    const timeout = setTimeout(() => setSplashFinished(true), SPLASH_DURATION_MS);
    return () => clearTimeout(timeout);
  }, []);

  useEffect(() => {
    if (splashFinished && !isLoading) {
      router.replace(session ? '/home' : '/auth/signup');
    }
  }, [isLoading, router, session, splashFinished]);

  return (
    <SafeAreaView
      className="w-full flex-1"
      edges={['top', 'bottom']}
      style={{ backgroundColor: ArcadeTheme.backgroundDeep }}
    >
      <View className="w-full flex-1 items-center justify-center overflow-hidden px-3">
        <Image
          source={require('../../assets/images/xo-quest-logo.png')}
          style={{ width: '100%', height: 300 }}
          contentFit="contain"
          accessibilityLabel="XO Quest logo"
        />

      {authError && (
        <Text className="absolute bottom-12 px-6 text-center text-xs text-[#FFE2A3]">
          {authError}
        </Text>
      )}
    </View>
    </SafeAreaView>
  );
}
