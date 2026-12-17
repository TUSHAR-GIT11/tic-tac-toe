import { useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import { HapticPressable as Pressable } from '@/components/ui/haptic-pressable';
import { ArrowLeft, CheckCircle2, X } from 'lucide-react-native';
import { ArcadeTheme } from '@/constants/theme';
import { deleteCurrentAccount, verifyCurrentPassword } from '@/services/api/auth-client';

const deletionReasons = [
  { id: 'technical_issues', label: 'I faced technical issues or bugs.' },
  { id: 'no_longer_interested', label: 'I am no longer interested in playing.' },
  { id: 'privacy_security', label: 'I have privacy or security concerns.' },
  { id: 'poor_experience', label: 'I am not satisfied with the game experience.' },
  { id: 'switching_app', label: 'I am switching to another gaming app.' },
  { id: 'multiple_accounts', label: 'I have multiple accounts.' },
  { id: 'other', label: 'Other' },
  { id: 'prefer_not_to_say', label: 'Prefer not to say.' },
] as const;

type AccountDeletionModalProps = {
  visible: boolean;
  onClose: () => void;
  onSignOut: () => void;
  onDeleted: () => void;
};

export function AccountDeletionModal({ visible, onClose, onSignOut, onDeleted }: AccountDeletionModalProps) {
  const [step, setStep] = useState<'accountData' | 'deleteOptions' | 'reason' | 'password' | 'finalConfirmation'>('accountData');
  const [selectedReason, setSelectedReason] = useState<string | null>(null);
  const [password, setPassword] = useState('');
  const [isVerifyingPassword, setIsVerifyingPassword] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isPasswordVerified, setIsPasswordVerified] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const resetAndClose = () => {
    setStep('accountData');
    setSelectedReason(null);
    setPassword('');
    setIsVerifyingPassword(false);
    setIsDeleting(false);
    setIsPasswordVerified(false);
    setErrorMessage(null);
    onClose();
  };

  const verifyPassword = async () => {
    if (isVerifyingPassword || !password) return;
    setIsVerifyingPassword(true);
    setErrorMessage(null);
    try {
      await verifyCurrentPassword(password);
      setPassword('');
      setIsPasswordVerified(true);
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Could not verify your password.');
    } finally {
      setIsVerifyingPassword(false);
    }
  };

  const confirmDeletion = async () => {
    if (!selectedReason || !isPasswordVerified || isDeleting) return;
    setIsDeleting(true);
    setErrorMessage(null);
    try {
      await deleteCurrentAccount(selectedReason);
      onDeleted();
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Account deletion failed. Please retry.';
      setErrorMessage(message);
      if (message.toLowerCase().includes('verify your password again')) {
        setStep('password');
        setIsPasswordVerified(false);
      }
    } finally {
      setIsDeleting(false);
    }
  };

  const selectedReasonLabel = deletionReasons.find((reason) => reason.id === selectedReason)?.label;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={resetAndClose}
    >
      <View className="flex-1 items-center justify-center px-4 py-6" style={{ backgroundColor: 'rgba(12, 10, 7, 0.84)' }}>
        <View
          className="w-full max-w-[440px] overflow-hidden rounded-[26px] border-2 p-1"
          style={{ borderColor: ArcadeTheme.border, backgroundColor: ArcadeTheme.backgroundDeep, maxHeight: '92%' }}
        >
          <ScrollView
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 16, paddingBottom: 16 }}
          >
            <View className="mb-4 flex-row items-center">
              {step !== 'accountData' ? (
                <Pressable
                  onPress={() => {
                    if (step === 'finalConfirmation') {
                      setStep('password');
                    } else if (step === 'password') {
                      setStep('reason');
                      setPassword('');
                      setIsPasswordVerified(false);
                    } else if (step === 'reason') {
                      setStep('deleteOptions');
                    } else {
                      setStep('accountData');
                    }
                    setErrorMessage(null);
                  }}
                  accessibilityRole="button"
                  accessibilityLabel="Back to previous account deletion step"
                  className="mr-3 h-9 w-9 items-center justify-center rounded-xl border"
                  style={{ borderColor: ArcadeTheme.border, backgroundColor: ArcadeTheme.surface }}
                >
                  <ArrowLeft size={19} color={ArcadeTheme.goldBright} />
                </Pressable>
              ) : <View className="mr-3 h-9 w-9" />}
              <Text className="flex-1 text-[18px] font-black text-[#F5EBD8]">
                {step === 'accountData' ? 'Account & data' : step === 'deleteOptions' ? 'Delete Account' : step === 'reason' ? 'Deletion Reason' : step === 'password' ? 'Confirm Your Password' : 'Final Confirmation'}
              </Text>
              <Pressable
                onPress={resetAndClose}
                accessibilityRole="button"
                accessibilityLabel="Close account deletion"
                className="h-9 w-9 items-center justify-center rounded-xl border"
                style={{ borderColor: ArcadeTheme.border, backgroundColor: ArcadeTheme.surface }}
              >
                <X size={18} color={ArcadeTheme.goldBright} />
              </Pressable>
            </View>

            {step === 'accountData' ? (
              <>
                <Text className="mb-4 text-[14px] leading-5 text-[#BBAE95]">
                  Manage your account and learn what happens to your data.
                </Text>
                <Pressable
                  onPress={() => setStep('deleteOptions')}
                  accessibilityRole="button"
                  className="min-h-[58px] flex-row items-center rounded-[15px] border border-[#8F6C35] bg-[#29251C] px-4"
                >
                  <Text className="flex-1 text-[15px] font-extrabold text-[#F5EBD8]">Delete account</Text>
                  <Text className="text-[18px] font-bold text-[#F6D991]">›</Text>
                </Pressable>
              </>
            ) : step === 'deleteOptions' ? (
              <>
                <Text className="mb-4 text-[14px] leading-5 text-[#BBAE95]">
                  Would you rather just sign out instead of deleting your account?
                </Text>
                <Pressable
                  onPress={onSignOut}
                  accessibilityRole="button"
                  className="mb-3 h-[50px] items-center justify-center rounded-xl border border-[#78613A] bg-[#29251C]"
                >
                  <Text className="text-[14px] font-extrabold text-[#F6D991]">Sign out</Text>
                </Pressable>
                <Pressable
                  onPress={() => setStep('reason')}
                  accessibilityRole="button"
                  className="h-[52px] items-center justify-center rounded-2xl border-2 border-[#B73A4D] bg-[#8F1830]"
                >
                  <Text className="text-[15px] font-black text-[#FFF4E8]">Delete permanently</Text>
                </Pressable>
              </>
            ) : step === 'reason' ? (
              <>
                <Text className="mb-4 text-[14px] font-medium leading-5" style={{ color: ArcadeTheme.goldMuted }}>
                  What is the main reason you want to delete your account?
                </Text>
                {deletionReasons.map((reason) => {
                  const selected = selectedReason === reason.id;
                  return (
                    <Pressable
                      key={reason.id}
                      onPress={() => {
                        setSelectedReason(reason.id);
                        setErrorMessage(null);
                      }}
                      accessibilityRole="radio"
                      accessibilityState={{ checked: selected }}
                      className="mb-2 min-h-[52px] flex-row items-center rounded-[15px] border px-3"
                      style={{
                        borderColor: selected ? ArcadeTheme.gold : ArcadeTheme.border,
                        backgroundColor: selected ? '#302817' : ArcadeTheme.surface,
                      }}
                    >
                      <View
                        className="mr-3 h-[19px] w-[19px] items-center justify-center rounded-full border-2"
                        style={{ borderColor: selected ? ArcadeTheme.goldBright : ArcadeTheme.goldMuted }}
                      >
                        {selected && <View className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: ArcadeTheme.goldBright }} />}
                      </View>
                      <Text className="flex-1 py-3 text-[13px] font-semibold leading-[18px] text-[#F5EBD8]">
                        {reason.label}
                      </Text>
                    </Pressable>
                  );
                })}
                <Pressable
                  onPress={() => {
                    if (!selectedReason) return;
                    setStep('password');
                    setErrorMessage(null);
                  }}
                  disabled={!selectedReason}
                  accessibilityRole="button"
                  className="mt-2 h-[52px] items-center justify-center rounded-2xl border-2 border-[#B73A4D] bg-[#8F1830]"
                  style={{ opacity: selectedReason ? 1 : 0.5 }}
                >
                  <Text className="text-[15px] font-black text-[#FFF4E8]">Continue</Text>
                </Pressable>
              </>
            ) : step === 'password' ? (
              isPasswordVerified ? (
                <>
                  <View className="items-center rounded-[18px] border border-[#78613A] bg-[#211F1B] px-4 py-5">
                    <CheckCircle2 size={34} color={ArcadeTheme.goldBright} strokeWidth={2.4} />
                    <Text className="mt-3 text-center text-[17px] font-black text-[#F5EBD8]">
                      Password verified
                    </Text>
                    <Text className="mt-2 text-center text-[13px] leading-5 text-[#BBAE95]">
                      Continue to the final confirmation to permanently delete your account.
                    </Text>
                  </View>
                  <Pressable
                    onPress={() => setStep('finalConfirmation')}
                    accessibilityRole="button"
                    className="mt-3 h-[52px] items-center justify-center rounded-2xl border-2 border-[#B73A4D] bg-[#8F1830]"
                  >
                    <Text className="text-[15px] font-black text-[#FFF4E8]">Continue</Text>
                  </Pressable>
                </>
              ) : (
                <>
                  <Text className="mb-2 text-[14px] leading-5 text-[#BBAE95]">
                    Enter your current account password before continuing.
                  </Text>
                  {selectedReasonLabel && (
                    <Text className="mb-4 text-[12px] leading-5 text-[#BBAE95]">
                      Selected reason: {selectedReasonLabel}
                    </Text>
                  )}
                  <TextInput
                    value={password}
                    onChangeText={(value) => {
                      setPassword(value);
                      setErrorMessage(null);
                    }}
                    secureTextEntry
                    textContentType="password"
                    autoComplete="current-password"
                    autoCapitalize="none"
                    autoCorrect={false}
                    placeholder="Current password"
                    placeholderTextColor={ArcadeTheme.goldMuted}
                    accessibilityLabel="Current account password"
                    className="mb-3 h-[52px] rounded-xl border px-4 text-[16px]"
                    style={{ borderColor: ArcadeTheme.border, backgroundColor: '#191711', color: ArcadeTheme.goldPale }}
                  />
                  {errorMessage && (
                    <View className="mb-3 rounded-xl border border-[#8A5E43] bg-[#2D2218] px-3 py-2.5">
                      <Text className="text-[13px] leading-5 text-[#F3D2C0]">{errorMessage}</Text>
                    </View>
                  )}
                  <Pressable
                    onPress={() => void verifyPassword()}
                    disabled={isVerifyingPassword || !password}
                    accessibilityRole="button"
                    className="h-[52px] flex-row items-center justify-center rounded-2xl border-2 border-[#B73A4D] bg-[#8F1830]"
                    style={{ opacity: isVerifyingPassword || !password ? 0.55 : 1 }}
                  >
                    {isVerifyingPassword && <ActivityIndicator size="small" color="#FFF4E8" />}
                    <Text className="ml-2 text-[15px] font-black text-[#FFF4E8]">
                      {isVerifyingPassword ? 'Checking password...' : 'Verify Password'}
                    </Text>
                  </Pressable>
                </>
              )
            ) : step === 'finalConfirmation' ? (
              <>
                <Text className="mb-2 text-[15px] font-extrabold text-[#F5EBD8]">
                  Delete your account permanently?
                </Text>
                <Text className="mb-4 text-[13px] leading-5 text-[#BBAE95]">
                  Your profile and personal records will be deleted. Shared multiplayer history will be kept with your player identity anonymized. This cannot be undone.
                </Text>
                {errorMessage && (
                  <View className="mb-3 rounded-xl border border-[#8A5E43] bg-[#2D2218] px-3 py-2.5">
                    <Text className="text-[13px] leading-5 text-[#F3D2C0]">{errorMessage}</Text>
                  </View>
                )}
                <Pressable
                  onPress={() => void confirmDeletion()}
                  disabled={isDeleting}
                  accessibilityRole="button"
                  className="h-[52px] flex-row items-center justify-center rounded-2xl border-2 border-[#B73A4D] bg-[#8F1830]"
                  style={{ opacity: isDeleting ? 0.55 : 1 }}
                >
                  {isDeleting && <ActivityIndicator size="small" color="#FFF4E8" />}
                  <Text className="ml-2 text-[15px] font-black text-[#FFF4E8]">
                    {isDeleting ? 'Deleting account...' : 'Delete'}
                  </Text>
                </Pressable>
              </>
            ) : null}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}
