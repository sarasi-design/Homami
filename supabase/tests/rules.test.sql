-- Homami's database rules, tried as pretend people on a throwaway local database.
-- Run with: npm run test:db (scripts/test-database.sh). Each check prints "✓ …"; the first one that fails stops the run.
--
--   Alice  has a pet, posts, and books a sitter
--   Bea    is in Alice's circle
--   Carl   is a stranger to everyone
--   Dani   is a pet sitter (a stranger to Alice), set up to be paid
--   a visitor who isn't logged in

\set ON_ERROR_STOP 1
set client_min_messages = notice;

-- Helpers ------------------------------------------------------------------------------------------
create schema test;
grant usage on schema test to anon, authenticated;

create function test.check(ok boolean, what text) returns void language plpgsql as $$
begin
  if ok is distinct from true then raise exception '✗ %', what; end if;
  raise notice '✓ %', what;
end $$;

-- True when the database refuses to do it
create function test.refused(statement text) returns boolean language plpgsql as $$
begin
  execute statement;
  return false;
exception when others then
  return true;
end $$;

-- How many rows a statement touched (a rule can quietly skip rows instead of refusing)
create function test.rows(statement text) returns int language plpgsql as $$
declare n int;
begin
  execute statement;
  get diagnostics n = row_count;
  return n;
end $$;

create function test.id(person text) returns uuid language sql immutable as $$
  select case person
    when 'alice' then 'a0000000-0000-0000-0000-00000000000a'
    when 'bea'   then 'b0000000-0000-0000-0000-00000000000b'
    when 'carl'  then 'c0000000-0000-0000-0000-00000000000c'
    when 'dani'  then 'd0000000-0000-0000-0000-00000000000d'
  end::uuid
$$;

-- Become someone: a member (logged in) or a visitor (no login)
create function test.login(person text) returns void language sql as $$
  select set_config('request.jwt.claim.sub', coalesce(test.id(person)::text, ''), false);
$$;
grant execute on all functions in schema test to anon, authenticated;

-- The pretend people ---------------------------------------------------------------------------------
insert into auth.users (id, email) values
  (test.id('alice'), 'alice@example.com'),
  (test.id('bea'), 'bea@example.com'),
  (test.id('carl'), 'carl@example.com'),
  (test.id('dani'), 'dani@example.com');
update public.profiles set first_name = initcap(split_part((select email from auth.users u where u.id = profiles.id), '@', 1));
select public.link_people(test.id('alice'), test.id('bea'));
insert into public.pets (owner_id, kind, name) values (test.id('alice'), 'dog', 'Luna');
insert into public.sitter_profiles (user_id, offers, daily_rate, overnight_rate, walk_rate, sitting_exchange)
  values (test.id('dani'), '{dog_walking}', 20, 25.50, 9.50, true);
insert into public.payment_profiles (user_id, card_last4, payouts_ready) values
  (test.id('alice'), '4242', false),
  (test.id('dani'), null, true);

select test.check((select count(*) = 4 from public.invite_codes where note = 'personal'), 'Signing up gives everyone their own invite code');

-- Profiles ------------------------------------------------------------------------------------------
set role authenticated;
select test.login('alice');
select test.check((select count(*) = 1 from public.profiles where id = test.id('bea')), 'Alice sees the profile of Bea (her circle)');
select test.check((select count(*) = 0 from public.profiles where id = test.id('carl')), 'Alice doesn’t see Carl’s profile (a stranger)');
select test.check((select count(*) = 1 from public.profiles where id = test.id('dani')), 'Alice sees Dani’s profile (pet sitters are visible to all members)');
select test.check(test.rows($$update public.profiles set first_name = 'Hacked' where id = test.id('bea')$$) = 0, 'Alice can’t change Bea’s profile');
select test.check(test.rows($$update public.profiles set city = 'Málaga' where id = test.id('alice')$$) = 1, 'Alice can change her own profile');

-- Pets ----------------------------------------------------------------------------------------------
select test.login('bea');
select test.check((select count(*) = 1 from public.pets where owner_id = test.id('alice')), 'Bea sees Alice’s pet (circle)');
select test.login('carl');
select test.check((select count(*) = 0 from public.pets where owner_id = test.id('alice')), 'Carl doesn’t see Alice’s pet');
select test.check(test.refused($$insert into public.pets (owner_id, kind, name) values (test.id('alice'), 'cat', 'Fake')$$), 'Carl can’t add a pet to Alice’s profile');
select test.check(test.rows($$delete from public.pets where owner_id = test.id('alice')$$) = 0, 'Carl can’t remove Alice’s pet');

-- Posts and post photos (script 16) -------------------------------------------------------------------
select test.login('alice');
select test.check(not test.refused($$insert into storage.objects (bucket_id, name) values ('post-photos', 'a0000000-0000-0000-0000-00000000000a/walk.jpg')$$), 'Alice can upload a post photo to her own folder');
select test.check(test.refused($$insert into storage.objects (bucket_id, name) values ('post-photos', 'b0000000-0000-0000-0000-00000000000b/fake.jpg')$$), 'Alice can’t upload into Bea’s folder');
select test.check(not test.refused($$insert into public.posts (body, photo_url) values ('Walk in the park', 'a0000000-0000-0000-0000-00000000000a/walk.jpg')$$), 'Alice can post with her own photo');
select test.check(test.refused($$insert into public.posts (body, photo_url) values ('x', 'b0000000-0000-0000-0000-00000000000b/fake.jpg')$$), 'Alice can’t post someone else’s photo');
select test.check(test.refused($$insert into public.posts (body, photo_url) values ('x', 'https://tracker.example/pixel.gif')$$), 'Alice can’t post a picture from another website');
select test.check(test.refused($$insert into public.posts (author_id, body) values (test.id('bea'), 'Pretending to be Bea')$$), 'Alice can’t post as Bea');

select test.login('bea');
select test.check((select count(*) = 1 from public.posts where author_id = test.id('alice')), 'Bea sees Alice’s post (circle)');
select test.check((select count(*) = 1 from storage.objects where bucket_id = 'post-photos'), 'Bea can open Alice’s post photo (circle)');
select test.login('carl');
select test.check((select count(*) = 0 from public.posts where author_id = test.id('alice')), 'Carl doesn’t see Alice’s post');
select test.check((select count(*) = 0 from storage.objects where bucket_id = 'post-photos'), 'Carl can’t open Alice’s post photo');
select test.check(test.rows($$delete from public.posts$$) = 0, 'Carl can’t delete Alice’s post');
select test.check(test.rows($$delete from storage.objects where bucket_id = 'post-photos'$$) = 0, 'Carl can’t delete Alice’s photo');

-- Chat ----------------------------------------------------------------------------------------------
select test.check(test.refused($$insert into public.messages (sender_id, recipient_id, body) values (test.id('carl'), test.id('alice'), 'Hi')$$), 'Carl can’t message Alice (not in her circle, not a sitter)');
select test.check(not test.refused($$insert into public.messages (sender_id, recipient_id, body) values (test.id('carl'), test.id('dani'), 'Are you free?')$$), 'Carl can message Dani (a pet sitter)');
select test.check(test.refused($$insert into public.messages (sender_id, recipient_id, body) values (test.id('alice'), test.id('dani'), 'Pretending to be Alice')$$), 'Carl can’t send a message as Alice');
select test.login('dani');
select test.check(not test.refused($$insert into public.messages (sender_id, recipient_id, body) values (test.id('dani'), test.id('carl'), 'Yes!')$$), 'Dani can answer Carl');
select test.login('bea');
select test.check((select count(*) = 0 from public.messages), 'Bea can’t read Carl and Dani’s chat');

-- Bookings and prices ----------------------------------------------------------------------------------
-- The database works out the price; the app shows the same sum beforehand (src/lib/bookings.test.ts).
select test.login('alice');
select test.check(
  (select total_cents = 6000 and quantity = 3 from public.request_booking(test.id('dani'), 'daily', current_date + 20, current_date + 22, null, null, null)),
  'Booking 3 days at 20 € costs 60 €');
select test.check(
  (select total_cents = 7650 and quantity = 3 from public.request_booking(test.id('dani'), 'overnight', current_date + 20, current_date + 23, null, null, null)),
  'Booking 3 nights at 25.50 € costs 76.50 €');
select test.check(
  (select total_cents = 1900 from public.request_booking(test.id('dani'), 'walk', current_date + 5, current_date + 5, 2, null, null)),
  'Booking 2 hours of dog walking at 9.50 € costs 19 €');
select test.check(test.rows($$update public.bookings set total_cents = 1$$) = 0, 'Alice can’t change the price of a booking');
select test.check(test.refused($$select public.request_booking(test.id('dani'), 'daily', current_date - 1, current_date, null, null, null)$$), 'Bookings can’t start in the past');
select test.check(test.refused($$select public.request_booking(test.id('alice'), 'daily', current_date + 1, current_date + 1, null, null, null)$$), 'Nobody can book themselves');
select test.check(test.refused($$select public.request_booking(test.id('dani'), 'daily', current_date + 1, current_date + 200, null, null, null)$$), 'A booking can’t be longer than 90 days');
select test.login('carl');
select test.check(test.refused($$select public.request_booking(test.id('dani'), 'daily', current_date + 1, current_date + 1, null, null, null)$$), 'Carl can’t book a paid service without a card');
select test.check((select count(*) = 0 from public.bookings), 'Carl doesn’t see Alice’s bookings');

-- Free bookings can't be accepted once their first day has passed (script 16)
reset role;
insert into public.bookings (id, owner_id, sitter_id, service, start_date, end_date, quantity) values
  ('e0000000-0000-0000-0000-000000000001', test.id('alice'), test.id('dani'), 'sitting_exchange', current_date - 3, current_date - 1, 3),
  ('e0000000-0000-0000-0000-000000000002', test.id('alice'), test.id('dani'), 'sitting_exchange', current_date + 3, current_date + 5, 3);
set role authenticated;
select test.login('dani');
select test.check((select status is null from public.accept_free_booking('e0000000-0000-0000-0000-000000000001')), 'A free booking can’t be accepted after its first day');
select test.check((select status = 'accepted' from public.accept_free_booking('e0000000-0000-0000-0000-000000000002')), 'A free booking can be accepted before its first day');
select test.login('carl');
select test.check(test.refused($$select public.cancel_booking_with_reason('e0000000-0000-0000-0000-000000000002', 'something_else', '')$$)
  or (select status from public.bookings where id = 'e0000000-0000-0000-0000-000000000002') is null, 'Carl can’t cancel someone else’s booking');

-- Reviewing pet sitters (script 16, sitter reviews) ------------------------------------------------------
-- Only after a real booking that was accepted and has reached its last day
select test.login('carl');
select test.check(test.refused($$select public.review_sitter(test.id('dani'), 5, true, 'Lovely')$$), 'Carl can’t review Dani without a booking');
select test.login('alice');
select test.check(test.refused($$select public.review_sitter(test.id('dani'), 5, true, 'Lovely')$$), 'Alice can’t review Dani before a booking has finished');
reset role;
-- Booked two weeks ago, so it doesn't count towards today's limit on booking requests
insert into public.bookings (id, owner_id, sitter_id, service, start_date, end_date, quantity, status, created_at) values
  ('e0000000-0000-0000-0000-000000000003', test.id('alice'), test.id('dani'), 'sitting_exchange', current_date - 6, current_date - 5, 2, 'accepted', now() - interval '14 days');
set role authenticated;
select test.login('alice');
select test.check(test.refused($$insert into public.sitter_reviews (sitter_id, author_id, rating, recommend) values (test.id('dani'), test.id('alice'), 5, true)$$), 'Reviews can’t be written straight into the table (only through the booking check)');
select test.check(test.refused($$select public.review_sitter(test.id('dani'), 7, true, null)$$), 'A review is 1 to 5 hearts');
select test.check((select rating = 4 from public.review_sitter(test.id('dani'), 4, true, 'Lovely with Luna')), 'Alice can review Dani once their booking has finished');
select test.check((select rating = 5 from public.review_sitter(test.id('dani'), 5, true, 'Lovely with Luna')), 'Reviewing again updates her review');
select test.check((select review_count = 1 and recommend_count = 1 from public.sitter_review_summaries(array[test.id('dani')])), 'One review per person: the numbers count people, not bookings');
select test.login('bea');
select test.check((select count(*) = 1 from public.sitter_reviews_for(test.id('dani')) where body = 'Lovely with Luna'), 'Bea reads Alice’s review (circle)');
select test.check((select known_recommenders->0->>'first_name' = 'Alice' from public.sitter_review_summaries(array[test.id('dani')])), 'Bea sees “Recommended by Alice”');
select test.login('carl');
select test.check((select review_count = 1 from public.sitter_review_summaries(array[test.id('dani')])), 'Carl sees how many reviews Dani has');
select test.check((select count(*) = 0 from public.sitter_reviews_for(test.id('dani'))), 'Carl can’t read who wrote it or what (a stranger to Alice)');
select test.check((select jsonb_array_length(known_recommenders) = 0 from public.sitter_review_summaries(array[test.id('dani')])), 'Carl isn’t told who recommends Dani');
select test.check(test.rows($$delete from public.sitter_reviews$$) = 0, 'Carl can’t delete Alice’s review');

-- Payment details ------------------------------------------------------------------------------------
select test.login('bea');
select test.check((select count(*) = 0 from public.payment_profiles), 'Bea can’t see anyone else’s payment details');
select test.check(test.refused($$insert into public.payment_profiles (user_id, payouts_ready) values (test.id('bea'), true)$$), 'Bea can’t mark herself as ready to be paid (only the payments function can)');

-- Joining a circle with an invite ---------------------------------------------------------------------
-- Alice shares her personal code with Carl (read here as the database owner: members only see their own codes)
reset role;
select code as alice_code from public.invite_codes where created_by = test.id('alice') and note = 'personal' limit 1 \gset
set role authenticated;
select test.login('carl');
select test.check((select count(*) = 0 from public.invite_codes where created_by = test.id('alice')), 'Carl can’t look up Alice’s invite codes');
select public.join_circle(:'alice_code');
select test.check(public.in_my_circle(test.id('alice')), 'Carl joins Alice’s circle with her invite code');
select test.check((select count(*) = 1 from public.posts where author_id = test.id('alice')), 'Now Carl sees Alice’s post');

-- Pet photos (script 17) ----------------------------------------------------------------------------
select test.login('alice');
select test.check(not test.refused($$insert into storage.objects (bucket_id, name) values ('pet-photos', 'a0000000-0000-0000-0000-00000000000a/luna.jpg')$$), 'Alice can upload a pet photo to her own folder');
select test.check(test.rows($$update public.pets set photo_url = 'a0000000-0000-0000-0000-00000000000a/luna.jpg' where name = 'Luna'$$) = 1, 'Alice can give Luna her photo');
select test.check(test.refused($$update public.pets set photo_url = 'b0000000-0000-0000-0000-00000000000b/x.jpg' where name = 'Luna'$$), 'Alice can’t give Luna someone else’s photo');
select test.check(test.refused($$insert into public.pets (kind, name, photo_url) values ('cat', 'Tom', 'https://tracker.example/pixel.gif')$$), 'A pet’s photo can’t come from another website');
select test.login('bea');
select test.check((select count(*) = 1 from storage.objects where bucket_id = 'pet-photos'), 'Bea can open Luna’s photo (circle)');
select test.login('dani');
select test.check((select count(*) = 0 from storage.objects where bucket_id = 'pet-photos'), 'Dani can’t open Luna’s photo (not in Alice’s circle)');

-- Limits against spam (script 17) ----------------------------------------------------------------------
select test.login('carl');
select test.check(
  (select bool_and(not test.refused(format($$insert into public.messages (sender_id, recipient_id, body) values (test.id('carl'), test.id('dani'), 'Hello %s')$$, n)))
     from generate_series(1, 19) n),
  'Carl can send 20 messages in a minute');
select test.check(test.refused($$insert into public.messages (sender_id, recipient_id, body) values (test.id('carl'), test.id('dani'), 'One too many')$$), 'The 21st message in a minute has to wait');
select test.login('dani');
select test.check(not test.refused($$insert into public.messages (sender_id, recipient_id, body) values (test.id('dani'), test.id('carl'), 'Slow down!')$$), 'Dani can still answer (the limit is per person)');

select test.login('alice');
select test.check(
  (select bool_and(not test.refused($$select public.request_booking(test.id('dani'), 'sitting_exchange', current_date + 30, current_date + 31, null, null, null)$$))
     from generate_series(1, 5)),
  'Alice can send 10 booking requests in a day');
select test.check(test.refused($$select public.request_booking(test.id('dani'), 'sitting_exchange', current_date + 30, current_date + 31, null, null, null)$$), 'The 11th booking request in a day has to wait');

-- Interest in coming-soon features (script 18) ---------------------------------------------------------
select test.login('carl');
select test.check(not test.refused($$insert into public.feature_interest (feature, place) values ('stay_for_care', 'book')$$), 'Carl’s interest in Stay in exchange for care is noted');
select test.check(test.refused($$insert into public.feature_interest (user_id, feature, place) values (test.id('alice'), 'stay_for_care', 'book')$$), 'Carl can’t note interest in Alice’s name');
select test.check(test.refused($$insert into public.feature_interest (feature, place) values ('something_else', 'book')$$), 'Only coming-soon features can be noted');
select test.check(test.refused($$select * from public.feature_interest$$), 'Members can’t read who is interested');
select test.check(
  (select bool_and(not test.refused($$insert into public.feature_interest (feature, place) values ('stay_for_care', 'sitter_setup')$$)) from generate_series(1, 49)),
  'Carl can tap it up to 50 times a day');
select test.check(test.refused($$insert into public.feature_interest (feature, place) values ('stay_for_care', 'care_request')$$), 'The 51st tap in a day isn’t counted');
reset role;
select test.check((select count(*) = 50 from public.feature_interest where user_id = test.id('carl')), 'Sara sees Carl’s 50 taps in Supabase');

-- The Homami team page (script 19) -------------------------------------------------------------------
set role authenticated;
select test.login('bea');
select test.check(not public.is_admin(), 'Bea isn’t on the Homami team');
select test.check(test.refused($$select public.admin_overview()$$), 'Bea can’t see the team numbers');
select test.check(test.refused($$select * from public.admin_members()$$), 'Bea can’t see everyone’s emails');
select test.check(test.refused($$select * from public.admin_interest()$$), 'Bea can’t see who tapped Stay in exchange for care');
select test.check(test.refused($$insert into public.admins (user_id) values (test.id('bea'))$$), 'Bea can’t add herself to the team');
reset role;
insert into public.admins (user_id) values (test.id('alice')) on conflict do nothing;
set role authenticated;
select test.login('alice');
select test.check(public.is_admin(), 'Alice, on the team, is told so');
select test.check((public.admin_overview() ->> 'members')::int >= 4, 'Alice sees how many members there are');
select test.check((public.admin_overview() ->> 'interest_people')::int = 1, 'Alice sees 1 person interested in Stay in exchange for care');
select test.check((select email = 'carl@example.com' and pet_count = 0 from public.admin_members() where first_name = 'Carl'), 'Alice sees Carl’s email');
select test.check((select count(*) = 50 from public.admin_interest() where first_name = 'Carl'), 'Alice sees Carl’s 50 taps');
select test.check(test.refused($$delete from public.admins$$), 'Not even the team can change the team from the app');
reset role;

-- Recommending pet sitters, and each sitter's link (script 20) ----------------------------------------------
-- By now Carl is in Alice's circle, and Alice has reviewed Dani saying she'd recommend her.
reset role;
select share_code as dani_code from public.sitter_profiles where user_id = test.id('dani') \gset
set role authenticated;
select test.check(length(:'dani_code') >= 6, 'Every pet sitter has their own link');
select test.login('alice');
select test.check(test.refused($$insert into public.sitter_recommendations (sitter_id, author_id) values (test.id('dani'), test.id('alice'))$$), 'Recommendations can’t be written straight into the table');
select test.check(test.refused($$select public.recommend_sitter(test.id('alice'), null, 'I am great')$$), 'Nobody can recommend themselves');
select test.check(test.refused($$select public.recommend_sitter(test.id('bea'), null, 'Lovely')$$), 'Only pet sitters can be recommended');
select test.check(test.refused($$select public.recommend_sitter(test.id('dani'), null, repeat('x', 301))$$), 'A note is at most 300 characters');
reset role;
insert into public.pets (owner_id, kind, name) values (test.id('bea'), 'cat', 'Milo');
set role authenticated;
select test.check(test.refused($$select public.recommend_sitter(test.id('dani'), array(select id from public.pets where name = 'Milo'), 'x')$$)
  or not exists (select 1 from public.pets where name = 'Milo'), 'Alice can’t pick Bea’s pet');
select test.check((select note = 'Wonderful for three weeks' from public.recommend_sitter(test.id('dani'), array(select id from public.pets where name = 'Luna'), 'Wonderful for three weeks')),
  'Alice recommends Dani, with Luna and a note');
select test.check((select note = 'Wonderful for three weeks in August' from public.recommend_sitter(test.id('dani'), array(select id from public.pets where name = 'Luna'), 'Wonderful for three weeks in August')),
  'Recommending again changes her recommendation');
select test.check((select count(*) = 1 from public.sitter_recommendations where author_id = test.id('alice')), 'One recommendation per person per sitter');
select test.check((select recommend_count = 1 from public.sitter_review_summaries(array[test.id('dani')])), 'Alice’s review and recommendation count as one person');
select test.login('carl');
select test.check(not test.refused($$select public.recommend_sitter(test.id('dani'), null, null)$$), 'Carl can recommend Dani without a booking');
select test.check((select recommend_count = 2 from public.sitter_review_summaries(array[test.id('dani')])), 'Dani is recommended by 2 people');
select test.check(test.rows($$delete from public.sitter_recommendations where author_id = test.id('alice')$$) = 0, 'Carl can’t take back Alice’s recommendation');
select test.login('bea');
select test.check((select closeness = 1 and pet_names = array['Luna'] from public.sitter_recommendations_for(test.id('dani')) where first_name = 'Alice'),
  'Bea sees Alice’s recommendation, with Luna, marked as in her circle');
select test.login('dani');
select test.check((select count(*) = 2 from public.sitter_recommendations_for(test.id('dani'))), 'Dani sees who recommended her');
-- Asked to recommend the sitter you invited
reset role;
update public.profiles set invited_by = test.id('bea') where id = test.id('dani');
set role authenticated;
select test.login('bea');
select test.check((select count(*) = 1 from public.sitters_to_recommend() where first_name = 'Dani'), 'Bea, who invited Dani, is asked to recommend her');
select public.recommend_sitter(test.id('dani'), null, 'My sitter for years');
select test.check((select count(*) = 0 from public.sitters_to_recommend()), 'Once she has, she isn’t asked again');
select test.check(test.rows($$delete from public.sitter_recommendations where author_id = test.id('bea')$$) = 1, 'Bea can take back her recommendation');
select test.login('alice');
select test.check((select count(*) = 0 from public.sitters_to_recommend()), 'Alice isn’t asked about sitters she didn’t invite');
reset role;

-- A sitter's public page, through their link (script 20)
set role anon;
select test.login('visitor');
select test.check((public.public_sitter_page(:'dani_code') ->> 'first_name') = 'Dani', 'A visitor with Dani’s link sees her page');
select test.check(jsonb_array_length(public.public_sitter_page(:'dani_code') -> 'recommendations') = 2, 'A visitor sees Dani’s recommendations');
select test.check(public.public_sitter_page(:'dani_code')::text not like '%Luna%', 'The public page never shows anyone’s pets');
select test.check(public.public_sitter_page(:'dani_code')::text not like '%@%', 'The public page never shows email addresses');
select test.check(not (public.public_sitter_page(:'dani_code') ?| array['pets', 'posts', 'reviews', 'email']), 'The public page has no pets, posts or reviews');
select test.check(public.public_sitter_page('nothing123') is null, 'A wrong link shows nothing');
select test.check(test.refused($$select * from public.sitter_recommendations_for(test.id('dani'))$$), 'A visitor can’t use the members’ list of recommendations');
select test.check(test.refused($$select public.recommend_sitter(test.id('dani'), null, 'Fake')$$), 'A visitor can’t recommend anyone');
select test.check(test.refused($$select * from public.sitter_recommendations$$), 'A visitor can’t read the recommendations table');
reset role;

-- Sitters near you (script 21) ----------------------------------------------------------------------------
set role authenticated;
select test.login('alice');
select public.set_my_location(36.72134, -4.42149);
select test.check((select lat = 36.72 and lng = -4.42 from public.member_locations where user_id = test.id('alice')), 'Alice’s location is saved rounded to about 1 km, never exact');
select test.check(test.refused($$insert into public.member_locations (user_id, lat, lng) values (test.id('alice'), 36.721341, -4.421)$$), 'Nobody can save a location without rounding it');
select test.check(test.refused($$select public.set_my_location(120, 0)$$), 'A location that doesn’t exist is refused');
select test.login('dani');
select public.set_my_location(36.731, -4.409);
select test.check((select count(*) = 0 from public.sitters_near_me() where sitter_id = test.id('dani')), 'Dani doesn’t see herself on the map');
select test.login('bea');
select test.check((select count(*) = 0 from public.member_locations), 'Bea can’t see anyone else’s location');
select test.check((select distance_km is null and not near from public.sitters_near_me() where sitter_id = test.id('dani')), 'Without her own location, Bea sees Dani on the map but no distance');
select test.check((select count(*) = 0 from public.sitters_near_me() where sitter_id = test.id('alice')), 'Alice isn’t a pet sitter, so she is never on the map');
select test.login('alice');
select test.check((select distance_km between 1 and 3 and near from public.sitters_near_me() where sitter_id = test.id('dani')), 'Alice sees Dani about 1–3 km away, near her');
select test.check((select lat = 36.73 and lng = -4.41 from public.sitters_near_me() where sitter_id = test.id('dani')), 'Dani shows at her rough spot only');
select public.set_my_location(41.39, 2.17);
select test.check((select distance_km > 500 and not near from public.sitters_near_me() where sitter_id = test.id('dani')), 'From Barcelona, Dani in Málaga isn’t near');
delete from public.member_locations;
select test.check((select count(*) = 0 from public.member_locations), 'Alice can remove her location');
select public.set_my_location(36.72, -4.42);
reset role;
set role anon;
select test.login('visitor');
select test.check(test.refused($$select * from public.sitters_near_me()$$), 'A visitor can’t see the map');
select test.check(test.refused($$select * from public.member_locations$$), 'A visitor can’t read anyone’s location');
select test.check(test.refused($$select public.set_my_location(36.72, -4.42)$$), 'A visitor can’t save a location');
reset role;

-- Visitors who aren't logged in (script 16) ---------------------------------------------------------------
reset role;
set role anon;
select test.login('visitor');
select test.check(public.is_invite_code_valid('WELCOME-HOMAMI') is not null, 'A visitor can check an invitation code (needed to sign up)');
select test.check(test.refused($$select * from public.invite_owner('WELCOME-HOMAMI')$$), 'A visitor can’t see who an invite code belongs to');
select test.check(test.refused($$select * from public.my_circle()$$), 'A visitor can’t use members-only actions');
select test.check(test.refused($$select public.request_booking(test.id('dani'), 'daily', current_date + 1, current_date + 1, null, null, null)$$), 'A visitor can’t book');
select test.check((select count(*) = 0 from public.profiles), 'A visitor can’t see any profiles');
select test.check((select count(*) = 0 from public.posts), 'A visitor can’t see any posts');
select test.check(test.refused($$select * from public.sitter_review_summaries(array[test.id('dani')])$$), 'A visitor can’t see reviews (script 17)');
select test.check(test.refused($$insert into public.feature_interest (feature, place) values ('stay_for_care', 'book')$$), 'A visitor can’t note interest (script 18)');
select test.check(test.refused($$select public.admin_overview()$$), 'A visitor can’t see the team page (script 19)');
reset role;

-- Founding sitters from the landing (script 22) --------------------------------------------------------------
-- Sign-ups arrive with the landing's details, like Supabase stores them
insert into auth.users (id, email, raw_user_meta_data) values
  ('e0000000-0000-0000-0000-00000000000e', 'eva@example.com',
   '{"first_name": "Eva", "last_name": "Ortega", "province": "Málaga", "sitter": true, "founding": true, "source": "landing"}');
select test.check((select founding and founding_province = 'Málaga' and province = 'Málaga' and wants = 'offer' and first_name = 'Eva' and signed_up_from = 'landing'
                   from public.profiles where id = 'e0000000-0000-0000-0000-00000000000e'), 'A sitter from the landing gets a founding place in her province');
select test.check((select last_name = 'Ortega' from public.member_private where user_id = 'e0000000-0000-0000-0000-00000000000e'), 'Her last name is kept apart');
insert into auth.users (id, email, raw_user_meta_data) values
  ('f0000000-0000-0000-0000-00000000000f', 'fede@example.com', '{"first_name": "Fede"}');
select test.check((select not founding and signed_up_from = 'app' from public.profiles where id = 'f0000000-0000-0000-0000-00000000000f'), 'Signing up in the app without a code works, and isn’t a founding place');
select test.check(test.refused($$insert into auth.users (id, email, raw_user_meta_data) values (gen_random_uuid(), 'typo@example.com', '{"invite_code": "NOPE-NOPE"}')$$), 'A filled-in code that doesn’t work still stops the sign-up');
insert into auth.users (id, email, raw_user_meta_data) values
  (gen_random_uuid(), 'nowhere@example.com', '{"province": "Atlantis", "sitter": true, "founding": true, "source": "landing"}');
select test.check((select province is null and not founding from public.profiles p join auth.users u on u.id = p.id where u.email = 'nowhere@example.com'), 'An unknown province isn’t saved and gets no founding place');
-- Fill Sevilla: 50 places, then the 51st is stopped
insert into auth.users (id, email, raw_user_meta_data)
  select gen_random_uuid(), 'sevilla' || n || '@example.com', '{"province": "Sevilla", "sitter": true, "founding": true, "source": "landing"}'
  from generate_series(1, 50) n;
select test.check((select count(*) = 50 from public.profiles where founding and founding_province = 'Sevilla'), '50 founding sitters in a province');
select test.check(not public.founding_place_free('Sevilla') and public.founding_place_free('Málaga'), 'The landing can tell a full province from one with places');
select test.check(test.refused($$insert into auth.users (id, email, raw_user_meta_data) values (gen_random_uuid(), 'late@example.com', '{"province": "Sevilla", "sitter": true, "founding": true, "source": "landing"}')$$), 'The 51st founding sitter in a province is stopped (FOUNDING_FULL)');
insert into auth.users (id, email, raw_user_meta_data) values
  (gen_random_uuid(), 'late@example.com', '{"province": "Sevilla", "sitter": true, "source": "landing"}');
select test.check((select not founding and province = 'Sevilla' and wants = 'offer' from public.profiles p join auth.users u on u.id = p.id where u.email = 'late@example.com'), '…and signs up again as a sitter without the offer');
-- What members can and can't do with it
update public.member_private set last_name = 'Ortega' where user_id = 'e0000000-0000-0000-0000-00000000000e';
select public.link_people(test.id('alice'), 'e0000000-0000-0000-0000-00000000000e');
set role authenticated;
select set_config('request.jwt.claim.sub', 'e0000000-0000-0000-0000-00000000000e', false);
update public.profiles set founding = false, founding_province = 'Madrid', signed_up_from = 'app', province = 'Cádiz' where id = 'e0000000-0000-0000-0000-00000000000e';
reset role;
select test.check((select founding and founding_province = 'Málaga' and signed_up_from = 'landing' and province = 'Cádiz' from public.profiles where id = 'e0000000-0000-0000-0000-00000000000e'),
                  'A founding sitter can move province but can’t change her founding place or where she signed up');
set role authenticated;
select set_config('request.jwt.claim.sub', 'f0000000-0000-0000-0000-00000000000f', false);
select test.check(test.rows($$update public.profiles set founding = true where id = 'f0000000-0000-0000-0000-00000000000f'$$) >= 0
                  and not (select founding from public.profiles where id = 'f0000000-0000-0000-0000-00000000000f'), 'Nobody can make themselves a founding sitter');
select test.login('alice');
select test.check((select count(*) = 0 from public.member_private where user_id = 'e0000000-0000-0000-0000-00000000000e'), 'Alice can’t see Eva’s last name, even in her circle');
select test.check(test.refused($$insert into public.member_private (user_id, last_name) values (test.id('alice'), 'X')$$), 'Members can’t add private details by hand');
select test.login('carl');
select test.check(test.refused($$select * from public.admin_provinces()$$) and test.refused($$select * from public.admin_member_details()$$), 'Only the team sees founding sitters per province and last names');
select test.login('alice');
reset role;
set role anon;
select test.login('visitor');
select test.check(public.founding_place_free('Málaga') is not null, 'A visitor (the landing) can ask whether a province has founding places');
select test.check(test.refused($$select * from public.member_private$$), 'A visitor can’t read last names');
reset role;
set role authenticated;
select test.login('alice');   -- Alice is on the team (script 19 above)
select test.check((select founding = 50 from public.admin_provinces() where province = 'Sevilla'), 'The team page counts founding sitters per province');
select test.check((select last_name = 'Ortega' from public.admin_member_details() where id = 'e0000000-0000-0000-0000-00000000000e'), 'The team page shows last names');
reset role;

select test.check(true, 'All database rules checked');
