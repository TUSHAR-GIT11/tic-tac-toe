import { useEffect } from 'react';
import { Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';

const SPLASH_DURATION_MS = 1800;

export default function SplashScreen() {
  const router = useRouter();

  useEffect(() => {
    const timeout = setTimeout(() => {
      router.replace('/auth/signup');
    }, SPLASH_DURATION_MS);

    return () => clearTimeout(timeout);
  }, [router]);

  return (
    <SafeAreaView className="flex-1 bg-[#070B14]">
      <View className="flex-1 items-center justify-center px-8">
        <View className="mb-10 h-48 w-48 items-center justify-center rounded-full border border-cyan-300/10 bg-cyan-300/[0.04]">
          <View className="h-36 w-36 rounded-[28px] border border-slate-700 bg-[#0D1321] p-2">
            <View className="flex-1 flex-row border-b border-slate-700">
              <View className="flex-1 items-center justify-center border-r border-slate-700">
                <Text className="text-3xl font-black text-cyan-300">X</Text>
              </View>
              <View className="flex-1 items-center justify-center">
                <Text className="text-3xl font-black text-violet-400">O</Text>
              </View>
              <View className="flex-1 border-l border-slate-700" />
            </View>
            <View className="flex-1 flex-row border-b border-slate-700">
              <View className="flex-1 border-r border-slate-700" />
              <View className="flex-1 items-center justify-center">
                <Text className="text-3xl font-black text-cyan-300">X</Text>
              </View>
              <View className="flex-1 border-l border-slate-700" />
            </View>
            <View className="flex-1 flex-row">
              <View className="flex-1 border-r border-slate-700" />
              <View className="flex-1 items-center justify-center">
                <Text className="text-3xl font-black text-violet-400">O</Text>
              </View>
              <View className="flex-1 border-l border-slate-700" />
            </View>
          </View>
        </View>

        <Text className="text-center text-3xl font-black tracking-[5px] text-white">
          TIC-TAC-TOE
        </Text>
        <Text className="mt-3 text-center text-xs font-semibold uppercase tracking-[4px] text-slate-500">
          Make your move
        </Text>

        <View className="mt-12 h-1 w-16 overflow-hidden rounded-full bg-slate-800">
          <View className="h-full w-2/3 rounded-full bg-cyan-300" />
        </View>
      </View>
    </SafeAreaView>
  );
}
