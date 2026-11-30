-- Mock players (made-up week 12 data uses these ids). Run after schema.sql.
-- Safe to re-run.
insert into public.players (id, name, team, position) values
  ('p1', 'Josh Allen', 'BUF', 'QB'),
  ('p2', 'Jalen Hurts', 'PHI', 'QB'),
  ('p3', 'Bijan Robinson', 'ATL', 'RB'),
  ('p4', 'Jahmyr Gibbs', 'DET', 'RB'),
  ('p5', 'Jaylen Warren', 'PIT', 'RB'),
  ('p6', 'Rhamondre Stevenson', 'NE', 'RB'),
  ('p7', 'Ja''Marr Chase', 'CIN', 'WR'),
  ('p8', 'Amon-Ra St. Brown', 'DET', 'WR'),
  ('p9', 'Puka Nacua', 'LAR', 'WR'),
  ('p10', 'Garrett Wilson', 'NYJ', 'WR'),
  ('p11', 'Jaxon Smith-Njigba', 'SEA', 'WR'),
  ('p12', 'Trey McBride', 'ARI', 'TE'),
  ('p13', 'Sam LaPorta', 'DET', 'TE'),
  ('p14', 'Dalton Kincaid', 'BUF', 'TE'),
  ('p15', 'Christian McCaffrey', 'SF', 'RB'),
  ('p16', 'Derrick Henry', 'BAL', 'RB'),
  ('p17', 'CeeDee Lamb', 'DAL', 'WR'),
  ('p18', 'Lamar Jackson', 'BAL', 'QB'),
  ('p19', 'Travis Kelce', 'KC', 'TE'),
  ('p20', 'Brandon Aubrey', 'DAL', 'K'),
  ('p21', 'Harrison Butker', 'KC', 'K'),
  ('p22', 'Ravens D/ST', 'BAL', 'DST'),
  ('p23', 'Steelers D/ST', 'PIT', 'DST')
on conflict (id) do update set name = excluded.name, team = excluded.team, position = excluded.position;

-- Mock talking points for week 12 (only inserted if week 12 has none yet).
insert into public.talking_points (week, line, context)
select * from (values
  (12, 'Allen has thrown 2+ TDs in 4 straight games.', 'Drop it when someone doubts the Bills.'),
  (12, 'Chase''s target share has climbed three weeks in a row.', 'Good for any "is he back?" debate.'),
  (12, 'Carolina has given up the 3rd-most RB points this year.', 'Why everyone is starting their Falcons back.')
) as v(week, line, context)
where not exists (select 1 from public.talking_points where week = 12);
