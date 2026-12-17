import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Modal,
  ScrollView,
  Switch,
  Text,
  View,
} from 'react-native';
import { HapticPressable as Pressable } from '@/components/ui/haptic-pressable';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import Constants from 'expo-constants';
import { ChevronRight, Info, LogOut, Pencil, Volume2, Vibrate } from 'lucide-react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { BackButton } from '@/components/ui/back-button';
import { HomeThemeBackground } from '@/components/ui/home-theme-background';
import { ArcadeTheme } from '@/constants/theme';
import { signOut } from '@/services/api/auth-client';
import { AccountDataButton } from '@/components/settings/delete-account-button';
import { AccountDeletionModal } from '@/components/settings/account-deletion-modal';
import { setHapticsEnabled } from '@/utils/haptics';
import { ShareGameButton } from '@/components/ui/share-game-button';

export default function SettingsScreen() {
  const router = useRouter();
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [isSignOutConfirmationVisible, setIsSignOutConfirmationVisible] =
    useState(false);
  const [isAccountDeletionVisible, setIsAccountDeletionVisible] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [vibrationEnabled, setVibrationEnabled] = useState(true);
  const appVersion = Constants.expoConfig?.version ?? '1.0.0';

  useEffect(() => {
    let active = true;
    void AsyncStorage.multiGet(['@tictactoe/sound-enabled', '@tictactoe/vibration-enabled'])
      .then(([sound, vibration]) => {
        if (!active) return;
        if (sound[1] !== null) setSoundEnabled(sound[1] === 'true');
        if (vibration[1] !== null) setVibrationEnabled(vibration[1] === 'true');
      })
      .catch(() => {});
    return () => { active = false; };
  }, []);

  const updatePreference = (key: string, value: boolean, update: (next: boolean) => void) => {
    update(value);
    void AsyncStorage.setItem(key, String(value)).catch(() => {});
  };

  const handleSignOut = async () => {
    if (isSigningOut) {
      return;
    }

    setErrorMessage(null);
    setIsSigningOut(true);

    try {
      await signOut();
      router.replace('/auth/login');
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : 'Unable to log out. Please try again.'
      );
    } finally {
      setIsSigningOut(false);
    }
  };

  const confirmSignOut = () => {
    if (isSigningOut) {
      return;
    }

    setIsSignOutConfirmationVisible(true);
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
        <View className="relative flex-1 pt-3">
          <View className="h-[42px] flex-row items-center justify-between px-4">
            <BackButton
              onPress={() => router.back()}
              accessibilityLabel="Go back"
              compact
            />
            <Text className="text-[22px] font-black tracking-[-0.4px] text-[#F5EBD8]">
              Settings
            </Text>
            <View className="h-9 w-9" />
          </View>

          <ScrollView
            className="flex-1"
            contentContainerStyle={{
              paddingHorizontal: 16,
              paddingTop: 24,
              paddingBottom: 20,
            }}
            showsVerticalScrollIndicator={false}
          >
            <Pressable
              onPress={() => router.push('/edit-profile')}
              accessibilityRole="button"
              accessibilityLabel="Edit profile"
              className="mb-3 min-h-[72px] flex-row items-center rounded-[22px] border border-[#78613A] bg-[#211F1B]/95 px-4 active:bg-[#2D2922]"
            >
              <View className="h-10 w-10 items-center justify-center rounded-[14px] border border-[#8F6C35] bg-[#29251C]">
                <Pencil size={20} color="#F6D991" strokeWidth={2.1} />
              </View>
              <Text className="ml-3 flex-1 text-[15px] font-extrabold text-[#F5EBD8]">
                Edit Profile
              </Text>
              <ChevronRight size={19} color="#F6D991" />
            </Pressable>

            <View className="mb-3 min-h-[72px] flex-row items-center rounded-[22px] border border-[#78613A] bg-[#211F1B]/95 px-4">
              <View className="h-10 w-10 items-center justify-center rounded-[14px] border border-[#8F6C35] bg-[#29251C]">
                <Volume2 size={20} color="#F6D991" strokeWidth={2.1} />
              </View>
              <Text className="ml-3 flex-1 text-[15px] font-extrabold text-[#F5EBD8]">Sound</Text>
              <Switch value={soundEnabled} onValueChange={(value) => updatePreference('@tictactoe/sound-enabled', value, setSoundEnabled)} accessibilityLabel="Sound" trackColor={{ false: '#665638', true: '#8F6C35' }} thumbColor={soundEnabled ? '#F6D991' : '#BBAE95'} />
            </View>

            <View className="mb-3 min-h-[72px] flex-row items-center rounded-[22px] border border-[#78613A] bg-[#211F1B]/95 px-4">
              <View className="h-10 w-10 items-center justify-center rounded-[14px] border border-[#8F6C35] bg-[#29251C]">
                <Vibrate size={20} color="#F6D991" strokeWidth={2.1} />
              </View>
              <Text className="ml-3 flex-1 text-[15px] font-extrabold text-[#F5EBD8]">Vibration</Text>
              <Switch
                value={vibrationEnabled}
                onValueChange={(value) => {
                  setVibrationEnabled(value);
                  setHapticsEnabled(value);
                }}
                accessibilityLabel="Vibration"
                trackColor={{ false: '#665638', true: '#8F6C35' }}
                thumbColor={vibrationEnabled ? '#F6D991' : '#BBAE95'}
              />
            </View>

            <Pressable
              onPress={() =>
                Alert.alert(
                  'About',
                  `${Constants.expoConfig?.name ?? 'Tic Tac Toe'}\nv${appVersion}`
                )
              }
              accessibilityRole="button"
              accessibilityLabel={`About, version ${appVersion}`}
              className="mb-3 min-h-[72px] flex-row items-center rounded-[22px] border border-[#78613A] bg-[#211F1B]/95 px-4 active:bg-[#2D2922]"
            >
              <View className="h-10 w-10 items-center justify-center rounded-[14px] border border-[#8F6C35] bg-[#29251C]">
                <Info size={20} color="#F6D991" strokeWidth={2.1} />
              </View>
              <Text className="ml-3 flex-1 text-[15px] font-extrabold text-[#F5EBD8]">
                About
              </Text>
              <Text className="text-[14px] font-bold text-[#F5EBD8]">
                v{appVersion}
              </Text>
            </Pressable>

            <ShareGameButton />

            <AccountDataButton
              onPress={() => setIsAccountDeletionVisible(true)}
            />

            <Pressable
              onPress={confirmSignOut}
              disabled={isSigningOut}
              accessibilityRole="button"
              accessibilityLabel={isSigningOut ? 'Logging out' : 'Log out'}
              className="mt-5 min-h-[64px] flex-row items-center justify-center rounded-[22px] border border-[#B73A4D] bg-[#8F1830] px-4 active:bg-[#741329]"
              style={{ opacity: isSigningOut ? 0.6 : 1 }}
            >
              <View className="mr-3">
                {isSigningOut ? (
                  <ActivityIndicator size="small" color="#F6D991" />
                ) : (
                  <LogOut size={22} color="#FFF4E8" strokeWidth={2.3} />
                )}
              </View>
              <Text className="text-[17px] font-extrabold text-[#FFF4E8]">
                {isSigningOut ? 'Logging out...' : 'Log Out'}
              </Text>
            </Pressable>


            {errorMessage && (
              <View className="mt-1 rounded-[16px] border border-[#8A5E43] bg-[#2D2218] px-4 py-3">
                <Text className="text-[13px] leading-5 text-[#F3D2C0]">
                  {errorMessage}
                </Text>
              </View>
            )}
          </ScrollView>
        </View>

        <Modal
          visible={isSignOutConfirmationVisible}
          transparent
          animationType="fade"
          statusBarTranslucent
          onRequestClose={() => {
            if (!isSigningOut) {
              setIsSignOutConfirmationVisible(false);
            }
          }}
        >
          <View
            className="flex-1 items-center justify-center px-6"
            style={{ backgroundColor: 'rgba(12, 10, 7, 0.82)' }}
            accessibilityViewIsModal
          >
            <View className="w-full max-w-[360px] rounded-[30px] border-[3px] border-[#78613A] bg-[#171817] p-3">
              <View className="items-center rounded-[23px] border-2 border-[#CFA65A] bg-[#211F1B] px-5 pb-5 pt-6">
                <View className="mb-3 h-14 w-14 items-center justify-center rounded-full border-2 border-[#CFA65A] bg-[#29251C]">
                  <LogOut size={25} color="#F6D991" strokeWidth={2.3} />
                </View>
                <Text
                  accessibilityRole="header"
                  className="text-center text-[25px] font-black text-[#F5EBD8]"
                >
                  Log Out?
                </Text>
                <Text className="mt-2 text-center text-sm font-medium leading-5 text-[#BBAE95]">
                  Are you sure you want to log out of your account?
                </Text>
              </View>

              <Pressable
                onPress={() => {
                  setIsSignOutConfirmationVisible(false);
                  void handleSignOut();
                }}
                disabled={isSigningOut}
                accessibilityRole="button"
                className="mt-3 h-12 flex-row items-center justify-center rounded-2xl border-2 border-[#B73A4D] bg-[#8F1830] active:bg-[#741329] disabled:opacity-50"
              >
                {isSigningOut ? (
                  <ActivityIndicator size="small" color="#FFF4E8" />
                ) : (
                  <LogOut size={18} color="#FFF4E8" strokeWidth={2.3} />
                )}
                <Text className="ml-2 text-sm font-extrabold tracking-wide text-[#FFF4E8]">
                  {isSigningOut ? 'Logging out...' : 'Log Out'}
                </Text>
              </Pressable>

              <Pressable
                onPress={() => setIsSignOutConfirmationVisible(false)}
                disabled={isSigningOut}
                accessibilityRole="button"
                className="mt-2 h-11 items-center justify-center rounded-2xl border border-[#78613A] bg-[#29251C] active:bg-[#332B1D] disabled:opacity-50"
              >
                <Text className="text-sm font-bold text-[#F6D991]">Cancel</Text>
              </Pressable>
            </View>
          </View>
        </Modal>

        <AccountDeletionModal
          visible={isAccountDeletionVisible}
          onClose={() => setIsAccountDeletionVisible(false)}
          onDeleted={() => {
            setIsAccountDeletionVisible(false);
            router.replace('/auth/login');
          }}
          onSignOut={() => {
            setIsAccountDeletionVisible(false);
            void handleSignOut();
          }}
        />
      </View>
    </SafeAreaView>
  );
}
