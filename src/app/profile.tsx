import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Link, useRouter } from 'expo-router';
import { supabase } from '@/services/supabase/client';

type ProfileDetails = {
  username: string | null;
  email: string | null;
};

type ProfileDetailRowProps = {
  label: string;
  value: string;
  icon: string;
};

function ProfileDetailRow({ label, value, icon }: ProfileDetailRowProps) {
  return (
    <View className="flex-row items-center py-4">
      <View className="mr-3 h-10 w-10 items-center justify-center rounded-2xl bg-[#F0ECFF]">
        <Text className="text-base font-extrabold text-[#5638C8]">{icon}</Text>
      </View>
      <View className="flex-1">
        <Text className="text-xs font-semibold tracking-wide text-[#77748F]">
          {label}
        </Text>
        <Text className="mt-1 text-[15px] font-bold text-[#211D3D]">
          {value}
        </Text>
      </View>
    </View>
  );
}

export default function ProfileScreen() {
  const router = useRouter();
  const [profile, setProfile] = useState<ProfileDetails | null>(null);
  const [profileUserId, setProfileUserId] = useState<string | null>(null);
  const [usernameDraft, setUsernameDraft] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isEditingUsername, setIsEditingUsername] = useState(false);
  const [isSavingUsername, setIsSavingUsername] = useState(false);
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    let isMounted = true;

    const loadProfile = async () => {
      try {
        const { data, error } = await supabase.auth.getUser();

        if (!isMounted) {
          return;
        }

        if (error) {
          setErrorMessage(error.message);
          return;
        }

        if (!data.user) {
          setErrorMessage('No signed-in user was found. Please log in.');
          return;
        }

        setProfile({ username: null, email: data.user.email ?? null });
        setProfileUserId(data.user.id);

        const { data: profileData, error: profileError } = await supabase
          .from('profiles')
          .select('username')
          .eq('id', data.user.id)
          .single();

        if (!isMounted) {
          return;
        }

        if (profileError) {
          setErrorMessage(profileError.message);
          return;
        }

        const username =
          typeof profileData.username === 'string' &&
          profileData.username.trim()
            ? profileData.username.trim()
            : null;
        setProfile({
          username,
          email: data.user.email ?? null,
        });
        setUsernameDraft(username ?? '');
      } catch (error) {
        if (isMounted) {
          setErrorMessage(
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
  }, []);

  const handleSaveUsername = async () => {
    const username = usernameDraft.trim();

    setErrorMessage(null);

    if (!username) {
      setErrorMessage('Please enter a username.');
      return;
    }

    if (!profileUserId) {
      setErrorMessage('Your profile could not be identified. Please try again.');
      return;
    }

    setIsSavingUsername(true);

    try {
      const { error } = await supabase
        .from('profiles')
        .update({ username })
        .eq('id', profileUserId)
        .select('username')
        .single();

      if (error) {
        setErrorMessage(error.message);
        return;
      }

      setProfile((currentProfile) =>
        currentProfile ? { ...currentProfile, username } : currentProfile
      );
      setUsernameDraft(username);
      setIsEditingUsername(false);
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : 'Unable to update your username. Please try again.'
      );
    } finally {
      setIsSavingUsername(false);
    }
  };

  const cancelUsernameEdit = () => {
    setUsernameDraft(profile?.username ?? '');
    setIsEditingUsername(false);
    setErrorMessage(null);
  };

  const handleLogout = async () => {
    if (isSigningOut) {
      return;
    }

    setErrorMessage(null);
    setIsSigningOut(true);

    try {
      const { error } = await supabase.auth.signOut();

      if (error) {
        setErrorMessage(error.message);
        return;
      }

      router.replace('/auth/login');
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : 'Unable to log out. Please try again.'
      );
    } finally {
      setIsSigningOut(false);
    }
  };

  const confirmLogout = () => {
    if (isSigningOut) {
      return;
    }

    Alert.alert('Log out?', 'Are you sure you want to log out?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Log out',
        style: 'destructive',
        onPress: () => {
          void handleLogout();
        },
      },
    ]);
  };

  return (
    <SafeAreaView className="flex-1 bg-[#F1EEFF]" edges={['top', 'bottom']}>
      <ScrollView
        className="flex-1"
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ flexGrow: 1 }}
        showsVerticalScrollIndicator={false}
      >
        <View className="relative w-full max-w-xl flex-1 self-center overflow-hidden px-6 py-6">
          <View className="absolute -right-20 -top-16 h-56 w-56 rounded-full bg-white/50" />
          <View className="absolute -bottom-16 -left-20 h-52 w-52 rounded-full bg-[#DED6FF]/60" />

          <View className="mb-7 flex-row items-center justify-between">
            <View>
              <Text className="text-xs font-extrabold uppercase tracking-[2px] text-[#6546CE]">
                XO ARENA
              </Text>
              <Text className="mt-1 text-[30px] font-black tracking-tight text-[#17152E]">
                My profile
              </Text>
            </View>
            <Link href="/home" asChild>
              <Pressable
                accessibilityRole="button"
                className="rounded-full border border-white bg-white/90 px-4 py-2.5 shadow-sm shadow-violet-200"
              >
                <Text className="text-sm font-bold text-[#5638C8]">
                  Home
                </Text>
              </Pressable>
            </Link>
          </View>

          <View className="mb-5 items-center rounded-[30px] border border-white bg-white px-6 py-7 shadow-xl shadow-violet-200/70">
            <View className="mb-4 h-[92px] w-[92px] items-center justify-center rounded-full border-[5px] border-[#EEE9FF] bg-[#5638C8] shadow-lg shadow-violet-300">
              <Text className="text-3xl font-black text-white">
                {profile?.username?.charAt(0).toUpperCase() || 'XO'}
              </Text>
            </View>
            <View className="mb-3 rounded-full bg-[#F1EEFF] px-3 py-1">
              <Text className="text-[10px] font-extrabold uppercase tracking-[1.5px] text-[#6546CE]">
                XO Arena player
              </Text>
            </View>
            {isLoading ? (
              <View className="flex-row items-center">
                <ActivityIndicator size="small" color="#6546CE" />
                <Text className="ml-3 text-sm font-medium text-[#77748F]">
                  Loading your profile...
                </Text>
              </View>
            ) : (
              <>
                <Text className="text-[23px] font-black tracking-tight text-[#17152E]">
                  {profile?.username ?? 'Username not set'}
                </Text>
                <Text className="mt-1.5 text-sm font-medium text-[#77748F]">
                  {profile?.email ?? 'Email not available'}
                </Text>
              </>
            )}
          </View>

          {errorMessage && (
            <View className="mb-5 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3">
              <Text className="text-sm leading-5 text-rose-700">
                {errorMessage}
              </Text>
            </View>
          )}

          <View className="mb-6 rounded-[28px] border border-white bg-white px-5 py-2 shadow-lg shadow-violet-200/60">
            <View className="flex-row items-center justify-between border-b border-[#F0EDFA] pb-3 pt-4">
              <Text className="text-lg font-extrabold text-[#211D3D]">
                Profile details
              </Text>
              {!isEditingUsername && (
                <Pressable
                  onPress={() => {
                    setUsernameDraft(profile?.username ?? '');
                    setErrorMessage(null);
                    setIsEditingUsername(true);
                  }}
                  disabled={!profile || isLoading}
                  accessibilityRole="button"
                  accessibilityLabel="Edit username"
                  className="rounded-full bg-[#F5F2FF] px-3 py-1.5 active:bg-[#EDE7FF]"
                >
                  <Text className="text-xs font-bold text-[#6546CE]">
                    Edit
                  </Text>
                </Pressable>
              )}
            </View>
            {isEditingUsername ? (
              <View className="py-4">
                <View className="flex-row items-center">
                  <View className="mr-3 h-10 w-10 items-center justify-center rounded-2xl bg-[#F0ECFF]">
                    <Text className="text-base font-extrabold text-[#5638C8]">
                      U
                    </Text>
                  </View>
                  <View className="flex-1">
                    <Text className="mb-1 text-xs font-semibold tracking-wide text-[#77748F]">
                      USERNAME
                    </Text>
                    <TextInput
                      value={usernameDraft}
                      onChangeText={setUsernameDraft}
                      placeholder="Enter a username"
                      placeholderTextColor="#9A97AD"
                      autoCapitalize="none"
                      autoCorrect={false}
                      editable={!isSavingUsername}
                      accessibilityLabel="Username"
                      className="rounded-xl border border-[#E6DFFF] bg-[#FAF9FF] px-3 py-2 text-[15px] font-bold text-[#211D3D]"
                    />
                  </View>
                </View>
                <View className="mt-4 flex-row justify-end">
                  <Pressable
                    onPress={cancelUsernameEdit}
                    disabled={isSavingUsername}
                    accessibilityRole="button"
                    className="mr-2 rounded-full px-4 py-2.5 active:bg-[#F5F2FF]"
                  >
                    <Text className="text-sm font-bold text-[#77748F]">
                      Cancel
                    </Text>
                  </Pressable>
                  <Pressable
                    onPress={() => {
                      void handleSaveUsername();
                    }}
                    disabled={isSavingUsername}
                    accessibilityRole="button"
                    accessibilityState={{ disabled: isSavingUsername }}
                    className={`min-w-[94px] flex-row items-center justify-center rounded-full bg-[#5638C8] px-4 py-2.5 active:bg-[#452DAA] ${
                      isSavingUsername ? 'opacity-60' : ''
                    }`}
                  >
                    {isSavingUsername && (
                      <ActivityIndicator
                        size="small"
                        color="#FFFFFF"
                        className="mr-2"
                      />
                    )}
                    <Text className="text-sm font-bold text-white">
                      {isSavingUsername ? 'Saving' : 'Save'}
                    </Text>
                  </Pressable>
                </View>
              </View>
            ) : (
              <ProfileDetailRow
                label="USERNAME"
                value={profile?.username ?? 'Username not set'}
                icon="U"
              />
            )}
            <View className="h-px bg-[#F0EDFA]" />
            <ProfileDetailRow
              label="EMAIL ADDRESS"
              value={profile?.email ?? 'Email not available'}
              icon="@"
            />
          </View>

          <Pressable
            onPress={confirmLogout}
            disabled={isSigningOut}
            accessibilityRole="button"
            accessibilityState={{ disabled: isSigningOut }}
            className={`h-14 flex-row items-center justify-center rounded-2xl border border-rose-200 bg-white shadow-md shadow-rose-100 active:bg-rose-50 ${
              isSigningOut ? 'opacity-60' : ''
            }`}
          >
            {isSigningOut && (
              <ActivityIndicator
                size="small"
                color="#E05268"
                className="mr-2"
              />
            )}
            <Text className="text-base font-extrabold text-[#D84259]">
              {isSigningOut ? 'Logging out...' : 'Log out'}
            </Text>
          </Pressable>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
