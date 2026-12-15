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
   `Linking.createURL` when testing in Expo Go. Email changes use the existing
   `auth/login` callback and require email confirmation to be enabled in Supabase
   Auth; the current account email remains in use until the confirmation link is
   completed.
6. Apply
   `supabase/migrations/202612140001_delete_my_account.sql` to the project. It
   permits account deletion only for the signed-in user after a recent OTP
   authentication.
7. Configure the Supabase Auth Magic Link email template to display `{{ .Token }}`
   so account deletion sends a six-digit email code instead of a confirmation
   link.
8. In the app root, run `npx expo start`.

## Coin wallet setup

Apply
`supabase/migrations/202612090001_coin_wallet_setup.sql` to the existing
Supabase project after its current profile/auth schema is in place. The
migration adds one wallet per auth user and an append-only signup bonus record.
New auth users receive 100 coins from a database trigger; existing users are
not backfilled. Authenticated clients can read only their own wallet and
transactions, and cannot insert transactions or change balances directly.

For databases where the initial migration is already applied, apply
`supabase/migrations/202612090002_coin_transaction_reason.sql` next. It adds
and backfills the transaction `reason` column, then updates the signup trigger.

The pgTAP integration checks are in
`supabase/tests/202612090001_coin_wallet_setup.test.sql`. Run them with
`supabase test db` in a configured local Supabase project. This repository does
not include `supabase/config.toml` or the baseline migrations for its existing
auth/profile schema, so those must be available locally before the integration
test can run.

## Coin rewards and AI game reviews

After applying the wallet migrations above, apply
`supabase/migrations/202612090003_coin_rewards_and_game_reviews.sql` in the
Supabase SQL Editor. Do not edit or reapply the earlier migrations. This
forward-only migration preserves the existing signup trigger and does not
backfill existing accounts with signup coins.

If migration 003 is already applied, apply
`supabase/migrations/202612090004_fix_coin_rewards_builtin_expressions.sql`
as a forward-only fix. It corrects the PostgreSQL `LEAST`/`GREATEST`
expressions used by AI move evaluation and win-streak updates. Do not reapply
migration 003.

AI games now run through authenticated PostgreSQL RPCs: `start_ai_game` stores
the selected difficulty and `make_ai_game_move` validates each human move,
chooses the AI response, saves the completed game and awards its coins in one
transaction. The client does not submit a final result or a reward amount.
Easy, medium, and hard wins award 10, 20, and 40 coins; draws award 5; losses
award 0.

Completed online room rounds are rewarded by a database trigger, including
line wins, draws, and disconnect wins. Online wins, losses, and draws award
30, 5, and 10 coins per player. AI and online wins share one streak: the 3rd,
6th, 9th, etc. consecutive win adds 25 coins; any draw or loss resets the
streak. Room-round and game-event uniqueness constraints prevent duplicate
rewards when requests or updates are repeated.

AI review purchases cost 10/15/20 coins for easy/medium/hard games. The
database locks an unlock to the authenticated player and game, debits the
wallet once, and records the purchase atomically. Reviews are generated
locally from the stored chronological moves and Tic-Tac-Toe rules; no external
AI or LLM service is used. Games completed before this migration have no
stored difficulty or trustworthy move order, so their reviews are unavailable.

Existing accounts without a wallet receive a zero-balance wallet lazily when
they start an AI game or complete an online game. This does not grant them a
signup bonus; new accounts continue to receive exactly one 100-coin bonus
from the existing signup trigger. Wallet and ledger writes remain unavailable
to clients; clients can read only their own wallet, transactions, streak, and
review unlocks.

The reward and review integration checks are in
`supabase/tests/202612090003_coin_rewards_and_game_reviews.test.sql`. Run both
wallet and reward tests with `supabase test db` only after a local Supabase
project has the same existing auth/profile/games schema and the applied
migrations. This repository does not include those baseline migrations or a
`supabase/config.toml`; the SQL tests could not be run locally in this
workspace.

## Mystery Gift Box

After applying the wallet and coin reward migrations, including the multiplayer
migration, apply
`supabase/migrations/202612110001_mystery_gift_box.sql` to the Supabase project.
If that migration has already been applied, apply the forward-only fix
`supabase/migrations/202612110002_fix_mystery_gift_progress.sql` as well.
The profile screen uses its `get_mystery_gift_status` and `claim_mystery_gift`
RPCs to load and claim gifts. The migration's integration checks are in
`supabase/tests/202612110001_mystery_gift_box.test.sql`; run them with
`supabase test db` in a local project with the required baseline schema and
migrations.

## Match achievement rewards

After applying the wallet, multiplayer, coin reward, and Mystery Gift
migrations, apply
`supabase/migrations/202612120001_match_achievement_rewards.sql` to the Supabase
project. It adds per-user progress and claim records, the
`get_match_achievement_status` and `claim_match_achievement` RPCs, and an
append-only progress trigger over completed AI and Online reward events.
Clearly attributed completed AI games in existing game history are included
when the player has a wallet or opens Rewards Center, which lazily provisions
a zero-balance wallet if needed. Abandoned, cancelled, unfinished, and Pass &
Play matches are excluded.

The Rewards Center provides manually claimed milestones of 100 coins at 50
matches and 250 coins at 100 matches. The unique per-user milestone constraint
and atomic wallet/ledger transaction prevent repeat claims. Run
`supabase/tests/202612120001_match_achievement_rewards.test.sql` with
`supabase test db` after applying the migration in a local project with the
required baseline schema and earlier migrations.

The legacy server and Socket.IO dependency will only be removed after online
multiplayer has been verified on two devices.

The old custom-auth SQL file at
`supabase/migrations/202612070001_custom_auth.sql` is legacy and must not be
applied. Users must have an account in Supabase Auth (`auth.users`) to sign in;
custom-only accounts that exist solely in `public.app_users` are not
automatically transferred or deleted by this code.
