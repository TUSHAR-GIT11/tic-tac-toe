import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import { useAuth } from '@/contexts/auth-context';

const SPLASH_VIDEO = require('../../assets/images/splash-video.gif');

// splash-video.gif runs ~3.0s (89 frames). Navigate just after it finishes so
// it never visibly loops.
const SPLASH_VIDEO_DURATION_MS = 3050;

export default function SplashScreenRoute() {
  const router = useRouter();
  const { session, isLoading, authError } = useAuth();
  const [videoStarted, setVideoStarted] = useState(false);
  const [videoFinished, setVideoFinished] = useState(false);

  const startVideo = useCallback(() => {
    SplashScreen.hide();
    setVideoStarted(true);
  }, []);

  useEffect(() => {
    if (!videoStarted) {
      return;
    }

    const timeout = setTimeout(() => setVideoFinished(true), SPLASH_VIDEO_DURATION_MS);
    return () => clearTimeout(timeout);
  }, [videoStarted]);

  useEffect(() => {
    if (videoFinished && !isLoading) {
      router.replace(session ? '/home' : '/auth/signup');
    }
  }, [isLoading, router, session, videoFinished]);

  return (
    <View className="flex-1 items-center justify-center bg-black">
      <StatusBar style="light" hidden />
      <Image
        source={SPLASH_VIDEO}
        style={{ width: '100%', height: '100%' }}
        contentFit="contain"
        autoplay
        cachePolicy="memory"
        onLoad={startVideo}
        onError={startVideo}
        accessibilityLabel="XO Quest"
      />

      {authError && (
        <Text className="absolute bottom-12 px-6 text-center text-xs text-[#FFE2A3]">
          {authError}
        </Text>
      )}
    </View>
  );
}
