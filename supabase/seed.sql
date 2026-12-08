-- Reference data and the first workshop session. Safe to run once after the migrations.

insert into public.feature_catalogue (code, name, coin_cost, sort_order) values
  ('F01', 'Classroom finder', 20, 1),
  ('F02', 'Notes sharing', 15, 2),
  ('F03', 'College event calendar', 15, 3),
  ('F04', 'Canteen menu', 10, 4),
  ('F05', 'Lost and found', 10, 5),
  ('F06', 'Assignment reminders', 15, 6),
  ('F07', 'Project partner finder', 20, 7),
  ('F08', 'College announcements', 15, 8);

-- Surprise events live only in the database so students cannot read them in advance.
-- Options are deliberately unranked: any of them can earn full marks if well argued.
insert into public.surprise_events (code, title, scenario, response_options, sort_order) values
('E01', 'The college refuses to share student information',
 'Two weeks before launch, college management denies CampusMate access to student lists, roll numbers and timetable data because of privacy concerns.',
 '["Let students sign up themselves and pick their own courses","Delay the launch until the college agrees","Launch a public version with no personal data while negotiating","Narrow the product to features that need no college data"]', 1),
('E02', 'Students find the app confusing',
 'Beta testers say the home screen has too many buttons. Many first-year students close the app within a minute.',
 '["Test with a few students and remove clutter","Add a step-by-step tutorial","Show a different home screen for each year","Keep the design and wait for students to get used to it"]', 2),
('E03', 'The canteen refuses to update its menu',
 'Canteen staff say they are too busy to enter the daily menu or item availability into CampusMate.',
 '["Remove or postpone the canteen feature","Ask students to upload a photo of the menu board","Show only the fixed items that rarely change","Pay a student volunteer to update it"]', 3),
('E04', 'Only one day remains before launch',
 'Orientation Day has moved up. You have 24 hours, and only two of your features are fully working.',
 '["Launch only the working features","Launch the working features and mark the rest Coming Soon","Launch everything, bugs included","Skip Orientation Day and launch later"]', 4),
('E05', 'Students download the app but do not use it',
 'There were 3,000 downloads in week one, but 78% of students never opened CampusMate a second time.',
 '["Talk to students who stopped using it","Add reminders that give a reason to return","Partner with student clubs to bring activity into the app","Promote the app more to get new downloads"]', 5),
('E06', 'A competing application launches',
 'A rival student team launches UniBuddy with an attractive design and free pizza coupons. It gets 800 sign-ups in two days.',
 '["Focus on solving your main problem better than they do","Match their features","Run your own offers","Serve a group of students they ignore"]', 6),
('E07', 'Students demand a new feature',
 'A campus post asking for an anonymous confession feed inside CampusMate gets 400 votes overnight. It would take three weeks and need moderation.',
 '["Decline and explain why","Add it to a later version","Run a poll to understand the real need","Build it now"]', 7),
('E08', 'College management requests a major change',
 'The college will promote CampusMate only if every note and event is approved by a faculty member before it appears.',
 '["Negotiate a lighter approval process","Build the full approval workflow before launch","Launch without college support","Apply approval only to official announcements"]', 8);

select public.create_workshop_session();
