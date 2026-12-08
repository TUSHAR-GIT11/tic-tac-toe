BEGIN;

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.profiles FROM PUBLIC, anon, authenticated;
GRANT SELECT, UPDATE ON TABLE public.profiles TO authenticated;

DROP POLICY IF EXISTS "Users can view own profile" ON public.profiles;
CREATE POLICY "Users can view own profile"
  ON public.profiles
  FOR SELECT
  TO authenticated
  USING ((SELECT auth.uid()) = id);

DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;
CREATE POLICY "Users can update own profile"
  ON public.profiles
  FOR UPDATE
  TO authenticated
  USING ((SELECT auth.uid()) = id)
  WITH CHECK ((SELECT auth.uid()) = id);

CREATE OR REPLACE FUNCTION public.get_my_game_history()
RETURNS TABLE (
  id uuid,
  opponent text,
  opponent_type text,
  game_mode text,
  result text,
  played_at timestamptz
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $function$
  SELECT
    game.id,
    other_player.player_name,
    other_player.player_type,
    game.game_mode,
    my_player.result,
    game.played_at
  FROM public.game_players AS my_player
  JOIN public.games AS game ON game.id = my_player.game_id
  LEFT JOIN LATERAL (
    SELECT player.player_name, player.player_type
    FROM public.game_players AS player
    WHERE player.game_id = my_player.game_id
      AND player.id <> my_player.id
    ORDER BY player.created_at
    LIMIT 1
  ) AS other_player ON true
  WHERE my_player.user_id = (SELECT auth.uid())
    AND game.status = 'completed'
  ORDER BY game.played_at DESC;
$function$;

REVOKE ALL ON FUNCTION public.get_my_game_history() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.get_my_game_history() TO authenticated;

COMMIT;
