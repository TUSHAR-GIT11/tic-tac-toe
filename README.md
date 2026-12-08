# XO Arena

## Supabase authentication setup

The app uses Supabase Auth for signup, sign-in, password recovery, and session
persistence. Expo SecureStore persists native sessions. Profile, game history,
game stats, AI game results, and online multiplayer use Supabase. Multiplayer
rooms and moves are validated by database RPCs; private Realtime channels use
Broadcast for room updates and Presence for player connectivity. The legacy
Express + Socket.IO server is retained temporarily and is no longer used by the
app.

1. Use the existing Supabase project and its `auth.users`, `profiles`, `games`,
   and `game_players` data.
2. Apply
   `supabase/migrations/202612080001_supabase_multiplayer.sql` to that project
   using the Supabase SQL Editor. It creates multiplayer-specific tables and
   RPCs; it does not modify existing profile, authentication, or game-history
   records.
3. Configure Supabase Realtime to disallow public channels. The app subscribes
   only to private room topics, authorized by the migration's policies on
   `realtime.messages`.
4. Set the Expo app's `.env` values from `.env.example`:
   - `EXPO_PUBLIC_SUPABASE_URL`
   - `EXPO_PUBLIC_SUPABASE_ANON_KEY` (or the project's publishable key)
   The anon/publishable key is intended for client use. Never put a Supabase
   service-role key in the app.
5. In Supabase Dashboard → Authentication → URL Configuration, allow the
   app's `tictactoeapp://auth/login` and `tictactoeapp://auth/reset-password`
   redirect URLs. Also allow the Expo development redirect URL returned by
   `Linking.createURL` when testing in Expo Go.
6. In the app root, run `npx expo start`.

The legacy server and Socket.IO dependency will only be removed after online
multiplayer has been verified on two devices.

The old custom-auth SQL file at
`supabase/migrations/202612070001_custom_auth.sql` is legacy and must not be
applied. Users must have an account in Supabase Auth (`auth.users`) to sign in;
custom-only accounts that exist solely in `public.app_users` are not
automatically transferred or deleted by this code.
