import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Dimensions,
  ImageBackground,
  KeyboardAvoidingView,
  Keyboard,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Link, useRouter } from 'expo-router';
import { signIn } from '@/services/api/auth-client';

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
        mark === 'X' ? 'text-[#A23B27]' : 'text-[#5A7A43]'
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

function WoodenBoard() {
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
    <View className="h-[218px] w-[218px] items-center justify-center rounded-[34px] border-[5px] border-[#4A2A18] bg-[#9B5C32] shadow-2xl shadow-[#2A160D]">
      <Animated.View
        pointerEvents="none"
        className="absolute inset-[2px] rounded-[29px] border-2 border-[#FFE2A3]"
        style={{
          opacity: pulse.interpolate({
            inputRange: [0, 1],
            outputRange: [0.35, 1],
          }),
        }}
      />
      <View className="absolute left-3 right-3 top-4 h-1 rounded-full bg-[#C98A55]/70" />
      <View className="absolute bottom-4 left-8 h-1 w-28 rotate-[-2deg] rounded-full bg-[#60381F]/40" />
      <View className="h-[168px] w-[168px] flex-row flex-wrap rounded-[22px] border-[3px] border-[#5A341D] bg-[#F2D7A3] p-2 shadow-lg shadow-[#4A2A18]">
        {marks.map((mark, index) => (
          <View
            key={index}
            className="h-[48px] w-[48px] items-center justify-center border-[#BE7B3F]"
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
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isPasswordStep, setIsPasswordStep] = useState(false);
  const [passwordVisible, setPasswordVisible] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const isSubmitting = useRef(false);

  useEffect(() => {
    if (!__DEV__) {
      return;
    }

    const showSubscription = Keyboard.addListener(
      'keyboardDidShow',
      ({ endCoordinates }) => {
        console.log('[Login scroll] keyboard shown', {
          keyboardHeight: endCoordinates.height,
          windowHeight: Dimensions.get('window').height,
          screenHeight: Dimensions.get('screen').height,
        });
      }
    );
    const hideSubscription = Keyboard.addListener('keyboardDidHide', () => {
      console.log('[Login scroll] keyboard hidden', {
        windowHeight: Dimensions.get('window').height,
        screenHeight: Dimensions.get('screen').height,
      });
    });

    return () => {
      showSubscription.remove();
      hideSubscription.remove();
    };
  }, []);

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
    <SafeAreaView className="flex-1 bg-[#4A2C1C]" edges={['top', 'bottom']}>
      <ImageBackground
        source={require('../../../assets/images/login-wood-background.jpg')}
        resizeMode="cover"
        style={{ flex: 1 }}
      >
        <View
          className="flex-1"
          style={{ backgroundColor: 'rgba(37, 18, 8, 0.28)' }}
        >
          <KeyboardAvoidingView
            className="flex-1"
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            onLayout={({ nativeEvent }) => {
              if (__DEV__) {
                console.log('[Login scroll] keyboard avoiding viewport', {
                  height: nativeEvent.layout.height,
                });
              }
            }}
          >
            <ScrollView
              className="flex-1"
              keyboardDismissMode="none"
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
              contentContainerStyle={{ paddingBottom: 24 }}
              onLayout={({ nativeEvent }) => {
                if (__DEV__) {
                  console.log('[Login scroll] scroll viewport', {
                    height: nativeEvent.layout.height,
                  });
                }
              }}
              onContentSizeChange={(_, height) => {
                if (__DEV__) {
                  console.log('[Login scroll] content height', height);
                }
              }}
              onScrollBeginDrag={() => {
                if (__DEV__) {
                  console.log('[Login scroll] drag received');
                }
              }}
              onScrollEndDrag={({ nativeEvent }) => {
                if (__DEV__) {
                  console.log(
                    '[Login scroll] drag ended at',
                    nativeEvent.contentOffset.y
                  );
                }
              }}
            >
          <View className="relative w-full px-5 pb-7 pt-5">

          <View className="w-full max-w-md self-center">
            <View className="mb-6 items-center">
              <View className="mb-5">
                <WoodenBoard />
              </View>

              <Text className="text-center text-[35px] font-black leading-[42px] tracking-[-1.6px] text-[#FFF1CE]">
                Welcome back.
              </Text>
              <Text className="mt-1 text-center text-[14px] font-medium leading-5 text-[#DEC49A]">
                Sign in and make your next move.
              </Text>
            </View>

            <View className="rounded-[28px] border-[3px] border-[#4A2A18] bg-[#F3DEB2] px-5 pb-5 pt-5 shadow-2xl shadow-[#2A160D]">
              <View className="mb-5 flex-row items-center justify-center">
                <View className="flex-row items-center">
                  <View
                    className={`h-7 w-7 items-center justify-center rounded-full border ${
                      isPasswordStep
                        ? 'border-[#8B5030] bg-transparent'
                        : 'border-[#8B5030] bg-[#8B5030]'
                    }`}
                  >
                    <Text
                      className={`text-[12px] font-bold ${
                        isPasswordStep ? 'text-[#8B5030]' : 'text-white'
                      }`}
                    >
                      1
                    </Text>
                  </View>
                  <Text className="ml-2 text-[10px] font-extrabold uppercase tracking-[1.5px] text-[#704827]">
                    Email
                  </Text>
                </View>
                <View className="mx-3 h-[2px] w-8 bg-[#C79A61]" />
                <View className="flex-row items-center">
                  <View
                    className={`h-7 w-7 items-center justify-center rounded-full border ${
                      isPasswordStep
                        ? 'border-[#8B5030] bg-[#8B5030]'
                        : 'border-[#C79A61] bg-transparent'
                    }`}
                  >
                    <Text
                      className={`text-[12px] font-bold ${
                        isPasswordStep ? 'text-white' : 'text-[#8B5030]'
                      }`}
                    >
                      2
                    </Text>
                  </View>
                  <Text className="ml-2 text-[10px] font-extrabold uppercase tracking-[1.5px] text-[#704827]">
                    Password
                  </Text>
                </View>
              </View>

              {!isPasswordStep ? (
                <View>
                  <Text className="mb-2 ml-1 text-[11px] font-extrabold uppercase tracking-[1.6px] text-[#704827]">
                    Email
                  </Text>
                  <View className="h-[54px] flex-row items-center rounded-2xl border-2 border-[#C79A61] bg-[#FFF7DF] px-4">
                    <View className="mr-3 h-8 w-8 items-center justify-center rounded-full border border-[#A7673B] bg-[#E5C58D]">
                      <Text className="text-[15px] font-black text-[#704827]">@</Text>
                    </View>
                    <TextInput
                      className="h-full flex-1 text-[15px] font-medium text-[#412718]"
                      value={email}
                      onChangeText={(value) => {
                        setEmail(value);
                        setErrorMessage(null);
                      }}
                      placeholder="you@example.com"
                      placeholderTextColor="#A78A67"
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
                      className="mr-3 flex-1 text-[14px] font-medium text-[#704827]"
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
                      className="rounded-xl border-2 border-[#A7673B] px-3 py-2"
                    >
                      <Text className="text-[12px] font-bold text-[#8B5030]">
                        Change
                      </Text>
                    </Pressable>
                  </View>

                  <View>
                    <Text className="mb-2 ml-1 text-[11px] font-extrabold uppercase tracking-[1.6px] text-[#704827]">
                      Password
                    </Text>
                    <View className="h-[54px] flex-row items-center rounded-2xl border-2 border-[#C79A61] bg-[#FFF7DF] px-4">
                      <View className="mr-3 h-8 w-8 items-center justify-center rounded-full border border-[#A7673B] bg-[#E5C58D]">
                        <Text className="text-[13px] font-black text-[#704827]">
                          ••
                        </Text>
                      </View>
                      <TextInput
                        className="h-full flex-1 text-[15px] font-medium text-[#412718]"
                        value={password}
                        onChangeText={(value) => {
                          setPassword(value);
                          setErrorMessage(null);
                        }}
                        placeholder="Enter your password"
                        placeholderTextColor="#A78A67"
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
                        <Text className="text-[11px] font-bold uppercase tracking-[0.8px] text-[#8B5030]">
                          {passwordVisible ? 'Hide' : 'Show'}
                        </Text>
                      </Pressable>
                    </View>
                  </View>

                  <View className="mt-3 items-end">
                    <Link href="/auth/forgot-password" asChild>
                      <Pressable className="py-1">
                        <Text className="text-[13px] font-bold text-[#8B5030]">
                          Forgot password?
                        </Text>
                      </Pressable>
                    </Link>
                  </View>
                </>
              )}

              {errorMessage && (
                <View className="mt-3 rounded-2xl border-2 border-[#B77A65] bg-[#F3D2C0] px-4 py-3">
                  <Text className="text-[13px] leading-5 text-[#8A2F24]">
                    {errorMessage}
                  </Text>
                </View>
              )}

              <Pressable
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
                className={`mt-4 h-[56px] flex-row items-center justify-center rounded-2xl border-2 border-[#4A2A18] bg-[#8B5030] shadow-lg shadow-[#4A2A18] ${
                  isLoading ? 'opacity-70' : 'active:bg-[#71401F]'
                }`}
              >
                {isLoading ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <Text className="text-[16px] font-black tracking-[0.4px] text-white">
                    {isPasswordStep ? 'Sign in to play' : 'Next'}
                  </Text>
                )}
              </Pressable>
            </View>

            <View className="mt-6 flex-row items-center justify-center">
              <Text className="text-[13px] font-medium text-[#DEC49A]">
                New player?
              </Text>
              <Link href="/auth/signup" asChild>
                <Pressable className="ml-1.5 rounded-lg px-1 py-1">
                  <Text className="text-[13px] font-black text-[#FFF1CE]">
                    Create account
                  </Text>
                </Pressable>
              </Link>
            </View>
          </View>
          </View>
          </ScrollView>
          </KeyboardAvoidingView>
        </View>
      </ImageBackground>
    </SafeAreaView>
  );
}

