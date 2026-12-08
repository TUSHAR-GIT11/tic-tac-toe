import * as Linking from 'expo-linking';
import { supabase } from '@/services/supabase/client';

export type GameHistoryItem = {
  id: string;
  opponent: string;
  mode: string;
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
  };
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

export async function getCurrentUser(): Promise<AuthUser> {
  const user = await getAuthenticatedUser();
  const { data, error } = await supabase
    .from('profiles')
    .select('id, email, username')
    .eq('id', user.id)
    .single();
  if (error) {
    throw error;
  }
  return {
    id: data.id,
    email: data.email ?? user.email ?? '',
    username:
      data.username?.trim() ||
      (typeof user.user_metadata?.username === 'string'
        ? user.user_metadata.username.trim()
        : '') ||
      user.email?.split('@')[0] ||
      'Player',
  };
}

export async function updateCurrentUsername(username: string): Promise<AuthUser> {
  const normalizedUsername = username.trim();
  if (!normalizedUsername || normalizedUsername.length > 32) {
    throw new Error('Enter a username between 1 and 32 characters.');
  }

  const user = await getAuthenticatedUser();
  const { data, error } = await supabase
    .from('profiles')
    .update({
      username: normalizedUsername,
      updated_at: new Date().toISOString(),
    })
    .eq('id', user.id)
    .select('id, email, username')
    .single();
  if (error) {
    throw error;
  }
  return {
    id: data.id,
    email: data.email ?? user.email ?? '',
    username: data.username,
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
    result: row.result,
    playedAt: row.played_at,
  }));
}

export async function saveAiGameResult(
  board: ('X' | 'O' | null)[],
  winner: 'X' | 'O' | null
): Promise<{ id: string }> {
  const user = await getAuthenticatedUser();
  const expectedWinnerId = winner === 'X' ? user.id : null;
  console.info('[AI game save] RPC request context', {
    userId: user.id,
    winner,
    expectedWinnerId,
  });

  const { data, error } = await supabase.rpc('save_ai_game', {
    p_board: board,
    p_winner: winner,
  });

  if (error) {
    console.error('[AI game save] RPC error', {
      code: error.code,
      message: error.message,
      details: error.details,
      hint: error.hint,
    });
    throw error;
  }

  if (typeof data !== 'string' || !data) {
    throw new Error('Supabase did not return the saved game ID.');
  }
  return { id: data };
}
