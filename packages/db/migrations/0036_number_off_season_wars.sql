-- One-off correction of hand-typed numbers. The first wars recorded in the off season after 71 are
-- the fourth and fifth of the game's calendar (Wednesday 23 and Friday 25 December 2026). Only
-- seasons whose war 1 was recorded on the 23rd are touched; nothing is deleted.
DO $$
DECLARE
  affected integer[];
BEGIN
  SELECT coalesce(array_agg(s.id), '{}') INTO affected
  FROM seasons s
  JOIN wars w ON w.season_id = s.id AND w.number = 1
  WHERE s.kind = 'off_season' AND s.number = 71
    AND (w.created_at AT TIME ZONE 'Europe/Rome')::date = DATE '2026-12-23';

  -- Through a free range, so that a number is never taken twice on the way.
  UPDATE wars SET number = number + 103 WHERE season_id = ANY (affected);
  UPDATE wars SET number = number - 100 WHERE season_id = ANY (affected);
END $$;
