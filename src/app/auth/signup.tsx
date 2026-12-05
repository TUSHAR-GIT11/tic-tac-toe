import { useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Link, useRouter } from 'expo-router';
import { supabase } from '@/services/supabase/client';

type AuthFieldProps = {
  label: string;
  placeholder: string;
  value: string;
  onChangeText: (value: string) => void;
  keyboardType?: 'default' | 'email-address';
  secureTextEntry?: boolean;
  showToggle?: boolean;
  visible?: boolean;
  onToggle?: () => void;
  editable?: boolean;
};

function AuthField({
  label,
  placeholder,
  value,
  onChangeText,
  keyboardType = 'default',
  secureTextEntry = false,
  showToggle = false,
  visible = false,
  onToggle,
  editable = true,
}: AuthFieldProps) {
  const fieldIcon = label === 'Username' ? 'U' : label === 'Email' ? '@' : '•';

  return (
    <View className="mb-4">
      <View className="mb-2 flex-row items-center">
        <View className="mr-3 h-8 w-8 items-center justify-center rounded-full bg-violet-50">
          <Text className="text-sm font-bold text-violet-800">{fieldIcon}</Text>
        </View>
        <Text className="text-sm font-bold text-slate-800">{label}</Text>
      </View>
      <View className="h-12 flex-row items-center rounded-2xl border border-violet-100 bg-[#F9F8FE] px-4">
        <TextInput
          className="h-full flex-1 text-sm text-slate-800"
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor="#8B88A5"
          keyboardType={keyboardType}
          autoCapitalize="none"
          autoCorrect={false}
          secureTextEntry={secureTextEntry && !visible}
          textContentType={
            secureTextEntry
              ? 'newPassword'
              : keyboardType === 'email-address'
                ? 'emailAddress'
                : 'username'
          }
          accessibilityLabel={label}
          editable={editable}
        />
        {showToggle && (
          <Pressable
            onPress={onToggle}
            hitSlop={10}
            accessibilityRole="button"
            accessibilityLabel={visible ? `Hide ${label.toLowerCase()}` : `Show ${label.toLowerCase()}`}
            className="ml-3 rounded-lg px-1 py-2"
          >
            <Text className="text-xs font-bold text-violet-700">
              {visible ? 'Hide' : 'Show'}
            </Text>
          </Pressable>
        )}
      </View>
    </View>
  );
}

export default function SignupScreen() {
  const router = useRouter();
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [passwordVisible, setPasswordVisible] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const handleSignUp = async () => {
    const trimmedUsername = username.trim();
    const trimmedEmail = email.trim();

    setErrorMessage(null);
    setSuccessMessage(null);

    if (!trimmedUsername) {
      setErrorMessage('Please enter a username.');
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setErrorMessage('Please enter a valid email address.');
      return;
    }

    if (password.length < 6) {
      setErrorMessage('Your password must be at least 6 characters long.');
      return;
    }

    setIsLoading(true);

    try {
      const { data, error } = await supabase.auth.signUp({
        email: trimmedEmail,
        password,
        options: {
          data: {
            username: trimmedUsername,
          },
        },
      });

      if (error) {
        setErrorMessage(error.message);
        return;
      }

      if (!data.user) {
        setErrorMessage('Your account could not be created. Please try again.');
        return;
      }

      if (data.session) {
        router.replace('/home');
      } else {
        setSuccessMessage(
          'Your account has been created. Check your email for a verification link before signing in.'
        );
      }
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : 'Unable to create your account. Please try again.'
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-[#F0EDFF]" edges={['top', 'bottom']}>
      <ScrollView
        className="flex-1"
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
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
                <AuthField
                  label="Username"
                  placeholder="Choose a player name"
                  value={username}
                  onChangeText={setUsername}
                  editable={!isLoading}
                />
                <AuthField
                  label="Email"
                  placeholder="you@example.com"
                  keyboardType="email-address"
                  value={email}
                  onChangeText={setEmail}
                  editable={!isLoading}
                />
                <AuthField
                  label="Password"
                  placeholder="Create a password"
                  value={password}
                  onChangeText={setPassword}
                  secureTextEntry
                  showToggle
                  visible={passwordVisible}
                  onToggle={() => setPasswordVisible((value) => !value)}
                  editable={!isLoading}
                />

                {errorMessage && (
                  <View className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2">
                    <Text className="text-sm leading-5 text-rose-700">
                      {errorMessage}
                    </Text>
                  </View>
                )}
                {successMessage && (
                  <View className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2">
                    <Text className="text-sm leading-5 text-emerald-700">
                      {successMessage}
                    </Text>
                  </View>
                )}

                <Pressable
                  onPress={() => {
                    void handleSignUp();
                  }}
                  disabled={isLoading}
                  accessibilityRole="button"
                  accessibilityState={{ disabled: isLoading }}
                  className={`mt-1 h-14 flex-row items-center justify-center rounded-full bg-violet-700 active:bg-violet-800 ${
                    isLoading ? 'opacity-60' : ''
                  }`}
                >
                  {isLoading && (
                    <ActivityIndicator
                      size="small"
                      color="#ffffff"
                      className="mr-2"
                    />
                  )}
                  <Text className="text-base font-extrabold tracking-wide text-white">
                    {isLoading ? 'Creating account...' : 'Create Account'}
                  </Text>
                  {!isLoading && (
                    <Text className="ml-3 text-lg font-bold text-white">→</Text>
                  )}
                </Pressable>
              </View>

              <View className="mt-6 flex-row justify-center">
                <Text className="text-sm text-indigo-950/80">Already have an account?</Text>
                <Link href="/auth/login" asChild>
                  <Pressable className="ml-1">
                    <Text className="text-sm font-bold text-violet-700">Login</Text>
                  </Pressable>
                </Link>
              </View>
            </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}


