import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL?.trim();
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY?.trim();

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error(
    'EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_ANON_KEY must be configured.'
  );
}

// Expo Router evaluates the web bundle in Node at build time (web.output "server"),
// where `window`/localStorage do not exist. Keep the session in memory there.
const isServerRender = Platform.OS === 'web' && typeof window === 'undefined';

const sessionStorage =
  Platform.OS === 'web'
    ? AsyncStorage
    : {
        getItem: SecureStore.getItemAsync,
        setItem: SecureStore.setItemAsync,
        removeItem: SecureStore.deleteItemAsync,
      };

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    autoRefreshToken: !isServerRender,
    detectSessionInUrl: Platform.OS === 'web' && !isServerRender,
    flowType: 'pkce',
    persistSession: !isServerRender,
    storage: isServerRender ? undefined : sessionStorage,
  },
});
