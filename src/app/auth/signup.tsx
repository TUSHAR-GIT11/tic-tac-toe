import { useEffect, useRef, useState, type ComponentRef } from 'react';
import {
  ActivityIndicator,
  Animated,
  Text,
  TextInput,
  View,
} from 'react-native';
import { HapticPressable as Pressable } from '@/components/ui/haptic-pressable';
import { SafeAreaView } from 'react-native-safe-area-context';
import { KeyboardScrollView } from '@/components/ui/keyboard-scroll-view';
import { Link, useRouter } from 'expo-router';
import { Eye, EyeOff } from 'lucide-react-native';
import { signUp } from '@/services/api/auth-client';
import { HomeThemeBackground } from '@/components/ui/home-theme-background';
import { ArcadeTheme } from '@/constants/theme';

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
      ? 'text-[#F6D991]'
      : label === 'Email'
        ? 'text-[#F6D991]'
        : 'text-[#FFEBC2]';

  return (
    <View className="mb-3.5">
      <View className="mb-2 flex-row items-center">
        <Text className="ml-1 text-[11px] font-extrabold uppercase tracking-[1.6px] text-[#CFA65A]">
          {label}
        </Text>
      </View>
      <View className="h-[54px] flex-row items-center rounded-2xl border border-[#78613A] bg-[#171817] px-3.5">
        <View className="mr-3 h-8 w-8 items-center justify-center rounded-full border border-[#8F6C35] bg-[#29251C]">
          <Text className={`text-[13px] font-black ${fieldIconColor}`}>
            {fieldIcon}
          </Text>
        </View>
        <TextInput
          className="h-full flex-1 text-[15px] font-medium text-[#F5EBD8]"
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor="#8C806A"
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
            {visible ? (
              <EyeOff size={19} color="#F6D991" strokeWidth={2.2} />
            ) : (
              <Eye size={19} color="#F6D991" strokeWidth={2.2} />
            )}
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
        mark === 'X' ? 'text-[#F6D991]' : 'text-[#FFEBC2]'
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
      await signUp(trimmedUsername, trimmedEmail, password);
      router.replace('/auth/welcome');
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
          contentContainerStyle={{ flexGrow: 1, paddingBottom: 24 }}
        >
          <View className="relative w-full flex-1 px-5 pb-7 pt-5">
            <View className="w-full max-w-md self-center">
              <View className="mb-5 items-center">
                <View className="mb-4 flex-row items-center">
                  <View className="mr-[-8px] h-[52px] w-[52px] items-center justify-center rounded-2xl border-2 border-[#78613A] bg-[#211F1B] shadow-lg shadow-black">
                    <AnimatedSignupMark mark="X" delay={0} />
                  </View>
                  <View className="h-[52px] w-[52px] items-center justify-center rounded-full border-2 border-[#8F6C35] bg-[#29251C] shadow-lg shadow-black">
                    <AnimatedSignupMark mark="O" delay={300} />
                  </View>
                </View>

                <Text className="text-center text-[33px] font-black leading-[39px] tracking-[-1.4px] text-[#F5EBD8]">
                  Join the game.
                </Text>
                <Text className="mt-1 text-center text-[13px] font-medium leading-5 text-[#BBAE95]">
                  Create your player and make your first move.
                </Text>
              </View>

              <View className="rounded-[28px] border-2 border-[#78613A] bg-[#211F1B]/95 px-5 pb-5 pt-5 shadow-2xl shadow-black">
                <View className="mb-4 flex-row items-center">
                  <Text className="text-[11px] font-extrabold uppercase tracking-[1.8px] text-[#CFA65A]">
                    Create your player
                  </Text>
                  <View className="ml-auto flex-row items-center">
                    <View className="h-1 w-5 rounded-full bg-[#CFA65A]" />
                    <View className="ml-1 h-1 w-5 rounded-full bg-[#F6D991]" />
                    <Text className="ml-2 text-[10px] font-bold text-[#BBAE95]">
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
                  <View className="mr-2 h-1.5 w-1.5 rounded-full bg-[#F6D991]" />
                  <Text className="text-[11px] font-medium text-[#BBAE95]">
                    Use at least 6 characters
                  </Text>
                </View>

                {errorMessage && (
                  <View className="mb-4 rounded-2xl border border-[#8A5E43] bg-[#2D2218] px-4 py-3">
                    <Text className="text-[13px] leading-5 text-[#F3D2C0]">
                      {errorMessage}
                    </Text>
                  </View>
                )}
                {successMessage && (
                  <View className="mb-4 rounded-2xl border border-[#8F6C35] bg-[#29251C] px-4 py-3">
                    <Text className="text-[13px] leading-5 text-[#F6D991]">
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
                  className={`h-[56px] flex-row items-center justify-center rounded-2xl border-2 border-[#8F6426] bg-[#CFA65A] shadow-lg shadow-black ${
                    isLoading ? 'opacity-70' : 'active:bg-[#B98A3F]'
                  }`}
                >
                  {isLoading ? (
                    <ActivityIndicator
                      size="small"
                      color="#17140E"
                      className="mr-2"
                    />
                  ) : null}
                  <Text className="text-[15px] font-black tracking-[0.3px] text-[#17140E]">
                    {isLoading ? 'Creating account...' : 'Create my player'}
                  </Text>
                </Pressable>
              </View>

              <View className="mt-5 flex-row items-center justify-center">
                <Text className="text-[13px] font-medium text-[#BBAE95]">
                  Already a player?
                </Text>
                <Link href="/auth/login" asChild>
                  <Pressable className="ml-1.5 rounded-lg px-1 py-1">
                    <Text className="text-[13px] font-black text-[#F6D991]">
                      Sign in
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


