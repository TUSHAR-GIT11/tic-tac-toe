import * as Linking from 'expo-linking';
import { supabase } from '@/services/supabase/client';

export type GameHistoryItem = {
  id: string;
  opponent: string;
  mode: string;
  gameMode: string;
  result: 'win' | 'loss' | 'draw';
  playedAt: string;
};

export type GameStats = {
  games: number;
  wins: number;
  losses: number;
  draws: number;
};

export type AuthUser = {
  id: string;
  email: string;
  username: string;
  avatarId: 'avatar1' | 'avatar2';
};

type GameResult = GameHistoryItem['result'];

type GameHistoryRow = {
  id: string;
  opponent: string | null;
  opponent_type: string | null;
  game_mode: string;
  result: GameResult;
  played_at: string;
};

const gameModeLabels: Record<string, string> = {
  ai: 'Player vs AI',
  local: 'Player vs Player',
  online: 'Online Multiplayer',
};

function fromSupabaseUser(user: {
  id: string;
  email?: string;
  user_metadata?: Record<string, unknown>;
}): AuthUser {
  const email = user.email ?? '';
  const username = user.user_metadata?.username;
  return {
    id: user.id,
    email,
    username:
      typeof username === 'string' && username.trim()
        ? username.trim()
        : email.split('@')[0] || 'Player',
    avatarId: user.user_metadata?.avatarId === 'avatar2' ? 'avatar2' : 'avatar1',
  };
}

function isMissingAvatarColumn(error: unknown): boolean {
  if (typeof error !== 'object' || error === null) {
    return false;
  }

  const code = 'code' in error ? error.code : undefined;
  const message = 'message' in error ? error.message : undefined;
  return (
    (code === '42703' || code === 'PGRST204') &&
    typeof message === 'string' &&
    message.includes('avatar_id')
  );
}

async function getAuthenticatedUser() {
  const { data, error } = await supabase.auth.getUser();
  if (error) {
    throw error;
  }
  if (!data.user) {
    throw new Error('Please sign in to continue.');
  }
  return data.user;
}

export async function verifyCurrentPassword(password: string): Promise<void> {
  if (!password) throw new Error('Enter your account password.');

  const currentUser = await getAuthenticatedUser();
  if (!currentUser.email) {
    throw new Error('This account does not have an email address for password verification.');
  }

  const { data, error } = await supabase.auth.signInWithPassword({
    email: currentUser.email,
    password,
  });
  if (error || !data.user) {
    throw new Error('The password is incorrect. Please try again.');
  }
  if (data.user.id !== currentUser.id) {
    throw new Error('Password verification did not match the signed-in account.');
  }
}

export async function deleteCurrentAccount(
  reason: string
): Promise<void> {
  const { data, error } = await supabase.functions.invoke('delete-account', {
    body: { reason, confirmation: 'DELETE' },
  });

  if (error) {
    const context = 'context' in error ? error.context : undefined;
    if (context instanceof Response) {
      let payload: { error?: string } | null = null;
      try {
        payload = await context.json() as { error?: string };
      } catch {
        payload = null;
      }
      if (payload?.error) throw new Error(payload.error);
    }
    throw new Error(error.message || 'Account deletion failed.');
  }

  if (!data || typeof data !== 'object' || !('deleted' in data) || data.deleted !== true) {
    throw new Error('The deletion service did not confirm account removal.');
  }

  const { error: signOutError } = await supabase.auth.signOut({ scope: 'local' });
  if (signOutError) throw new Error('Account deleted, but the local session could not be cleared.');
}

export async function signUp(
  username: string,
  email: string,
  password: string
): Promise<AuthUser | null> {
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: { username },
      emailRedirectTo: Linking.createURL('auth/login'),
    },
  });
  if (error) {
    throw error;
  }
  return data.session && data.user ? fromSupabaseUser(data.user) : null;
}

export async function signIn(
  email: string,
  password: string
): Promise<AuthUser> {
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });
  if (error) {
    throw error;
  }
  if (!data.user) {
    throw new Error('Supabase did not return a signed-in user.');
  }
  return fromSupabaseUser(data.user);
}

export async function signOut(): Promise<void> {
  const { error } = await supabase.auth.signOut();
  if (error) {
    throw error;
  }
}

export async function requestPasswordReset(
  email: string
): Promise<{ message: string }> {
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: Linking.createURL('auth/reset-password'),
  });
  if (error) {
    throw error;
  }
  return {
    message: 'If an account exists for that email, a reset link has been sent.',
  };
}

export async function resetPassword(password: string): Promise<{ message: string }> {
  const { error } = await supabase.auth.updateUser({ password });
  if (error) {
    throw error;
  }
  const { error: signOutError } = await supabase.auth.signOut();
  if (signOutError) {
    throw signOutError;
  }
  return { message: 'Password updated successfully.' };
}

export async function updateCurrentUserEmail(email: string): Promise<void> {
  const normalizedEmail = email.trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
    throw new Error('Please enter a valid email address.');
  }

  const { error } = await supabase.auth.updateUser(
    { email: normalizedEmail },
    { emailRedirectTo: Linking.createURL('auth/login') }
  );
  if (error) {
    throw error;
  }
}

export async function getCurrentUser(): Promise<AuthUser> {
  const user = await getAuthenticatedUser();
  const { data, error } = await supabase
    .from('profiles')
    .select('id, email, username, avatar_id')
    .eq('id', user.id)
    .maybeSingle();

  if (error) {
    if (!isMissingAvatarColumn(error)) {
      throw error;
    }

    const { data: legacyProfile, error: legacyError } = await supabase
      .from('profiles')
      .select('id, email, username')
      .eq('id', user.id)
      .maybeSingle();
    if (legacyError) {
      throw legacyError;
    }
    if (!legacyProfile) {
      return fromSupabaseUser(user);
    }

    return {
      id: legacyProfile.id,
      email: user.email ?? legacyProfile.email ?? '',
      username:
        legacyProfile.username?.trim() ||
        (typeof user.user_metadata?.username === 'string'
          ? user.user_metadata.username.trim()
          : '') ||
        user.email?.split('@')[0] ||
        'Player',
      avatarId:
        user.user_metadata?.avatarId === 'avatar2' ? 'avatar2' : 'avatar1',
    };
  }

  if (!data) {
    return fromSupabaseUser(user);
  }

  return {
    id: data.id,
    email: user.email ?? data.email ?? '',
    username:
      data.username?.trim() ||
      (typeof user.user_metadata?.username === 'string'
        ? user.user_metadata.username.trim()
        : '') ||
      user.email?.split('@')[0] ||
      'Player',
    avatarId:
      user.user_metadata?.avatarId === 'avatar1' ||
      user.user_metadata?.avatarId === 'avatar2'
        ? user.user_metadata.avatarId
        : data.avatar_id === 'avatar2'
          ? 'avatar2'
          : 'avatar1',
  };
}

export async function updateCurrentProfile(
  username: string,
  avatarId: AuthUser['avatarId']
): Promise<AuthUser> {
  const normalizedUsername = username.trim();
  if (!normalizedUsername || normalizedUsername.length > 32) {
    throw new Error('Enter a username between 1 and 32 characters.');
  }

  const user = await getAuthenticatedUser();
  const { data, error } = await supabase
    .from('profiles')
    .update({
      username: normalizedUsername,
      avatar_id: avatarId,
      updated_at: new Date().toISOString(),
    })
    .eq('id', user.id)
    .select('id, email, username, avatar_id')
    .maybeSingle();

  let profile: {
    id: string;
    email: string | null;
    username: string | null;
    avatarId: AuthUser['avatarId'];
  } | null = data
    ? {
        id: data.id,
        email: data.email,
        username: data.username,
        avatarId: data.avatar_id === 'avatar2' ? 'avatar2' : avatarId,
      }
    : null;

  if (error) {
    if (!isMissingAvatarColumn(error)) {
      throw error;
    }

    const { data: legacyProfile, error: legacyError } = await supabase
      .from('profiles')
      .update({
        username: normalizedUsername,
        updated_at: new Date().toISOString(),
      })
      .eq('id', user.id)
      .select('id, email, username')
      .maybeSingle();
    if (legacyError) {
      throw legacyError;
    }
    profile = legacyProfile
      ? {
          id: legacyProfile.id,
          email: legacyProfile.email,
          username: legacyProfile.username,
          avatarId,
        }
      : null;
  }

  const { data: authData, error: authError } = await supabase.auth.updateUser({
    data: { username: normalizedUsername, avatarId },
  });
  if (authError) {
    throw authError;
  }
  if (!authData.user) {
    throw new Error('Supabase did not return the updated profile.');
  }

  if (!profile) {
    return fromSupabaseUser(authData.user);
  }

  return {
    id: profile.id,
    email: profile.email ?? authData.user.email ?? '',
    username: profile.username?.trim() || normalizedUsername,
    avatarId: profile.avatarId,
  };
}

export async function getCurrentUserStats(): Promise<GameStats> {
  const user = await getAuthenticatedUser();
  const { data, error } = await supabase
    .from('game_players')
    .select('game_id, result, games!inner(status)')
    .eq('user_id', user.id)
    .eq('games.status', 'completed');
  if (error) {
    throw error;
  }

  const gameIds = new Set<string>();
  const wins = new Set<string>();
  const losses = new Set<string>();
  const draws = new Set<string>();
  for (const row of data) {
    gameIds.add(row.game_id);
    if (row.result === 'win') {
      wins.add(row.game_id);
    } else if (row.result === 'loss') {
      losses.add(row.game_id);
    } else if (row.result === 'draw') {
      draws.add(row.game_id);
    }
  }

  return {
    games: gameIds.size,
    wins: wins.size,
    losses: losses.size,
    draws: draws.size,
  };
}

export async function getCurrentUserHistory(): Promise<GameHistoryItem[]> {
  const { data, error } = await supabase.rpc('get_my_game_history');
  if (error) {
    throw error;
  }

  const rows = (data ?? []) as GameHistoryRow[];
  return rows.map((row) => ({
    id: row.id,
    opponent:
      row.opponent?.trim() || (row.opponent_type === 'ai' ? 'AI' : 'Opponent'),
    mode:
      gameModeLabels[row.game_mode.toLowerCase()] ??
      row.game_mode.replaceAll('_', ' ').replace(/\b\w/g, (letter) => letter.toUpperCase()),
    gameMode: row.game_mode,
    result: row.result,
    playedAt: row.played_at,
  }));
}
