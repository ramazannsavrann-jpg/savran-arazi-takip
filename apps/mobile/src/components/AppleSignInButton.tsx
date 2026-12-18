import { sizes } from '@savran/theme';
import * as AppleAuthentication from 'expo-apple-authentication';
import { useEffect, useState } from 'react';
import { isAppleSignInAvailable } from '@/lib/apple';

/** Apple'ın kendi düğmesi (Apple tasarım kuralı); yalnız iPhone'da görünür. */
export function AppleSignInButton({
  mode,
  onPress,
  disabled,
}: {
  mode: 'signIn' | 'signUp';
  onPress: () => void;
  disabled?: boolean;
}) {
  const [available, setAvailable] = useState(false);
  useEffect(() => {
    void isAppleSignInAvailable().then(setAvailable);
  }, []);
  if (!available) return null;
  return (
    <AppleAuthentication.AppleAuthenticationButton
      buttonType={
        mode === 'signUp'
          ? AppleAuthentication.AppleAuthenticationButtonType.SIGN_UP
          : AppleAuthentication.AppleAuthenticationButtonType.SIGN_IN
      }
      buttonStyle={AppleAuthentication.AppleAuthenticationButtonStyle.BLACK}
      cornerRadius={sizes.radius}
      style={{ width: '100%', height: sizes.buttonHeight, opacity: disabled ? 0.5 : 1 }}
      onPress={() => {
        if (!disabled) onPress();
      }}
    />
  );
}
