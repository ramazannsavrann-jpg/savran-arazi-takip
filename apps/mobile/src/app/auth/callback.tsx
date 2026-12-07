import { Redirect } from 'expo-router';

/** Google girişi dönüş adresi (savranarazi://auth/callback). Oturumu lib/google.ts açar. */
export default function AuthCallback() {
  return <Redirect href="/" />;
}
