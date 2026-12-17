import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import { HapticPressable as Pressable } from '@/components/ui/haptic-pressable';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Check, LockKeyhole, Mail, UserRound } from 'lucide-react-native';
import { BackButton } from '@/components/ui/back-button';
import { HomeThemeBackground } from '@/components/ui/home-theme-background';
import { ArcadeTheme } from '@/constants/theme';
import { useAuth } from '@/contexts/auth-context';
import {
  getCurrentUser,
  updateCurrentUserEmail,
} from '@/services/api/auth-client';

const profileAvatars = [
  {
    id: 'avatar1',
    source: require('../../assets/avatars/avatar1.jpg'),
    label: 'Avatar 1',
  },
  {
    id: 'avatar2',
    source: require('../../assets/avatars/avatar2.webp'),
    label: 'Avatar 2',
  },
] as const;

export default function EditProfileScreen() {
  const router = useRouter();
  const { session } = useAuth();
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [avatarId, setAvatarId] = useState<'avatar1' | 'avatar2'>('avatar1');
  const [isLoading, setIsLoading] = useState(true);
  const [isUpdatingEmail, setIsUpdatingEmail] = useState(false);
  const [loadErrorMessage, setLoadErrorMessage] = useState<string | null>(null);
  const [emailErrorMessage, setEmailErrorMessage] = useState<string | null>(null);
  const [emailSuccessMessage, setEmailSuccessMessage] = useState<string | null>(null);
  const [loadAttempt, setLoadAttempt] = useState(0);
  const currentEmail = session?.user.email ?? email;

  useEffect(() => {
    let isMounted = true;

    const loadProfile = async () => {
      setIsLoading(true);
      setLoadErrorMessage(null);

      try {
        const user = await getCurrentUser();

        if (isMounted) {
          setUsername(user.username);
          setEmail(user.email);
          setNewEmail(user.email);
          setAvatarId(user.avatarId);
        }
      } catch (error) {
        if (isMounted) {
          setLoadErrorMessage(
            error instanceof Error
              ? error.message
              : 'Unable to load your profile. Please try again.'
          );
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    void loadProfile();

    return () => {
      isMounted = false;
    };
  }, [loadAttempt]);

  const handleUpdateEmail = async () => {
    const normalizedEmail = newEmail.trim();
    setEmailErrorMessage(null);
    setEmailSuccessMessage(null);

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      setEmailErrorMessage('Please enter a valid email address.');
      return;
    }
    if (normalizedEmail.toLowerCase() === currentEmail.trim().toLowerCase()) {
      setEmailErrorMessage('Enter an email address different from your current one.');
      return;
    }

    setIsUpdatingEmail(true);
    try {
      await updateCurrentUserEmail(normalizedEmail);
      setEmailSuccessMessage(
        `Check ${normalizedEmail} for a confirmation link. Your current email will stay the same until you confirm the change.`
      );
    } catch (error) {
      setEmailErrorMessage(
        error instanceof Error
          ? error.message
          : 'Unable to update your email. Please try again.'
      );
    } finally {
      setIsUpdatingEmail(false);
    }
  };

  const isBusy = isUpdatingEmail;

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
        <View className="flex-1">
          <ScrollView
            className="flex-1"
            contentContainerStyle={{ flexGrow: 1, paddingBottom: 20 }}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            <View className="w-full max-w-xl self-center px-5 pb-8 pt-5">
              <View className="mb-6 flex-row items-center">
                <BackButton
                  onPress={() => router.back()}
                  accessibilityLabel="Go back"
                  compact
                />
                <View className="ml-3 flex-1">
                  <Text className="mt-0.5 text-[24px] font-black tracking-[-0.5px] text-[#F5EBD8]">
                    Edit Profile
                  </Text>
                </View>
              </View>

              <View className="rounded-[26px] border-2 border-[#8F6C35] bg-[#211F1B]/95 p-4 shadow-xl shadow-black">
                <View className="mb-4 flex-row items-center">
                  <View className="h-9 w-9 items-center justify-center rounded-xl border border-[#8F6C35] bg-[#332A1B]">
                    <UserRound size={17} color="#F6D991" strokeWidth={2.2} />
                  </View>
                  <View className="ml-2.5 flex-1">
                    <Text className="text-[15px] font-extrabold text-[#F5EBD8]">
                      Profile details
                    </Text>
                    <Text className="mt-0.5 text-[10px] font-medium text-[#BBAE95]">
                      Choose how other players see you
                    </Text>
                  </View>
                </View>

                <Text className="mb-2 text-[10px] font-black uppercase tracking-[1.4px] text-[#CFA65A]">
                  Choose your avatar
                </Text>
                <View className="flex-row">
                  {profileAvatars.map((avatar) => {
                    const selected = avatarId === avatar.id;
                    return (
                      <Pressable
                        key={avatar.id}
                        onPress={() => setAvatarId(avatar.id)}
                        disabled={isLoading || isBusy || !!loadErrorMessage}
                        accessibilityRole="radio"
                        accessibilityState={{ selected }}
                        accessibilityLabel={avatar.label}
                        className={`mr-2.5 flex-1 flex-row items-center rounded-[17px] border p-2.5 ${
                          selected
                            ? 'border-[#F6D991] bg-[#392D1B]'
                            : 'border-[#665638] bg-[#191815]'
                        }`}
                        style={{
                          opacity: isLoading || isBusy || loadErrorMessage ? 0.6 : 1,
                        }}
                      >
                        <Image
                          source={avatar.source}
                          className="h-[48px] w-[48px] rounded-full border border-[#F6D991]/60"
                          resizeMode="cover"
                        />
                        <View className="ml-2 min-w-0 flex-1">
                          <Text
                            className="text-[11px] font-extrabold text-[#F5EBD8]"
                            numberOfLines={1}
                          >
                            {avatar.label}
                          </Text>
                          <Text className="mt-0.5 text-[9px] font-semibold text-[#BBAE95]">
                            {selected ? 'Selected' : 'Tap to select'}
                          </Text>
                        </View>
                        {selected ? (
                          <View className="ml-1 h-5 w-5 items-center justify-center rounded-full bg-[#CFA65A]">
                            <Check size={12} color="#211A11" strokeWidth={3} />
                          </View>
                        ) : null}
                      </Pressable>
                    );
                  })}
                </View>

                <View className="mb-2 mt-5 flex-row items-center justify-between">
                  <Text className="text-[10px] font-black uppercase tracking-[1.4px] text-[#CFA65A]">
                    Display name
                  </Text>
                  <Text className="text-[10px] font-semibold text-[#8F806A]">
                    {username.length}/32
                  </Text>
                </View>
                <TextInput
                  value={username}
                  onChangeText={setUsername}
                  placeholder="Enter a display name"
                  placeholderTextColor="#8C806A"
                  autoCapitalize="none"
                  autoCorrect={false}
                  maxLength={32}
                  editable={!isLoading && !isBusy && !loadErrorMessage}
                  accessibilityLabel="Display name"
                  className="rounded-[15px] border border-[#78613A] bg-[#171817] px-4 py-4 text-[16px] font-bold text-[#F5EBD8]"
                />

                <View className="mb-2 mt-5 flex-row items-center justify-between">
                  <Text className="text-[10px] font-black uppercase tracking-[1.4px] text-[#CFA65A]">
                    Current email
                  </Text>
                  <View className="flex-row items-center rounded-full border border-[#665638] bg-[#2A261E] px-2 py-1">
                    <LockKeyhole size={10} color="#BBAE95" />
                    <Text className="ml-1 text-[8px] font-bold uppercase tracking-[0.7px] text-[#BBAE95]">
                      Current
                    </Text>
                  </View>
                </View>
                <View className="flex-row items-center rounded-[15px] border border-[#665638] bg-[#191815] px-4 py-3.5">
                  <Mail size={17} color="#BBAE95" strokeWidth={2} />
                  <Text
                    className="ml-3 flex-1 text-[13px] font-semibold text-[#BBAE95]"
                    numberOfLines={1}
                  >
                    {isLoading
                      ? 'Loading email...'
                      : currentEmail || 'Email not available'}
                  </Text>
                </View>

                <Text className="mb-2 mt-4 text-[10px] font-black uppercase tracking-[1.4px] text-[#CFA65A]">
                  New email
                </Text>
                <TextInput
                  value={newEmail}
                  onChangeText={(value) => {
                    setNewEmail(value);
                    setEmailErrorMessage(null);
                    setEmailSuccessMessage(null);
                  }}
                  placeholder="you@example.com"
                  placeholderTextColor="#8C806A"
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoCorrect={false}
                  textContentType="emailAddress"
                  editable={!isLoading && !isBusy && !loadErrorMessage}
                  accessibilityLabel="New email address"
                  className="rounded-[15px] border border-[#78613A] bg-[#171817] px-4 py-4 text-[15px] font-semibold text-[#F5EBD8]"
                />

                {isLoading && (
                  <View className="mt-4 flex-row items-center rounded-xl border border-[#665638] bg-[#2A261E] px-3 py-2.5">
                    <ActivityIndicator size="small" color="#F6D991" />
                    <Text className="ml-2 text-[11px] font-semibold text-[#BBAE95]">
                      Loading your profile
                    </Text>
                  </View>
                )}

                {loadErrorMessage && (
                  <View className="mt-4 rounded-[14px] border border-[#8A5E43] bg-[#2D2218] px-3.5 py-3">
                    <Text className="text-[13px] leading-5 text-[#F3D2C0]">
                      {loadErrorMessage}
                    </Text>
                    <Pressable
                      onPress={() => setLoadAttempt((attempt) => attempt + 1)}
                      accessibilityRole="button"
                      className="mt-2 self-start rounded-lg bg-[#CFA65A]/15 px-3 py-2"
                    >
                      <Text className="text-[11px] font-extrabold uppercase tracking-[0.7px] text-[#F6D991]">
                        Try again
                      </Text>
                    </Pressable>
                  </View>
                )}

                {emailErrorMessage && (
                  <View className="mt-4 rounded-[14px] border border-[#8A5E43] bg-[#2D2218] px-3 py-3">
                    <Text className="text-[13px] leading-5 text-[#F3D2C0]">
                      {emailErrorMessage}
                    </Text>
                  </View>
                )}

                {emailSuccessMessage &&
                  newEmail.trim().toLowerCase() !==
                    currentEmail.trim().toLowerCase() && (
                  <View className="mt-4 rounded-[14px] border border-[#587A4B] bg-[#202B1C] px-3 py-3">
                    <Text className="text-[13px] leading-5 text-[#D8EBCB]">
                      {emailSuccessMessage}
                    </Text>
                  </View>
                )}

                <Pressable
                  onPress={() => void handleUpdateEmail()}
                  disabled={isLoading || isBusy || !!loadErrorMessage}
                  accessibilityRole="button"
                  className="mt-4 min-h-[48px] flex-row items-center justify-center rounded-[15px] border border-[#8F6C35] bg-[#332A1B] px-5 active:bg-[#40341F]"
                  style={{
                    opacity:
                      isLoading || isBusy || loadErrorMessage ? 0.6 : 1,
                  }}
                >
                  {isUpdatingEmail && (
                    <ActivityIndicator
                      size="small"
                      color="#F6D991"
                      className="mr-2"
                    />
                  )}
                  <Text className="text-[12px] font-black uppercase tracking-[0.7px] text-[#F6D991]">
                    {isUpdatingEmail
                      ? 'Sending confirmation...'
                      : 'Update email'}
                  </Text>
                </Pressable>
              </View>
            </View>
          </ScrollView>
        </View>
      </View>
    </SafeAreaView>
  );
}
