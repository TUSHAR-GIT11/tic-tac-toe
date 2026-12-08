import { useRef, useState, type ComponentRef } from 'react';
import {
  ActivityIndicator,
  ImageBackground,
  Pressable,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { KeyboardScrollView } from '@/components/ui/keyboard-scroll-view';
import { Link } from 'expo-router';
import { requestPasswordReset } from '@/services/api/auth-client';

export default function ForgotPasswordScreen() {
  const submitRef = useRef<ComponentRef<typeof View>>(null);
  const [email, setEmail] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const handleRequestReset = async () => {
    setErrorMessage(null);
    setSuccessMessage(null);
    const normalizedEmail = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      setErrorMessage('Please enter a valid email address.');
      return;
    }

    setIsLoading(true);
    try {
      const response = await requestPasswordReset(normalizedEmail);
      setSuccessMessage(response.message);
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : 'Unable to send a reset link. Please try again.'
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
            className="flex-1 justify-center px-5 py-8"
            style={{ backgroundColor: 'rgba(37, 18, 8, 0.3)' }}
          >
            <View className="w-full max-w-md self-center">
              <View className="mb-6 items-center">
                <Text className="text-center text-[32px] font-black text-[#FFF1CE]">
                  Forgot your password?
                </Text>
                <Text className="mt-2 text-center text-[14px] leading-5 text-[#DEC49A]">
                  Enter your account email and we’ll send you a reset link.
                </Text>
              </View>

              <View className="rounded-[28px] border-[3px] border-[#4A2A18] bg-[#F3DEB2] px-5 pb-5 pt-5 shadow-2xl shadow-[#2A160D]">
                <Text className="mb-2 ml-1 text-[11px] font-extrabold uppercase tracking-[1.6px] text-[#704827]">
                  Email
                </Text>
                <View className="h-[54px] flex-row items-center rounded-2xl border-2 border-[#C79A61] bg-[#FFF7DF] px-4">
                  <TextInput
                    className="h-full flex-1 text-[15px] font-medium text-[#412718]"
                    value={email}
                    onChangeText={(value) => {
                      setEmail(value);
                      setErrorMessage(null);
                      setSuccessMessage(null);
                    }}
                    placeholder="you@example.com"
                    placeholderTextColor="#A78A67"
                    keyboardType="email-address"
                    autoCapitalize="none"
                    autoCorrect={false}
                    textContentType="emailAddress"
                    accessibilityLabel="Email"
                    editable={!isLoading}
                    returnKeyType="send"
                    onSubmitEditing={() => void handleRequestReset()}
                  />
                </View>

                {errorMessage && (
                  <View className="mt-4 rounded-2xl border-2 border-[#B77A65] bg-[#F3D2C0] px-4 py-3">
                    <Text className="text-[13px] leading-5 text-[#8A2F24]">
                      {errorMessage}
                    </Text>
                  </View>
                )}
                {successMessage && (
                  <View className="mt-4 rounded-2xl border-2 border-[#77915B] bg-[#E6EBCF] px-4 py-3">
                    <Text className="text-[13px] leading-5 text-[#486235]">
                      {successMessage}
                    </Text>
                  </View>
                )}

                <Pressable
                  ref={submitRef}
                  onPress={() => void handleRequestReset()}
                  disabled={isLoading}
                  accessibilityRole="button"
                  accessibilityState={{ disabled: isLoading }}
                  className={`mt-5 h-[56px] flex-row items-center justify-center rounded-2xl border-2 border-[#4A2A18] bg-[#8B5030] shadow-lg shadow-[#4A2A18] ${
                    isLoading ? 'opacity-70' : 'active:bg-[#71401F]'
                  }`}
                >
                  {isLoading ? (
                    <ActivityIndicator size="small" color="#FFFFFF" />
                  ) : (
                    <Text className="text-[15px] font-black text-white">
                      Send reset link
                    </Text>
                  )}
                </Pressable>
              </View>

              <View className="mt-5 flex-row justify-center">
                <Link href="/auth/login" asChild>
                  <Pressable className="rounded-lg px-2 py-1">
                    <Text className="text-[13px] font-black text-[#FFF1CE]">
                      Back to sign in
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
