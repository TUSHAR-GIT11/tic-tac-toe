import { useEffect, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { supabase } from '@/services/supabase/client';

export default function HomeDashboardScreen() {
  const router = useRouter();
  const [greetingName, setGreetingName] = useState<string | null>(null);
  const [greetingError, setGreetingError] = useState<string | null>(null);

  useEffect(() => {
    let isMounted = true;

    const loadGreetingName = async () => {
      try {
        const { data, error } = await supabase.auth.getUser();

        if (!isMounted) {
          return;
        }

        if (error) {
          setGreetingError(error.message);
          return;
        }

        if (!data.user) {
          setGreetingError('No signed-in user was found.');
          return;
        }

        const username = data.user.user_metadata?.username;
        const emailName = data.user.email?.split('@')[0];
        setGreetingName(
          typeof username === 'string' && username.trim()
            ? username.trim()
            : emailName?.trim() || 'there'
        );
      } catch (error) {
        if (isMounted) {
          setGreetingError(
            error instanceof Error
              ? error.message
              : 'Unable to load your name.'
          );
        }
      }
    };

    void loadGreetingName();

    return () => {
      isMounted = false;
    };
  }, []);

  return (
    <SafeAreaView className="flex-1 bg-[#F1EEFF]" edges={['top', 'bottom']}>
      <ScrollView
        className="flex-1"
        contentContainerStyle={{ flexGrow: 1 }}
        showsVerticalScrollIndicator={false}
      >
        <View className="relative w-full max-w-xl flex-1 self-center overflow-hidden px-6 py-5">
          <View className="absolute -right-24 -top-24 h-72 w-72 rounded-full bg-white/45" />
          <View className="absolute -bottom-28 -left-20 h-64 w-64 rounded-full bg-[#DED6FF]/70" />

          <View className="flex-row items-center justify-between">
            <View>
              <Text className="text-[24px] font-extrabold tracking-tight text-[#151936]">
                Hi, {greetingName ?? 'there'} <Text>👋</Text>
              </Text>
              <Text className="mt-1 text-sm font-medium text-indigo-900/65" numberOfLines={2}>
                {greetingError ?? 'Ready for a new match?'}
              </Text>
            </View>
            <Pressable
              onPress={() => router.push('/profile')}
              accessibilityRole="button"
              accessibilityLabel="Open profile"
              className="h-12 w-12 items-center justify-center rounded-full bg-[#4032B8] shadow-lg shadow-indigo-300"
            >
              <View className="mb-1 h-3 w-3 rounded-full bg-white" />
              <View className="h-3 w-6 rounded-t-full bg-white" />
            </Pressable>
          </View>

          <View className="h-[230px] items-center justify-center">
            <Text className="absolute left-[22%] top-0 rotate-[-12deg] text-[76px] font-black text-cyan-400">
              X
            </Text>
            <Text className="absolute right-[23%] top-1 rotate-[10deg] text-[76px] font-black text-fuchsia-500">
              O
            </Text>
            <View className="absolute left-[15%] top-[68px] h-1 w-6 rotate-[25deg] rounded-full bg-cyan-400" />
            <View className="absolute left-[18%] top-[84px] h-1 w-4 rotate-[45deg] rounded-full bg-cyan-400" />
            <View className="absolute right-[15%] top-[68px] h-1 w-6 rotate-[-25deg] rounded-full bg-violet-600" />
            <View className="absolute right-[18%] top-[84px] h-1 w-4 rotate-[-45deg] rounded-full bg-violet-600" />

            <View className="absolute bottom-7 h-28 w-[250px] rotate-[-8deg] rounded-[28px] bg-[#32118E] shadow-xl shadow-indigo-300" />
            <View className="absolute bottom-9 h-28 w-[250px] rotate-[-8deg] overflow-hidden rounded-[26px] border border-violet-300/40 bg-[#6329D4] shadow-lg shadow-violet-300">
              <View className="flex-1 flex-row border-b border-white/40">
                <View className="flex-1 items-center justify-center border-r border-white/40" />
                <View className="flex-1 items-center justify-center border-r border-white/40">
                  <Text className="text-2xl font-black text-cyan-300">X</Text>
                </View>
                <View className="flex-1 items-center justify-center" />
              </View>
              <View className="flex-1 flex-row border-b border-white/40">
                <View className="flex-1 items-center justify-center border-r border-white/40">
                  <Text className="text-2xl font-black text-cyan-300">X</Text>
                </View>
                <View className="flex-1 items-center justify-center border-r border-white/40">
                  <Text className="text-2xl font-black text-pink-400">O</Text>
                </View>
                <View className="flex-1 items-center justify-center">
                  <Text className="text-2xl font-black text-violet-200">X</Text>
                </View>
              </View>
              <View className="flex-1 flex-row">
                <View className="flex-1 items-center justify-center border-r border-white/40" />
                <View className="flex-1 items-center justify-center border-r border-white/40">
                  <Text className="text-2xl font-black text-pink-400">O</Text>
                </View>
                <View className="flex-1 items-center justify-center" />
              </View>
            </View>
          </View>

          <View className="flex-1 justify-center">
            <Pressable
              onPress={() => router.push('/game/local')}
              accessibilityRole="button"
              className="mb-2 h-[88px] flex-row items-center rounded-[24px] border border-violet-200 bg-[#FAF7FF] px-4 shadow-md shadow-violet-200/70"
            >
                <View className="mr-4 h-14 w-14 items-center justify-center rounded-[18px] bg-[#E9D9FF]">
                  <View className="mb-1 flex-row items-end">
                    <View className="mr-1 mt-1 h-2.5 w-2.5 rounded-full bg-violet-700" />
                    <View className="mr-1 h-3.5 w-3.5 rounded-full bg-violet-700" />
                    <View className="mt-1 h-2.5 w-2.5 rounded-full bg-violet-700" />
                  </View>
                  <View className="flex-row items-end">
                    <View className="mr-1 h-2.5 w-3 rounded-t-full bg-violet-700" />
                    <View className="mr-1 h-3 w-3.5 rounded-t-full bg-violet-700" />
                    <View className="h-2.5 w-3 rounded-t-full bg-violet-700" />
                  </View>
                </View>
                <View className="flex-1">
                  <Text className="text-base font-extrabold text-[#171A36]">
                    Player vs Player
                  </Text>
                  <Text className="mt-1 text-xs font-medium text-indigo-950/65">
                    Play on the same device
                  </Text>
                </View>
                <Text className="text-3xl font-light text-violet-700">›</Text>
            </Pressable>

            <Pressable
              onPress={() => router.push('/game/ai')}
              accessibilityRole="button"
              className="mb-2 h-[88px] flex-row items-center rounded-[24px] border border-sky-200 bg-[#F2FAFF] px-4 shadow-md shadow-sky-200/70"
            >
                <View className="mr-4 h-14 w-14 items-center justify-center rounded-[18px] bg-[#D5F1FF]">
                  <View className="mb-1 h-1.5 w-1.5 rounded-full bg-sky-600" />
                  <View className="h-7 w-9 items-center justify-center rounded-lg bg-sky-600">
                    <View className="flex-row">
                      <View className="mr-2 h-1.5 w-1.5 rounded-full bg-white" />
                      <View className="h-1.5 w-1.5 rounded-full bg-white" />
                    </View>
                    <View className="mt-1 h-0.5 w-3 rounded-full bg-white" />
                  </View>
                </View>
                <View className="flex-1">
                  <Text className="text-base font-extrabold text-[#171A36]">
                    Player vs AI
                  </Text>
                  <Text className="mt-1 text-xs font-medium text-indigo-950/65">
                    Challenge the computer
                  </Text>
                </View>
                <Text className="text-3xl font-light text-sky-700">›</Text>
            </Pressable>

            <Pressable
              onPress={() => router.push('/game/online')}
              accessibilityRole="button"
              className="h-[88px] flex-row items-center rounded-[24px] border border-orange-200 bg-[#FFF8F2] px-4 shadow-md shadow-orange-200/70"
            >
                <View className="mr-4 h-14 w-14 items-center justify-center rounded-[18px] bg-[#FFEBD7]">
                  <View className="items-center">
                    <View className="h-6 w-9 items-center overflow-hidden">
                      <View className="absolute top-0 h-9 w-9 rounded-full border-[3px] border-[#A65C1E]" />
                      <View className="absolute top-1 h-7 w-7 rounded-full border-[3px] border-[#A65C1E]" />
                      <View className="absolute top-2 h-5 w-5 rounded-full border-[3px] border-[#A65C1E]" />
                    </View>
                    <View className="mt-0.5 h-1.5 w-1.5 rounded-full bg-[#A65C1E]" />
                  </View>
                </View>
                <View className="flex-1">
                  <Text className="text-base font-extrabold text-[#171A36]">
                    Online Multiplayer
                  </Text>
                  <Text className="mt-1 text-xs font-medium text-indigo-950/65">
                    Play with friends via room code
                  </Text>
                </View>
                <Text className="text-3xl font-light text-amber-700">›</Text>
            </Pressable>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
