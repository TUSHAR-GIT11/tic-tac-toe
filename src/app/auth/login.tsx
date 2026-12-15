import { useEffect, useRef, useState, type ComponentRef } from 'react';
import {
  ActivityIndicator,
  Animated,
  Pressable,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Link, useRouter } from 'expo-router';
import { Eye, EyeOff } from 'lucide-react-native';
import { signIn } from '@/services/api/auth-client';
import { KeyboardScrollView } from '@/components/ui/keyboard-scroll-view';
import { HomeThemeBackground } from '@/components/ui/home-theme-background';
import { ArcadeTheme } from '@/constants/theme';

function AnimatedMark({ mark, delay }: { mark: string; delay: number }) {
  const [movement] = useState(() => new Animated.Value(0));

  useEffect(() => {
    const animation = Animated.loop(
      Animated.sequence([
        Animated.delay(delay),
        Animated.timing(movement, {
          toValue: 1,
          duration: 450,
          useNativeDriver: true,
        }),
        Animated.timing(movement, {
          toValue: 0,
          duration: 450,
          useNativeDriver: true,
        }),
        Animated.delay(900),
      ])
    );

    animation.start();
    return () => animation.stop();
  }, [delay, movement]);

  return (
    <Animated.Text
      className={`text-[31px] font-black ${
        mark === 'X' ? 'text-[#F6D991]' : 'text-[#FFEBC2]'
      }`}
      style={{
        transform: [
          {
            translateY: movement.interpolate({
              inputRange: [0, 1],
              outputRange: [0, -5],
            }),
          },
          {
            rotate: movement.interpolate({
              inputRange: [0, 1],
              outputRange: ['0deg', mark === 'X' ? '-7deg' : '7deg'],
            }),
          },
          {
            scale: movement.interpolate({
              inputRange: [0, 1],
              outputRange: [1, 1.08],
            }),
          },
        ],
      }}
    >
      {mark}
    </Animated.Text>
  );
}

function ArcadeBoard() {
  const marks = ['X', null, 'O', null, 'X', null, 'O', null, 'X'];
  const [pulse] = useState(() => new Animated.Value(0));

  useEffect(() => {
    const animation = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 1,
          duration: 1100,
          useNativeDriver: true,
        }),
        Animated.timing(pulse, {
          toValue: 0,
          duration: 1100,
          useNativeDriver: true,
        }),
      ])
    );

    animation.start();
    return () => animation.stop();
  }, [pulse]);

  return (
    <View className="h-[218px] w-[218px] items-center justify-center rounded-[34px] border-[3px] border-[#78613A] bg-[#211F1B] shadow-2xl shadow-black">
      <Animated.View
        pointerEvents="none"
        className="absolute inset-[2px] rounded-[29px] border-2 border-[#F6D991]"
        style={{
          opacity: pulse.interpolate({
            inputRange: [0, 1],
            outputRange: [0.35, 1],
          }),
        }}
      />
      <View className="absolute left-3 right-3 top-4 h-1 rounded-full bg-[#CFA65A]/70" />
      <View className="absolute bottom-4 left-8 h-1 w-28 rotate-[-2deg] rounded-full bg-[#78613A]/40" />
      <View className="h-[168px] w-[168px] flex-row flex-wrap rounded-[22px] border-2 border-[#8F6C35] bg-[#181711] p-2 shadow-lg shadow-black">
        {marks.map((mark, index) => (
          <View
            key={index}
            className="h-[48px] w-[48px] items-center justify-center border-[#78613A]"
            style={{
              borderRightWidth: index % 3 === 2 ? 0 : 2,
              borderBottomWidth: index >= 6 ? 0 : 2,
            }}
          >
            {mark && <AnimatedMark mark={mark} delay={index * 150} />}
          </View>
        ))}
      </View>
    </View>
  );
}

export default function LoginScreen() {
  const submitRef = useRef<ComponentRef<typeof View>>(null);
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isPasswordStep, setIsPasswordStep] = useState(false);
  const [passwordVisible, setPasswordVisible] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const isSubmitting = useRef(false);

  const handleContinue = () => {
    setErrorMessage(null);

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setErrorMessage('Please enter a valid email address.');
      return;
    }

    setIsPasswordStep(true);
  };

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
      await signIn(trimmedEmail, password);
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
    <SafeAreaView
      className="flex-1"
      edges={['top', 'bottom']}
      style={{ backgroundColor: ArcadeTheme.backgroundDeep }}
    >
      <View
        className="flex-1 overflow-hidden"
        style={{ backgroundColor: ArcadeTheme.background }}
      >
        <HomeThemeBackground />
          <KeyboardScrollView
            revealRef={submitRef}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ paddingBottom: 24 }}
          >
          <View className="relative w-full px-5 pb-7 pt-5">

          <View className="w-full max-w-md self-center">
            <View className="mb-6 items-center">
              <View className="mb-5">
                <ArcadeBoard />
              </View>

              <Text className="text-center text-[35px] font-black leading-[42px] tracking-[-1.6px] text-[#F5EBD8]">
                Welcome back.
              </Text>
              <Text className="mt-1 text-center text-[14px] font-medium leading-5 text-[#BBAE95]">
                Sign in and make your next move.
              </Text>
            </View>

            <View className="rounded-[28px] border-2 border-[#78613A] bg-[#211F1B]/95 px-5 pb-5 pt-5 shadow-2xl shadow-black">
              <View className="mb-5 flex-row items-center justify-center">
                <View className="flex-row items-center">
                  <View
                    className={`h-7 w-7 items-center justify-center rounded-full border ${
                      isPasswordStep
                        ? 'border-[#8F6C35] bg-transparent'
                        : 'border-[#CFA65A] bg-[#CFA65A]'
                    }`}
                  >
                    <Text
                      className={`text-[12px] font-bold ${
                        isPasswordStep ? 'text-[#CFA65A]' : 'text-[#17140E]'
                      }`}
                    >
                      1
                    </Text>
                  </View>
                  <Text className="ml-2 text-[10px] font-extrabold uppercase tracking-[1.5px] text-[#BBAE95]">
                    Email
                  </Text>
                </View>
                <View className="mx-3 h-[2px] w-8 bg-[#78613A]" />
                <View className="flex-row items-center">
                  <View
                    className={`h-7 w-7 items-center justify-center rounded-full border ${
                      isPasswordStep
                        ? 'border-[#CFA65A] bg-[#CFA65A]'
                        : 'border-[#78613A] bg-transparent'
                    }`}
                  >
                    <Text
                      className={`text-[12px] font-bold ${
                        isPasswordStep ? 'text-[#17140E]' : 'text-[#BBAE95]'
                      }`}
                    >
                      2
                    </Text>
                  </View>
                  <Text className="ml-2 text-[10px] font-extrabold uppercase tracking-[1.5px] text-[#BBAE95]">
                    Password
                  </Text>
                </View>
              </View>

              {!isPasswordStep ? (
                <View>
                  <Text className="mb-2 ml-1 text-[11px] font-extrabold uppercase tracking-[1.6px] text-[#CFA65A]">
                    Email
                  </Text>
                  <View className="h-[54px] flex-row items-center rounded-2xl border border-[#78613A] bg-[#171817] px-4">
                    <View className="mr-3 h-8 w-8 items-center justify-center rounded-full border border-[#8F6C35] bg-[#29251C]">
                      <Text className="text-[15px] font-black text-[#F6D991]">@</Text>
                    </View>
                    <TextInput
                      className="h-full flex-1 text-[15px] font-medium text-[#F5EBD8]"
                      value={email}
                      onChangeText={(value) => {
                        setEmail(value);
                        setErrorMessage(null);
                      }}
                      placeholder="you@example.com"
                      placeholderTextColor="#8C806A"
                      keyboardType="email-address"
                      autoCapitalize="none"
                      autoCorrect={false}
                      textContentType="emailAddress"
                      accessibilityLabel="Email"
                      returnKeyType="next"
                      onSubmitEditing={handleContinue}
                      editable={!isLoading}
                    />
                  </View>
                </View>
              ) : (
                <>
                  <View className="mb-4 flex-row items-center justify-between">
                    <Text
                      className="mr-3 flex-1 text-[14px] font-medium text-[#F5EBD8]"
                      numberOfLines={1}
                    >
                      {email.trim()}
                    </Text>
                    <Pressable
                      onPress={() => {
                        setIsPasswordStep(false);
                        setPassword('');
                        setErrorMessage(null);
                      }}
                      accessibilityRole="button"
                      accessibilityLabel="Change email address"
                      className="rounded-xl border border-[#8F6C35] px-3 py-2"
                    >
                      <Text className="text-[12px] font-bold text-[#F6D991]">
                        Change
                      </Text>
                    </Pressable>
                  </View>

                  <View>
                    <Text className="mb-2 ml-1 text-[11px] font-extrabold uppercase tracking-[1.6px] text-[#CFA65A]">
                      Password
                    </Text>
                    <View className="h-[54px] flex-row items-center rounded-2xl border border-[#78613A] bg-[#171817] px-4">
                      <View className="mr-3 h-8 w-8 items-center justify-center rounded-full border border-[#8F6C35] bg-[#29251C]">
                        <Text className="text-[13px] font-black text-[#F6D991]">
                          ••
                        </Text>
                      </View>
                      <TextInput
                        className="h-full flex-1 text-[15px] font-medium text-[#F5EBD8]"
                        value={password}
                        onChangeText={(value) => {
                          setPassword(value);
                          setErrorMessage(null);
                        }}
                        placeholder="Enter your password"
                        placeholderTextColor="#8C806A"
                        autoCapitalize="none"
                        autoCorrect={false}
                        secureTextEntry={!passwordVisible}
                        textContentType="password"
                        accessibilityLabel="Password"
                        returnKeyType="done"
                        onSubmitEditing={() => void handleLogin()}
                        editable={!isLoading}
                      />
                      <Pressable
                        onPress={() =>
                          setPasswordVisible((visible) => !visible)
                        }
                        hitSlop={10}
                        accessibilityRole="button"
                        accessibilityLabel={
                          passwordVisible ? 'Hide password' : 'Show password'
                        }
                        className="ml-2 rounded-lg px-2 py-2"
                      >
                        {passwordVisible ? (
                          <EyeOff size={19} color="#F6D991" strokeWidth={2.2} />
                        ) : (
                          <Eye size={19} color="#F6D991" strokeWidth={2.2} />
                        )}
                      </Pressable>
                    </View>
                  </View>

                  <View className="mt-3 items-end">
                    <Link href="/auth/forgot-password" asChild>
                      <Pressable className="py-1">
                        <Text className="text-[13px] font-bold text-[#F6D991]">
                          Forgot password?
                        </Text>
                      </Pressable>
                    </Link>
                  </View>
                </>
              )}

              {errorMessage && (
                <View className="mt-3 rounded-2xl border border-[#8A5E43] bg-[#2D2218] px-4 py-3">
                  <Text className="text-[13px] leading-5 text-[#F3D2C0]">
                    {errorMessage}
                  </Text>
                </View>
              )}

              <Pressable
                ref={submitRef}
                onPress={() => {
                  if (isPasswordStep) {
                    void handleLogin();
                  } else {
                    handleContinue();
                  }
                }}
                disabled={isLoading}
                accessibilityRole="button"
                accessibilityState={{ disabled: isLoading }}
                className={`mt-4 h-[56px] flex-row items-center justify-center rounded-2xl border-2 border-[#8F6426] bg-[#CFA65A] shadow-lg shadow-black ${
                  isLoading ? 'opacity-70' : 'active:bg-[#B98A3F]'
                }`}
              >
                {isLoading ? (
                  <ActivityIndicator size="small" color="#17140E" />
                ) : (
                  <Text className="text-[16px] font-black tracking-[0.4px] text-[#17140E]">
                    {isPasswordStep ? 'Sign in to play' : 'Next'}
                  </Text>
                )}
              </Pressable>
            </View>

            <View className="mt-6 flex-row items-center justify-center">
              <Text className="text-[13px] font-medium text-[#BBAE95]">
                New player?
              </Text>
              <Link href="/auth/signup" asChild>
                <Pressable className="ml-1.5 rounded-lg px-1 py-1">
                  <Text className="text-[13px] font-black text-[#F6D991]">
                    Create account
                  </Text>
                </Pressable>
              </Link>
            </View>
          </View>
          </View>
          </KeyboardScrollView>
      </View>
    </SafeAreaView>
  );
}

