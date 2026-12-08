import { useEffect, useRef, useState, type ComponentRef } from 'react';
import {
  ActivityIndicator,
  Animated,
  ImageBackground,
  Pressable,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { KeyboardScrollView } from '@/components/ui/keyboard-scroll-view';
import { Link, useRouter } from 'expo-router';
import { signUp } from '@/services/api/auth-client';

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
  const fieldIcon = label === 'Username' ? 'X' : label === 'Email' ? '@' : '••';
  const fieldIconColor =
    label === 'Username'
      ? 'text-[#A23B27]'
      : label === 'Email'
        ? 'text-[#704827]'
        : 'text-[#5A7A43]';

  return (
    <View className="mb-3.5">
      <View className="mb-2 flex-row items-center">
        <Text className="ml-1 text-[11px] font-extrabold uppercase tracking-[1.6px] text-[#704827]">
          {label}
        </Text>
      </View>
      <View className="h-[54px] flex-row items-center rounded-2xl border-2 border-[#C79A61] bg-[#FFF7DF] px-3.5">
        <View className="mr-3 h-8 w-8 items-center justify-center rounded-full border border-[#A7673B] bg-[#E5C58D]">
          <Text className={`text-[13px] font-black ${fieldIconColor}`}>
            {fieldIcon}
          </Text>
        </View>
        <TextInput
          className="h-full flex-1 text-[15px] font-medium text-[#412718]"
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor="#A78A67"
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
            className="ml-2 rounded-lg px-2 py-2"
          >
            <Text className="text-[11px] font-bold uppercase tracking-[0.8px] text-[#8B5030]">
              {visible ? 'Hide' : 'Show'}
            </Text>
          </Pressable>
        )}
      </View>
    </View>
  );
}

function AnimatedSignupMark({
  mark,
  delay,
}: {
  mark: 'X' | 'O';
  delay: number;
}) {
  const [movement] = useState(() => new Animated.Value(0));

  useEffect(() => {
    const animation = Animated.loop(
      Animated.sequence([
        Animated.delay(delay),
        Animated.timing(movement, {
          toValue: 1,
          duration: 700,
          useNativeDriver: true,
        }),
        Animated.timing(movement, {
          toValue: 0,
          duration: 700,
          useNativeDriver: true,
        }),
        Animated.delay(500),
      ])
    );

    animation.start();
    return () => animation.stop();
  }, [delay, movement]);

  return (
    <Animated.Text
      className={`text-[25px] font-black ${
        mark === 'X' ? 'text-[#A23B27]' : 'text-[#5A7A43]'
      }`}
      style={{
        transform: [
          {
            translateY: movement.interpolate({
              inputRange: [0, 1],
              outputRange: [0, -4],
            }),
          },
          {
            rotate: movement.interpolate({
              inputRange: [0, 1],
              outputRange: ['0deg', mark === 'X' ? '-5deg' : '5deg'],
            }),
          },
        ],
      }}
    >
      {mark}
    </Animated.Text>
  );
}

export default function SignupScreen() {
  const submitRef = useRef<ComponentRef<typeof View>>(null);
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
      const user = await signUp(trimmedUsername, trimmedEmail, password);
      if (user) {
        setSuccessMessage('Your account is ready. Taking you to the game...');
        router.replace('/home');
      } else {
        setSuccessMessage(
          'Check your email to confirm your account, then sign in to play.'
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
    <SafeAreaView className="flex-1 bg-[#4A2C1C]" edges={['top', 'bottom']}>
      <KeyboardScrollView
        revealRef={submitRef}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ flexGrow: 1 }}
      >
        <ImageBackground
          source={require('../../../assets/images/login-wood-background.jpg')}
          resizeMode="cover"
          style={{ flex: 1 }}
        >
          <View
            className="relative flex-1 overflow-hidden px-5 pb-7 pt-5"
            style={{ backgroundColor: 'rgba(37, 18, 8, 0.3)' }}
          >
            <View className="w-full max-w-md self-center">
              <View className="mb-5 items-center">
                <View className="mb-4 flex-row items-center">
                  <View className="mr-[-8px] h-[52px] w-[52px] items-center justify-center rounded-2xl border-[3px] border-[#4A2A18] bg-[#F2D7A3] shadow-lg shadow-[#2A160D]">
                    <AnimatedSignupMark mark="X" delay={0} />
                  </View>
                  <View className="h-[52px] w-[52px] items-center justify-center rounded-full border-[3px] border-[#5A341D] bg-[#FFF1CE] shadow-lg shadow-[#2A160D]">
                    <AnimatedSignupMark mark="O" delay={300} />
                  </View>
                </View>

                <Text className="text-center text-[33px] font-black leading-[39px] tracking-[-1.4px] text-[#FFF1CE]">
                  Join the game.
                </Text>
                <Text className="mt-1 text-center text-[13px] font-medium leading-5 text-[#DEC49A]">
                  Create your player and make your first move.
                </Text>
              </View>

              <View className="rounded-[28px] border-[3px] border-[#4A2A18] bg-[#F3DEB2] px-5 pb-5 pt-5 shadow-2xl shadow-[#2A160D]">
                <View className="mb-4 flex-row items-center">
                  <Text className="text-[11px] font-extrabold uppercase tracking-[1.8px] text-[#704827]">
                    Create your player
                  </Text>
                  <View className="ml-auto flex-row items-center">
                    <View className="h-1 w-5 rounded-full bg-[#8B5030]" />
                    <View className="ml-1 h-1 w-5 rounded-full bg-[#5A7A43]" />
                    <Text className="ml-2 text-[10px] font-bold text-[#8B6A49]">
                      PLAYER
                    </Text>
                  </View>
                </View>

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

                <View className="mb-4 mt-[-2px] flex-row items-center">
                  <View className="mr-2 h-1.5 w-1.5 rounded-full bg-[#5A7A43]" />
                  <Text className="text-[11px] font-medium text-[#8B6A49]">
                    Use at least 6 characters
                  </Text>
                </View>

                {errorMessage && (
                  <View className="mb-4 rounded-2xl border-2 border-[#B77A65] bg-[#F3D2C0] px-4 py-3">
                    <Text className="text-[13px] leading-5 text-[#8A2F24]">
                      {errorMessage}
                    </Text>
                  </View>
                )}
                {successMessage && (
                  <View className="mb-4 rounded-2xl border-2 border-[#77915B] bg-[#E6EBCF] px-4 py-3">
                    <Text className="text-[13px] leading-5 text-[#486235]">
                      {successMessage}
                    </Text>
                  </View>
                )}

                <Pressable
                  ref={submitRef}
                  onPress={() => void handleSignUp()}
                  disabled={isLoading}
                  accessibilityRole="button"
                  accessibilityState={{ disabled: isLoading }}
                  className={`h-[56px] flex-row items-center justify-center rounded-2xl border-2 border-[#4A2A18] bg-[#8B5030] shadow-lg shadow-[#4A2A18] ${
                    isLoading ? 'opacity-70' : 'active:bg-[#71401F]'
                  }`}
                >
                  {isLoading ? (
                    <ActivityIndicator
                      size="small"
                      color="#FFFFFF"
                      className="mr-2"
                    />
                  ) : null}
                  <Text className="text-[15px] font-black tracking-[0.3px] text-white">
                    {isLoading ? 'Creating account...' : 'Create my player'}
                  </Text>
                </Pressable>
              </View>

              <View className="mt-5 flex-row items-center justify-center">
                <Text className="text-[13px] font-medium text-[#DEC49A]">
                  Already a player?
                </Text>
                <Link href="/auth/login" asChild>
                  <Pressable className="ml-1.5 rounded-lg px-1 py-1">
                    <Text className="text-[13px] font-black text-[#FFF1CE]">
                      Sign in
                    </Text>
                  </Pressable>
                </Link>
              </View>
            </View>
            </View>
        </ImageBackground>
      </KeyboardScrollView>
    </SafeAreaView>
  );
}


