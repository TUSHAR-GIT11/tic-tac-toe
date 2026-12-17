import { Platform, ScrollView, type ScrollViewProps } from 'react-native';
import type { ReactNode } from 'react';

type KeyboardScrollViewProps = Omit<ScrollViewProps, 'children'> & {
  children: ReactNode;
};

export function KeyboardScrollView({
  children,
  keyboardShouldPersistTaps = 'handled',
  style,
  ...props
}: KeyboardScrollViewProps) {
  return (
    <ScrollView
      style={[{ flex: 1 }, style]}
      automaticallyAdjustKeyboardInsets={Platform.OS === 'ios'}
      keyboardShouldPersistTaps={keyboardShouldPersistTaps}
      {...props}
    >
      {children}
    </ScrollView>
  );
}
