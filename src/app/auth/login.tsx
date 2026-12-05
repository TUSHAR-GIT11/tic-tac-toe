import { useRef, useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Link, useRouter } from 'expo-router';
import { supabase } from '@/services/supabase/client';

export default function LoginScreen() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [passwordVisible, setPasswordVisible] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const isSubmitting = useRef(false);

  const handleLogin = async () => {
    if (isSubmitting.current) {
      return;
    }

    const trimmedEmail = email.trim();
    setErrorMessage(null);

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setErrorMessage('Please enter a valid email address.');
      return;
    }

    if (!password) {
      setErrorMessage('Please enter your password.');
      return;
    }

    isSubmitting.current = true;
    setIsLoading(true);

    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: trimmedEmail,
        password,
      });

      if (error) {
        setErrorMessage(
          /invalid login credentials/i.test(error.message)
            ? 'Invalid email or password.'
            : error.message
        );
        return;
      }

      if (!data.session) {
        setErrorMessage('Login could not be completed. Please try again.');
        return;
      }

      router.replace('/home');
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : 'Unable to log in. Please try again.'
      );
    } finally {
      isSubmitting.current = false;
      setIsLoading(false);
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-[#F0EDFF]" edges={['top', 'bottom']}>
      <ScrollView
        className="flex-1"
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={{ flexGrow: 1 }}
      >
        <View className="flex-1 justify-center px-6 py-8">
            <View className="absolute -right-7 top-16 h-16 w-16 items-center justify-center rounded-full bg-white/50">
              <Text className="text-3xl font-bold text-violet-200">O</Text>
            </View>
            <View className="absolute left-5 top-24 h-12 w-12 items-center justify-center rounded-full bg-white/50">
              <Text className="text-2xl font-bold text-cyan-300">X</Text>
            </View>

            <View className="w-full max-w-md self-center">
              <View className="mb-6 items-center">
                <View className="mb-4 h-[68px] w-[68px] items-center justify-center rounded-2xl bg-[#302080] shadow-lg shadow-violet-300">
                  <Text className="text-3xl font-black tracking-tight">
                    <Text className="text-cyan-300">X</Text>
                    <Text className="text-pink-400">O</Text>
                  </Text>
                </View>
                <Text className="mb-1 text-center text-[30px] font-black tracking-tight text-slate-950">
                  XO <Text className="text-violet-700">Arena</Text>
                </Text>
                <View className="mb-2 flex-row items-center">
                  <View className="mr-2 h-px w-5 bg-amber-400" />
                  <Text className="text-base font-bold tracking-wide text-slate-700">
                    Tic-Tac-Toe
                  </Text>
                  <View className="ml-2 h-px w-5 bg-amber-400" />
                </View>
                <Text className="text-sm font-medium text-indigo-900/70">
                  Challenge • Play • Win
                </Text>
              </View>

              <View className="rounded-[28px] border border-white bg-white p-5 shadow-xl shadow-violet-200/70">
                <View className="mb-5">
                  <View className="mb-2 flex-row items-center">
                    <View className="mr-3 h-8 w-8 items-center justify-center rounded-full bg-violet-50">
                      <Text className="text-sm font-bold text-violet-800">@</Text>
                    </View>
                    <Text className="text-sm font-bold text-slate-800">Email</Text>
                  </View>
                  <View className="h-12 flex-row items-center rounded-2xl border border-violet-100 bg-[#F9F8FE] px-4">
                    <TextInput
                      className="h-full flex-1 text-sm text-slate-800"
                      value={email}
                      onChangeText={setEmail}
                      placeholder="you@example.com"
                      placeholderTextColor="#8B88A5"
                      keyboardType="email-address"
                      autoCapitalize="none"
                      autoCorrect={false}
                      textContentType="emailAddress"
                      accessibilityLabel="Email"
                      returnKeyType="next"
                      editable={!isLoading}
                    />
                  </View>
                </View>

                <View>
                  <View className="mb-2 flex-row items-center">
                    <View className="mr-3 h-8 w-8 items-center justify-center rounded-full bg-violet-50">
                      <Text className="text-sm font-bold text-violet-800">•</Text>
                    </View>
                    <Text className="text-sm font-bold text-slate-800">Password</Text>
                  </View>
                  <View className="h-12 flex-row items-center rounded-2xl border border-violet-100 bg-[#F9F8FE] px-4">
                    <TextInput
                      className="h-full flex-1 text-sm text-slate-800"
                      value={password}
                      onChangeText={setPassword}
                      placeholder="Enter your password"
                      placeholderTextColor="#8B88A5"
                      autoCapitalize="none"
                      autoCorrect={false}
                      secureTextEntry={!passwordVisible}
                      textContentType="password"
                      accessibilityLabel="Password"
                      returnKeyType="done"
                      editable={!isLoading}
                    />
                    <Pressable
                      onPress={() => setPasswordVisible((visible) => !visible)}
                      hitSlop={10}
                      accessibilityRole="button"
                      accessibilityLabel={passwordVisible ? 'Hide password' : 'Show password'}
                      className="ml-3 rounded-lg px-1 py-2"
                    >
                      <Text className="text-xs font-bold text-violet-700">
                        {passwordVisible ? 'Hide' : 'Show'}
                      </Text>
                    </Pressable>
                  </View>
                </View>

                <View className="mt-4 items-end">
                  <Link href="/auth/forgot-password" asChild>
                    <Pressable className="py-1">
                      <Text className="text-sm font-bold text-violet-700">
                        Forgot Password?
                      </Text>
                    </Pressable>
                  </Link>
                </View>

                {errorMessage && (
                  <View className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2">
                    <Text className="text-sm leading-5 text-rose-700">
                      {errorMessage}
                    </Text>
                  </View>
                )}

                <Pressable
                  onPress={() => {
                    void handleLogin();
                  }}
                  disabled={isLoading}
                  accessibilityRole="button"
                  accessibilityState={{ disabled: isLoading }}
                  className={`mt-5 h-14 flex-row items-center justify-center rounded-full bg-violet-700 active:bg-violet-800 ${
                    isLoading ? 'opacity-60' : ''
                  }`}
                >
                  <Text className="text-base font-extrabold tracking-wide text-white">
                    {isLoading ? 'Logging in...' : 'Login'}
                  </Text>
                  {!isLoading && (
                    <Text className="ml-3 text-lg font-bold text-white">→</Text>
                  )}
                </Pressable>
              </View>

              <View className="mt-6 flex-row justify-center">
                <Text className="text-sm text-indigo-950/80">Don&apos;t have an account?</Text>
                <Link href="/auth/signup" asChild>
                  <Pressable className="ml-1">
                    <Text className="text-sm font-bold text-violet-700">Sign Up</Text>
                  </Pressable>
                </Link>
              </View>
            </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

