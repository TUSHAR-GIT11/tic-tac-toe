import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { AppState, Platform } from 'react-native';
import * as Linking from 'expo-linking';
import type { Session } from '@supabase/supabase-js';
import { supabase } from '@/services/supabase/client';

type AuthContextValue = {
  session: Session | null;
  isLoading: boolean;
  authError: string | null;
};

const AuthContext = createContext<AuthContextValue | null>(null);

async function handleAuthCallback(url: string): Promise<void> {
  const query = url.split('?')[1]?.split('#')[0] ?? '';
  const hash = url.split('#')[1] ?? '';
  const params = new URLSearchParams(`${query}&${hash}`);
  const code = params.get('code');
  const isEmailChange = params.get('type') === 'email_change';

  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (error) {
      throw error;
    }
    if (isEmailChange) {
      const { error: refreshError } = await supabase.auth.refreshSession();
      if (refreshError) {
        throw refreshError;
      }
    }
    return;
  }

  const accessToken = params.get('access_token');
  const refreshToken = params.get('refresh_token');
  if (accessToken && refreshToken) {
    const { error } = await supabase.auth.setSession({
      access_token: accessToken,
      refresh_token: refreshToken,
    });
    if (error) {
      throw error;
    }
    if (isEmailChange) {
      const { error: refreshError } = await supabase.auth.refreshSession();
      if (refreshError) {
        throw refreshError;
      }
    }
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);

  useEffect(() => {
    let isMounted = true;
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      setAuthError(null);
      setIsLoading(false);
    });

    void supabase.auth
      .getSession()
      .then(({ data, error }) => {
        if (!isMounted) {
          return;
        }
        if (error) {
          setAuthError(error.message);
        }
        setSession(data.session);
        setIsLoading(false);
      })
      .catch((error: unknown) => {
        if (isMounted) {
          setAuthError(
            error instanceof Error ? error.message : 'Unable to restore your session.'
          );
          setIsLoading(false);
        }
      });

    const handleUrl = (url: string) => {
      void handleAuthCallback(url).catch((error: unknown) => {
        if (isMounted) {
          setAuthError(
            error instanceof Error
              ? error.message
              : 'Unable to complete the authentication link.'
          );
        }
      });
    };

    const urlSubscription =
      Platform.OS === 'web'
        ? null
        : Linking.addEventListener('url', ({ url }) => handleUrl(url));

    if (Platform.OS !== 'web') {
      void Linking.getInitialURL().then((url) => {
        if (url) {
          handleUrl(url);
        }
      }).catch((error: unknown) => {
        if (isMounted) {
          setAuthError(
            error instanceof Error ? error.message : 'Unable to read the authentication link.'
          );
        }
      });
    }

    const appStateSubscription =
      Platform.OS === 'web'
        ? null
        : AppState.addEventListener('change', (state) => {
            if (state === 'active') {
              void supabase.auth.startAutoRefresh();
            } else {
              supabase.auth.stopAutoRefresh();
            }
          });

    if (Platform.OS !== 'web' && AppState.currentState === 'active') {
      void supabase.auth.startAutoRefresh();
    }

    return () => {
      isMounted = false;
      subscription.unsubscribe();
      urlSubscription?.remove();
      appStateSubscription?.remove();
    };
  }, []);

  const value = useMemo(
    () => ({ session, isLoading, authError }),
    [session, isLoading, authError]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider.');
  }
  return context;
}
