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
import { resetPassword } from '@/services/api/auth-client';
import { useAuth } from '@/contexts/auth-context';

export default function ResetPasswordScreen() {
  const submitRef = useRef<ComponentRef<typeof View>>(null);
  const { authError } = useAuth();
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordVisible, setPasswordVisible] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const handleResetPassword = async () => {
    setErrorMessage(null);
    setSuccessMessage(null);

    if (password.length < 6 || password.length > 72) {
      setErrorMessage('Your password must be between 6 and 72 characters long.');
      return;
    }

    if (password !== confirmPassword) {
      setErrorMessage('Your passwords do not match.');
      return;
    }

    setIsLoading(true);

    try {
      const response = await resetPassword(password);

      setPassword('');
      setConfirmPassword('');
      setSuccessMessage(response.message);
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : 'Unable to update your password. Please try again.'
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
                  Set a new password.
                </Text>
                <Text className="mt-2 text-center text-[14px] leading-5 text-[#DEC49A]">
                  Choose a new password for your account.
                </Text>
              </View>

              <View className="rounded-[28px] border-[3px] border-[#4A2A18] bg-[#F3DEB2] px-5 pb-5 pt-5 shadow-2xl shadow-[#2A160D]">
                <Text className="mb-2 ml-1 text-[11px] font-extrabold uppercase tracking-[1.6px] text-[#704827]">
                  New password
                </Text>
                <View className="mb-4 h-[54px] flex-row items-center rounded-2xl border-2 border-[#C79A61] bg-[#FFF7DF] px-4">
                  <TextInput
                    className="h-full flex-1 text-[15px] font-medium text-[#412718]"
                    value={password}
                    onChangeText={(value) => {
                      setPassword(value);
                      setErrorMessage(null);
                    }}
                    placeholder="At least 6 characters"
                    placeholderTextColor="#A78A67"
                    autoCapitalize="none"
                    autoCorrect={false}
                    secureTextEntry={!passwordVisible}
                    textContentType="newPassword"
                    accessibilityLabel="New password"
                    editable={!isLoading}
                  />
                </View>

                <Text className="mb-2 ml-1 text-[11px] font-extrabold uppercase tracking-[1.6px] text-[#704827]">
                  Confirm password
                </Text>
                <View className="h-[54px] flex-row items-center rounded-2xl border-2 border-[#C79A61] bg-[#FFF7DF] px-4">
                  <TextInput
                    className="h-full flex-1 text-[15px] font-medium text-[#412718]"
                    value={confirmPassword}
                    onChangeText={(value) => {
                      setConfirmPassword(value);
                      setErrorMessage(null);
                    }}
                    placeholder="Enter your password again"
                    placeholderTextColor="#A78A67"
                    autoCapitalize="none"
                    autoCorrect={false}
                    secureTextEntry={!passwordVisible}
                    textContentType="newPassword"
                    accessibilityLabel="Confirm password"
                    editable={!isLoading}
                    returnKeyType="done"
                    onSubmitEditing={() => void handleResetPassword()}
                  />
                  <Pressable
                    onPress={() => setPasswordVisible((visible) => !visible)}
                    hitSlop={10}
                    accessibilityRole="button"
                    accessibilityLabel={
                      passwordVisible ? 'Hide passwords' : 'Show passwords'
                    }
                    className="ml-2 rounded-lg px-2 py-2"
                  >
                    <Text className="text-[11px] font-bold uppercase tracking-[0.8px] text-[#8B5030]">
                      {passwordVisible ? 'Hide' : 'Show'}
                    </Text>
                  </Pressable>
                </View>

                {(errorMessage ?? authError) && (
                  <View className="mt-4 rounded-2xl border-2 border-[#B77A65] bg-[#F3D2C0] px-4 py-3">
                    <Text className="text-[13px] leading-5 text-[#8A2F24]">
                      {errorMessage ?? authError}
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
                  onPress={() => void handleResetPassword()}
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
                      Update password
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