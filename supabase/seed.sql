-- =============================================================================
-- KAAM-SETU Seed Data
-- 42 Indicative City-Wise Wage Benchmarks (6 cities x 7 trades)
-- 3 Demo Customers, 20 Realistic Workers (Pune, Mumbai, Nagpur, Delhi, Bengaluru, Lucknow)
-- 8 Sample Jobs, Applications, Confirmed Completions & Reviews
-- =============================================================================

-- 1. Indicative City-Wise Fair Wage Benchmarks (clearly labelled demo reference)
insert into public.city_wage_benchmarks (city, trade, indicative_min_daily_inr, indicative_fair_daily_inr, indicative_skilled_daily_inr) values
  ('Pune', 'mason', 750, 950, 1250),
  ('Pune', 'carpenter', 800, 1000, 1350),
  ('Pune', 'electrician', 750, 950, 1300),
  ('Pune', 'plumber', 750, 950, 1250),
  ('Pune', 'painter', 650, 850, 1100),
  ('Pune', 'welder', 800, 1050, 1400),
  ('Pune', 'labourer', 550, 680, 820),

  ('Mumbai', 'mason', 900, 1150, 1500),
  ('Mumbai', 'carpenter', 950, 1200, 1550),
  ('Mumbai', 'electrician', 900, 1150, 1500),
  ('Mumbai', 'plumber', 880, 1100, 1450),
  ('Mumbai', 'painter', 780, 980, 1300),
  ('Mumbai', 'welder', 920, 1200, 1550),
  ('Mumbai', 'labourer', 650, 800, 950),

  ('Nagpur', 'mason', 650, 820, 1050),
  ('Nagpur', 'carpenter', 680, 850, 1100),
  ('Nagpur', 'electrician', 650, 850, 1100),
  ('Nagpur', 'plumber', 650, 820, 1050),
  ('Nagpur', 'painter', 580, 740, 950),
  ('Nagpur', 'welder', 700, 900, 1180),
  ('Nagpur', 'labourer', 480, 580, 700),

  ('Delhi', 'mason', 850, 1050, 1400),
  ('Delhi', 'carpenter', 880, 1100, 1450),
  ('Delhi', 'electrician', 850, 1080, 1420),
  ('Delhi', 'plumber', 820, 1050, 1380),
  ('Delhi', 'painter', 720, 920, 1200),
  ('Delhi', 'welder', 850, 1120, 1450),
  ('Delhi', 'labourer', 620, 750, 900),

  ('Bengaluru', 'mason', 850, 1080, 1400),
  ('Bengaluru', 'carpenter', 900, 1150, 1500),
  ('Bengaluru', 'electrician', 850, 1100, 1450),
  ('Bengaluru', 'plumber', 850, 1080, 1400),
  ('Bengaluru', 'painter', 740, 950, 1250),
  ('Bengaluru', 'welder', 880, 1150, 1480),
  ('Bengaluru', 'labourer', 600, 740, 880),

  ('Lucknow', 'mason', 620, 780, 1000),
  ('Lucknow', 'carpenter', 650, 820, 1050),
  ('Lucknow', 'electrician', 620, 800, 1050),
  ('Lucknow', 'plumber', 600, 780, 1000),
  ('Lucknow', 'painter', 550, 700, 900),
  ('Lucknow', 'welder', 650, 850, 1120),
  ('Lucknow', 'labourer', 450, 550, 680)
on conflict (city, trade) do nothing;

-- 2. Demo Auth Users (3 Customers + 20 Workers)
insert into auth.users (id, aud, role, email, phone, encrypted_password, email_confirmed_at, phone_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at)
values
  ('10000000-0000-4000-8000-000000000001', 'authenticated', 'authenticated', 'ananya.deshmukh@demo.kaamsetu.in', '+919822000001', '', now(), now(), '{"provider":"phone"}', '{"role":"customer"}', now(), now()),
  ('10000000-0000-4000-8000-000000000002', 'authenticated', 'authenticated', 'vikram.mehta@demo.kaamsetu.in', '+919820000002', '', now(), now(), '{"provider":"phone"}', '{"role":"customer"}', now(), now()),
  ('10000000-0000-4000-8000-000000000003', 'authenticated', 'authenticated', 'priya.nair@demo.kaamsetu.in', '+919880000003', '', now(), now(), '{"provider":"phone"}', '{"role":"customer"}', now(), now()),

  ('20000000-0000-4000-8000-000000000001', 'authenticated', 'authenticated', 'ramesh.kamble@demo.kaamsetu.in', '+919822100001', '', now(), now(), '{"provider":"phone"}', '{"role":"worker"}', now(), now()),
  ('20000000-0000-4000-8000-000000000002', 'authenticated', 'authenticated', 'sunil.pawar@demo.kaamsetu.in', '+919822100002', '', now(), now(), '{"provider":"phone"}', '{"role":"worker"}', now(), now()),
  ('20000000-0000-4000-8000-000000000003', 'authenticated', 'authenticated', 'irfan.shaikh@demo.kaamsetu.in', '+919822100003', '', now(), now(), '{"provider":"phone"}', '{"role":"worker"}', now(), now()),
  ('20000000-0000-4000-8000-000000000004', 'authenticated', 'authenticated', 'prakash.jadhav@demo.kaamsetu.in', '+919822100004', '', now(), now(), '{"provider":"phone"}', '{"role":"worker"}', now(), now()),
  ('20000000-0000-4000-8000-000000000005', 'authenticated', 'authenticated', 'lakshmi.shinde@demo.kaamsetu.in', '+919822100005', '', now(), now(), '{"provider":"phone"}', '{"role":"worker"}', now(), now()),
  ('20000000-0000-4000-8000-000000000006', 'authenticated', 'authenticated', 'mahesh.sawant@demo.kaamsetu.in', '+919820100006', '', now(), now(), '{"provider":"phone"}', '{"role":"worker"}', now(), now()),
  ('20000000-0000-4000-8000-000000000007', 'authenticated', 'authenticated', 'raju.vishwakarma@demo.kaamsetu.in', '+919820100007', '', now(), now(), '{"provider":"phone"}', '{"role":"worker"}', now(), now()),
  ('20000000-0000-4000-8000-000000000008', 'authenticated', 'authenticated', 'santosh.yadav@demo.kaamsetu.in', '+919820100008', '', now(), now(), '{"provider":"phone"}', '{"role":"worker"}', now(), now()),
  ('20000000-0000-4000-8000-000000000009', 'authenticated', 'authenticated', 'deepak.chavan@demo.kaamsetu.in', '+919820100009', '', now(), now(), '{"provider":"phone"}', '{"role":"worker"}', now(), now()),
  ('20000000-0000-4000-8000-000000000010', 'authenticated', 'authenticated', 'ashok.meshram@demo.kaamsetu.in', '+919823100010', '', now(), now(), '{"provider":"phone"}', '{"role":"worker"}', now(), now()),
  ('20000000-0000-4000-8000-000000000011', 'authenticated', 'authenticated', 'ganesh.raut@demo.kaamsetu.in', '+919823100011', '', now(), now(), '{"provider":"phone"}', '{"role":"worker"}', now(), now()),
  ('20000000-0000-4000-8000-000000000012', 'authenticated', 'authenticated', 'rekha.borkar@demo.kaamsetu.in', '+919823100012', '', now(), now(), '{"provider":"phone"}', '{"role":"worker"}', now(), now()),
  ('20000000-0000-4000-8000-000000000013', 'authenticated', 'authenticated', 'harish.sharma@demo.kaamsetu.in', '+919811100013', '', now(), now(), '{"provider":"phone"}', '{"role":"worker"}', now(), now()),
  ('20000000-0000-4000-8000-000000000014', 'authenticated', 'authenticated', 'salim.khan@demo.kaamsetu.in', '+919811100014', '', now(), now(), '{"provider":"phone"}', '{"role":"worker"}', now(), now()),
  ('20000000-0000-4000-8000-000000000015', 'authenticated', 'authenticated', 'mukesh.verma@demo.kaamsetu.in', '+919811100015', '', now(), now(), '{"provider":"phone"}', '{"role":"worker"}', now(), now()),
  ('20000000-0000-4000-8000-000000000016', 'authenticated', 'authenticated', 'manjunath.gowda@demo.kaamsetu.in', '+919880100016', '', now(), now(), '{"provider":"phone"}', '{"role":"worker"}', now(), now()),
  ('20000000-0000-4000-8000-000000000017', 'authenticated', 'authenticated', 'karthik.naidu@demo.kaamsetu.in', '+919880100017', '', now(), now(), '{"provider":"phone"}', '{"role":"worker"}', now(), now()),
  ('20000000-0000-4000-8000-000000000018', 'authenticated', 'authenticated', 'shankar.reddy@demo.kaamsetu.in', '+919880100018', '', now(), now(), '{"provider":"phone"}', '{"role":"worker"}', now(), now()),
  ('20000000-0000-4000-8000-000000000019', 'authenticated', 'authenticated', 'ramprakash.tiwari@demo.kaamsetu.in', '+919839100019', '', now(), now(), '{"provider":"phone"}', '{"role":"worker"}', now(), now()),
  ('20000000-0000-4000-8000-000000000020', 'authenticated', 'authenticated', 'naeem.ansari@demo.kaamsetu.in', '+919839100020', '', now(), now(), '{"provider":"phone"}', '{"role":"worker"}', now(), now())
on conflict (id) do nothing;

-- 3. Profiles
insert into public.profiles (id, role, full_name, preferred_locale, dpdp_consent_at) values
  ('10000000-0000-4000-8000-000000000001', 'customer', 'Ananya Deshmukh (Site Owner)', 'mr', now()),
  ('10000000-0000-4000-8000-000000000002', 'customer', 'Vikram Mehta (Mehta Infra)', 'en', now()),
  ('10000000-0000-4000-8000-000000000003', 'customer', 'Priya Nair (Home Renovations)', 'en', now()),

  ('20000000-0000-4000-8000-000000000001', 'worker', 'Ramesh Kamble', 'mr', now()),
  ('20000000-0000-4000-8000-000000000002', 'worker', 'Sunil Pawar', 'mr', now()),
  ('20000000-0000-4000-8000-000000000003', 'worker', 'Irfan Shaikh', 'hi', now()),
  ('20000000-0000-4000-8000-000000000004', 'worker', 'Prakash Jadhav', 'mr', now()),
  ('20000000-0000-4000-8000-000000000005', 'worker', 'Lakshmi Shinde', 'mr', now()),
  ('20000000-0000-4000-8000-000000000006', 'worker', 'Mahesh Sawant', 'mr', now()),
  ('20000000-0000-4000-8000-000000000007', 'worker', 'Raju Vishwakarma', 'hi', now()),
  ('20000000-0000-4000-8000-000000000008', 'worker', 'Santosh Yadav', 'hi', now()),
  ('20000000-0000-4000-8000-000000000009', 'worker', 'Deepak Chavan', 'mr', now()),
  ('20000000-0000-4000-8000-000000000010', 'worker', 'Ashok Meshram', 'mr', now()),
  ('20000000-0000-4000-8000-000000000011', 'worker', 'Ganesh Raut', 'mr', now()),
  ('20000000-0000-4000-8000-000000000012', 'worker', 'Rekha Borkar', 'hi', now()),
  ('20000000-0000-4000-8000-000000000013', 'worker', 'Harish Sharma', 'hi', now()),
  ('20000000-0000-4000-8000-000000000014', 'worker', 'Salim Khan', 'hi', now()),
  ('20000000-0000-4000-8000-000000000015', 'worker', 'Mukesh Verma', 'hi', now()),
  ('20000000-0000-4000-8000-000000000016', 'worker', 'Manjunath Gowda', 'en', now()),
  ('20000000-0000-4000-8000-000000000017', 'worker', 'Karthik Naidu', 'en', now()),
  ('20000000-0000-4000-8000-000000000018', 'worker', 'Shankar Reddy', 'en', now()),
  ('20000000-0000-4000-8000-000000000019', 'worker', 'Ramprakash Tiwari', 'hi', now()),
  ('20000000-0000-4000-8000-000000000020', 'worker', 'Naeem Ansari', 'hi', now())
on conflict (id) do nothing;

-- 4. Private Contacts
insert into public.private_contacts (profile_id, phone_e164, ekyc_status, ekyc_last4, ekyc_verified_at) values
  ('10000000-0000-4000-8000-000000000001', '+919822000001', 'verified_simulated', '4101', now()),
  ('10000000-0000-4000-8000-000000000002', '+919820000002', 'verified_simulated', '4102', now()),
  ('10000000-0000-4000-8000-000000000003', '+919880000003', 'verified_simulated', '4103', now()),
  ('20000000-0000-4000-8000-000000000001', '+919822100001', 'verified_simulated', '8812', now()),
  ('20000000-0000-4000-8000-000000000002', '+919822100002', 'verified_simulated', '3409', now()),
  ('20000000-0000-4000-8000-000000000003', '+919822100003', 'verified_simulated', '7741', now()),
  ('20000000-0000-4000-8000-000000000004', '+919822100004', 'unverified', null, null),
  ('20000000-0000-4000-8000-000000000005', '+919822100005', 'verified_simulated', '1920', now()),
  ('20000000-0000-4000-8000-000000000006', '+919820100006', 'verified_simulated', '5511', now()),
  ('20000000-0000-4000-8000-000000000007', '+919820100007', 'verified_simulated', '6190', now()),
  ('20000000-0000-4000-8000-000000000008', '+919820100008', 'unverified', null, null),
  ('20000000-0000-4000-8000-000000000009', '+919820100009', 'verified_simulated', '4092', now()),
  ('20000000-0000-4000-8000-000000000010', '+919823100010', 'verified_simulated', '2188', now()),
  ('20000000-0000-4000-8000-000000000011', '+919823100011', 'verified_simulated', '9043', now()),
  ('20000000-0000-4000-8000-000000000012', '+919823100012', 'unverified', null, null),
  ('20000000-0000-4000-8000-000000000013', '+919811100013', 'verified_simulated', '3117', now()),
  ('20000000-0000-4000-8000-000000000014', '+919811100014', 'verified_simulated', '7820', now()),
  ('20000000-0000-4000-8000-000000000015', '+919811100015', 'unverified', null, null),
  ('20000000-0000-4000-8000-000000000016', '+919880100016', 'verified_simulated', '6631', now()),
  ('20000000-0000-4000-8000-000000000017', '+919880100017', 'verified_simulated', '8914', now()),
  ('20000000-0000-4000-8000-000000000018', '+919880100018', 'unverified', null, null),
  ('20000000-0000-4000-8000-000000000019', '+919839100019', 'verified_simulated', '5021', now()),
  ('20000000-0000-4000-8000-000000000020', '+919839100020', 'verified_simulated', '1148', now())
on conflict (profile_id) do nothing;

-- 5. Workers (20 profiles across 6 cities)
insert into public.workers (
  id, profile_id, worker_code, display_name, primary_trade, skills, years_experience,
  city, state_code, area, location, availability, preferred_work_type, daily_rate_inr,
  languages, bio, voice_created, onboarding_seconds, kyc_verified, response_rate,
  avg_rating, total_reviews, completed_jobs_count, trust_score, trust_breakdown
) values
  ('30000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000001', 'KS-MH-PUN-000101', 'Ramesh Kamble', 'plumber', array['bathroom waterproofing','pipe fitting','concealed leakage','solar heater','CPVC'], 11, 'Pune', 'MH', 'Hadapsar', st_setsrid(st_makepoint(73.9260, 18.5089), 4326)::geography, 'available', 'both', 1000, array['mr','hi'], 'Hadapsar & Magarpatta specialist in bathroom leakages, tile grouting, and concealed CPVC plumbing.', true, 44, true, 98.0, 4.90, 14, 18, 93, '{"identity":20,"portfolio":18,"jobs":25,"ratings":19,"completeness":5,"response":10}'),
  ('30000000-0000-4000-8000-000000000002', '20000000-0000-4000-8000-000000000002', 'KS-MH-PUN-000102', 'Sunil Pawar', 'mason', array['tile laying','plastering','brickwork','terrace waterproofing','granite kitchen'], 14, 'Pune', 'MH', 'Kothrud', st_setsrid(st_makepoint(73.8077, 18.5074), 4326)::geography, 'available', 'contract', 1100, array['mr','hi'], 'Master mason with 14 years experience in vitrified tile alignment, brickwork and waterproof terrace screed.', true, 48, true, 96.0, 4.80, 11, 15, 90, '{"identity":20,"portfolio":17,"jobs":23,"ratings":19,"completeness":5,"response":9}'),
  ('30000000-0000-4000-8000-000000000003', '20000000-0000-4000-8000-000000000003', 'KS-MH-PUN-000103', 'Irfan Shaikh', 'electrician', array['MCB panel','inverter wiring','three-phase','LED ceiling','earthing'], 9, 'Pune', 'MH', 'Wakad', st_setsrid(st_makepoint(73.7615, 18.5987), 4326)::geography, 'available', 'both', 1050, array['hi','mr','en'], 'Licensed wireman handling residential DB boards, inverter backup wiring, and fault isolation.', true, 41, true, 94.0, 4.70, 9, 12, 86, '{"identity":20,"portfolio":16,"jobs":20,"ratings":18,"completeness":5,"response":9}'),
  ('30000000-0000-4000-8000-000000000004', '20000000-0000-4000-8000-000000000004', 'KS-MH-PUN-000104', 'Prakash Jadhav', 'painter', array['interior emulsion','wall putty','damp proofing','texture finish'], 5, 'Pune', 'MH', 'Shivajinagar', st_setsrid(st_makepoint(73.8475, 18.5308), 4326)::geography, 'busy', 'daily_wage', 850, array['mr','hi'], 'Interior and exterior building painter skilled in Birla putty, primer, and royal texture coats.', false, null, false, 82.0, 4.30, 3, 4, 49, '{"identity":0,"portfolio":12,"jobs":10,"ratings":14,"completeness":5,"response":8}'),
  ('30000000-0000-4000-8000-000000000005', '20000000-0000-4000-8000-000000000005', 'KS-MH-PUN-000105', 'Lakshmi Shinde', 'labourer', array['site prep','curing','material shifting','demolition clearing'], 6, 'Pune', 'MH', 'Baner', st_setsrid(st_makepoint(73.7868, 18.5590), 4326)::geography, 'available', 'daily_wage', 700, array['mr','hi'], 'Reliable construction helper for curing, mortar mixing, site cleanup, and finishing support.', true, 39, true, 95.0, 4.75, 7, 10, 78, '{"identity":20,"portfolio":13,"jobs":18,"ratings":18,"completeness":5,"response":9}'),

  ('30000000-0000-4000-8000-000000000006', '20000000-0000-4000-8000-000000000006', 'KS-MH-MUM-000106', 'Mahesh Sawant', 'carpenter', array['modular kitchen','wardrobe laminate','door framing','hinge repair'], 12, 'Mumbai', 'MH', 'Andheri West', st_setsrid(st_makepoint(72.8295, 19.1363), 4326)::geography, 'available', 'contract', 1350, array['mr','hi','en'], 'Custom modular cabinetry, marine ply kitchens, and solid teak main-door installation.', true, 46, true, 97.0, 4.90, 12, 16, 92, '{"identity":20,"portfolio":18,"jobs":25,"ratings":19,"completeness":5,"response":10}'),
  ('30000000-0000-4000-8000-000000000007', '20000000-0000-4000-8000-000000000007', 'KS-MH-MUM-000107', 'Raju Vishwakarma', 'welder', array['MS safety grill','sliding gate','balcony railing','arc welding'], 10, 'Mumbai', 'MH', 'Thane West', st_setsrid(st_makepoint(72.9781, 19.2183), 4326)::geography, 'available', 'both', 1250, array['hi','mr'], 'Fabricates balcony safety grills, window meshes, and collapsible steel gates with rust-proof primer.', true, 51, true, 92.0, 4.65, 8, 11, 83, '{"identity":20,"portfolio":16,"jobs":19,"ratings":17,"completeness":5,"response":9}'),
  ('30000000-0000-4000-8000-000000000008', '20000000-0000-4000-8000-000000000008', 'KS-MH-MUM-000108', 'Santosh Yadav', 'plumber', array['bathroom fitting','tank cleaning','drain unblocking','geyser pipe'], 4, 'Mumbai', 'MH', 'Dadar', st_setsrid(st_makepoint(72.8432, 19.0178), 4326)::geography, 'available', 'daily_wage', 1050, array['hi'], 'Fast response plumbing repairs for societies, kitchen traps, and overhead tank pipelines.', false, null, false, 79.0, 4.20, 2, 3, 44, '{"identity":0,"portfolio":11,"jobs":8,"ratings":13,"completeness":4,"response":8}'),
  ('30000000-0000-4000-8000-000000000009', '20000000-0000-4000-8000-000000000009', 'KS-MH-MUM-000109', 'Deepak Chavan', 'electrician', array['concealed wiring','AC point','smart switches','short circuit'], 8, 'Mumbai', 'MH', 'Bandra East', st_setsrid(st_makepoint(72.8494, 19.0607), 4326)::geography, 'busy', 'both', 1200, array['mr','hi','en'], 'Clean apartment rewiring, split-AC power lines, and modular switchboard upgrades.', true, 43, true, 91.0, 4.60, 7, 9, 80, '{"identity":20,"portfolio":15,"jobs":17,"ratings":17,"completeness":5,"response":9}'),

  ('30000000-0000-4000-8000-000000000010', '20000000-0000-4000-8000-000000000010', 'KS-MH-NAG-000110', 'Ashok Meshram', 'mason', array['compound wall','RCC column','flooring','brick masonry'], 15, 'Nagpur', 'MH', 'Dharampeth', st_setsrid(st_makepoint(79.0615, 21.1407), 4326)::geography, 'available', 'contract', 950, array['mr','hi'], 'Senior mason building compound walls, residential plinths, and precision bathroom tiles.', true, 47, true, 96.0, 4.85, 10, 14, 89, '{"identity":20,"portfolio":17,"jobs":22,"ratings":19,"completeness":5,"response":9}'),
  ('30000000-0000-4000-8000-000000000011', '20000000-0000-4000-8000-000000000011', 'KS-MH-NAG-000111', 'Ganesh Raut', 'painter', array['exterior apex','waterproof coat','wood polish','stencil art'], 7, 'Nagpur', 'MH', 'Sitabuldi', st_setsrid(st_makepoint(79.0822, 21.1433), 4326)::geography, 'available', 'both', 800, array['mr','hi'], 'Exterior weatherproof painting and melamine wood polishing for homes and shops.', true, 45, true, 90.0, 4.55, 6, 8, 76, '{"identity":20,"portfolio":14,"jobs":15,"ratings":16,"completeness":5,"response":9}'),
  ('30000000-0000-4000-8000-000000000012', '20000000-0000-4000-8000-000000000012', 'KS-MH-NAG-000112', 'Rekha Borkar', 'labourer', array['tile cleaning','cement mixing','garden leveling','packing'], 3, 'Nagpur', 'MH', 'Hingna', st_setsrid(st_makepoint(78.9912, 21.1021), 4326)::geography, 'available', 'daily_wage', 600, array['mr','hi'], 'Dependable helper for site preparation, post-renovation deep cleanup, and curing.', true, 38, false, 88.0, 4.40, 3, 4, 48, '{"identity":0,"portfolio":11,"jobs":10,"ratings":14,"completeness":5,"response":8}'),

  ('30000000-0000-4000-8000-000000000013', '20000000-0000-4000-8000-000000000013', 'KS-DL-DEL-000113', 'Harish Sharma', 'carpenter', array['wooden wardrobe','false ceiling frame','door lock','office partition'], 13, 'Delhi', 'DL', 'Lajpat Nagar', st_setsrid(st_makepoint(77.2432, 28.5677), 4326)::geography, 'available', 'contract', 1200, array['hi','en'], 'Custom timber wardrobes, POP-wood grid framing, and commercial office woodwork.', true, 49, true, 95.0, 4.80, 11, 13, 88, '{"identity":20,"portfolio":17,"jobs":21,"ratings":19,"completeness":5,"response":9}'),
  ('30000000-0000-4000-8000-000000000014', '20000000-0000-4000-8000-000000000014', 'KS-DL-DEL-000114', 'Salim Khan', 'welder', array['SS railing','shed fabrication','window grill','MIG welding'], 11, 'Delhi', 'DL', 'Rohini', st_setsrid(st_makepoint(77.1167, 28.7041), 4326)::geography, 'available', 'both', 1150, array['hi'], 'Stainless steel staircase railings, rooftop polycarbonate sheds, and precision gate repairs.', true, 52, true, 93.0, 4.70, 9, 11, 84, '{"identity":20,"portfolio":16,"jobs":19,"ratings":18,"completeness":5,"response":9}'),
  ('30000000-0000-4000-8000-000000000015', '20000000-0000-4000-8000-000000000015', 'KS-DL-DEL-000115', 'Mukesh Verma', 'electrician', array['fan & geyser','inverter setup','MCB trip fix','CCTV power'], 4, 'Delhi', 'DL', 'Dwarka', st_setsrid(st_makepoint(77.0469, 28.5921), 4326)::geography, 'offline', 'daily_wage', 1000, array['hi'], 'Domestic electrical troubleshooting, geyser lines, and inverter battery wiring.', false, null, false, 75.0, 4.10, 2, 2, 42, '{"identity":0,"portfolio":10,"jobs":7,"ratings":13,"completeness":5,"response":7}'),

  ('30000000-0000-4000-8000-000000000016', '20000000-0000-4000-8000-000000000016', 'KS-KA-BLR-000116', 'Manjunath Gowda', 'plumber', array['UPVC piping','pressure pump','bathroom remodel','RO plumbing'], 10, 'Bengaluru', 'KA', 'Indiranagar', st_setsrid(st_makepoint(77.6408, 12.9784), 4326)::geography, 'available', 'both', 1150, array['en','hi'], 'Bengaluru apartment plumbing specialist: pressure booster pumps, concealed diverters, and leaks.', true, 42, true, 97.0, 4.85, 11, 14, 90, '{"identity":20,"portfolio":17,"jobs":22,"ratings":19,"completeness":5,"response":10}'),
  ('30000000-0000-4000-8000-000000000017', '20000000-0000-4000-8000-000000000017', 'KS-KA-BLR-000117', 'Karthik Naidu', 'electrician', array['EV charger socket','smart home relay','DB dressing','UPS wiring'], 8, 'Bengaluru', 'KA', 'Koramangala', st_setsrid(st_makepoint(77.6245, 12.9352), 4326)::geography, 'available', 'contract', 1200, array['en','hi'], 'Clean EV charging point installations, smart switch modules, and 3-phase balancing.', true, 44, true, 94.0, 4.70, 7, 10, 82, '{"identity":20,"portfolio":15,"jobs":18,"ratings":18,"completeness":5,"response":9}'),
  ('30000000-0000-4000-8000-000000000018', '20000000-0000-4000-8000-000000000018', 'KS-KA-BLR-000118', 'Shankar Reddy', 'painter', array['interior repaint','fungal wash','wood primer','rental touchup'], 6, 'Bengaluru', 'KA', 'Whitefield', st_setsrid(st_makepoint(77.7499, 12.9698), 4326)::geography, 'available', 'daily_wage', 950, array['en','hi'], 'Quick rental apartment repainting, anti-fungal damp sealing, and neat masking.', false, null, false, 84.0, 4.35, 4, 5, 52, '{"identity":0,"portfolio":13,"jobs":11,"ratings":15,"completeness":5,"response":8}'),

  ('30000000-0000-4000-8000-000000000019', '20000000-0000-4000-8000-000000000019', 'KS-UP-LKO-000119', 'Ramprakash Tiwari', 'mason', array['brickwork','lintel beam','plaster finish','bathroom floor'], 16, 'Lucknow', 'UP', 'Gomti Nagar', st_setsrid(st_makepoint(81.0005, 26.8500), 4326)::geography, 'available', 'both', 850, array['hi'], 'Experienced Lucknow rajmistri for new room extensions, arch lintels, and smooth plaster.', true, 50, true, 95.0, 4.80, 9, 12, 86, '{"identity":20,"portfolio":16,"jobs":20,"ratings":18,"completeness":5,"response":9}'),
  ('30000000-0000-4000-8000-000000000020', '20000000-0000-4000-8000-000000000020', 'KS-UP-LKO-000120', 'Naeem Ansari', 'carpenter', array['chaukhat door','wooden window','kitchen shelf','ply repair'], 9, 'Lucknow', 'UP', 'Alambagh', st_setsrid(st_makepoint(80.8977, 26.8126), 4326)::geography, 'available', 'both', 850, array['hi'], 'Strong sal-wood door frames, sliding window shutters, and modular hardware fitting.', true, 46, true, 92.0, 4.60, 6, 8, 78, '{"identity":20,"portfolio":15,"jobs":16,"ratings":17,"completeness":5,"response":9}')
on conflict (id) do nothing;

-- 6. Sample Jobs (8 realistic jobs)
insert into public.jobs (
  id, customer_id, title, description, trade, required_skills, city, area, location,
  budget_min_inr, budget_max_inr, duration_days, fair_wage_flag, fair_wage_hint, status
) values
  ('40000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', 'Bathroom Seepage & Concealed Pipe Repair', 'Master bathroom wall shows dampness near shower mixer; need pressure check, concealed elbow fix, and epoxy tile grouting.', 'plumber', array['bathroom waterproofing','concealed leakage','CPVC'], 'Pune', 'Hadapsar', st_setsrid(st_makepoint(73.9285, 18.5065), 4326)::geography, 1900, 2400, 2, false, 'Fair daily rate matches Pune plumbing band', 'open'),
  ('40000000-0000-4000-8000-000000000002', '10000000-0000-4000-8000-000000000001', '2BHK Balcony Vitrified Tile Re-laying', 'Need sloped waterproof screed and anti-skid 2x2 vitrified tile installation across 140 sq ft balcony.', 'mason', array['tile laying','terrace waterproofing'], 'Pune', 'Kothrud', st_setsrid(st_makepoint(73.8120, 18.5090), 4326)::geography, 3200, 3800, 3, false, 'Fair daily rate matches Pune masonry band', 'open'),
  ('40000000-0000-4000-8000-000000000003', '10000000-0000-4000-8000-000000000002', 'Inverter Backup & 8-Way MCB Distribution Upgrade', 'Replace older fuse board with 8-way Havells MCB box and dedicate inverter line to living room and study.', 'electrician', array['MCB panel','inverter wiring'], 'Pune', 'Wakad', st_setsrid(st_makepoint(73.7650, 18.5960), 4326)::geography, 2000, 2500, 2, false, 'Fair daily rate matches Pune electrical band', 'open'),
  ('40000000-0000-4000-8000-000000000004', '10000000-0000-4000-8000-000000000002', 'Modular Kitchen Loft Doors & Soft-Close Hinges', 'Fabricate marine ply overhead loft shutters with laminate finish and 14 soft-close hinges.', 'carpenter', array['modular kitchen','wardrobe laminate'], 'Mumbai', 'Andheri West', st_setsrid(st_makepoint(72.8320, 19.1340), 4326)::geography, 5000, 6200, 4, false, 'Fair rate for Mumbai carpentry', 'open'),
  ('40000000-0000-4000-8000-000000000005', '10000000-0000-4000-8000-000000000002', 'Balcony Invisible Safety Grill Welding', 'Install 12ft mild-steel safety grill with red-oxide anti-rust primer and anchor bolts.', 'welder', array['MS safety grill','arc welding'], 'Mumbai', 'Thane West', st_setsrid(st_makepoint(72.9750, 19.2160), 4326)::geography, 2400, 2900, 2, false, 'Fair rate for Mumbai welding', 'open'),
  ('40000000-0000-4000-8000-000000000006', '10000000-0000-4000-8000-000000000003', 'EV Charger 16A Dedicated Line & Earthing', 'Pull 4 sq mm copper line from meter board to covered parking slot with dedicated RCCB.', 'electrician', array['EV charger socket','DB dressing'], 'Bengaluru', 'Indiranagar', st_setsrid(st_makepoint(77.6430, 12.9750), 4326)::geography, 2200, 2600, 2, false, 'Fair rate for Bengaluru electrical', 'open'),
  ('40000000-0000-4000-8000-000000000007', '10000000-0000-4000-8000-000000000003', '2BHK Full Interior Repaint & Damp Primer', 'Putty touchup, 1 primer coat, 2 royale emulsion coats for 950 sq ft apartment.', 'painter', array['interior repaint','damp proofing'], 'Bengaluru', 'Whitefield', st_setsrid(st_makepoint(77.7460, 12.9710), 4326)::geography, 4500, 5500, 5, false, 'Fair rate for Bengaluru painting', 'open'),
  ('40000000-0000-4000-8000-000000000008', '10000000-0000-4000-8000-000000000001', 'Completed Reference Job: Kitchen Sink Trap Replacement', 'Completed plumbing overhaul in Magarpatta apartment with pressure testing.', 'plumber', array['bathroom waterproofing','pipe fitting'], 'Pune', 'Hadapsar', st_setsrid(st_makepoint(73.9270, 18.5100), 4326)::geography, 1800, 2000, 2, false, 'Confirmed fair payout completed', 'completed')
on conflict (id) do nothing;

-- 7. Sample Application + Confirmed Completion + Review
insert into public.job_applications (
  id, job_id, worker_id, status, worker_note, proposed_rate_inr, match_score, match_reason,
  fair_checklist_confirmed, customer_confirmed_complete, worker_confirmed_complete
) values (
  '50000000-0000-4000-8000-000000000001',
  '40000000-0000-4000-8000-000000000008',
  '30000000-0000-4000-8000-000000000001',
  'completed',
  'Can bring CPVC pressure gauge and epoxy grout today.',
  1000,
  95.4,
  'Hadapsar local (0.2 km) with verified bathroom waterproofing portfolio & 93 Trust Score',
  true,
  true,
  true
)
on conflict (id) do nothing;

insert into public.reviews (
  id, job_id, application_id, worker_id, customer_id, rating, comment, tags
) values (
  '60000000-0000-4000-8000-000000000001',
  '40000000-0000-4000-8000-000000000008',
  '50000000-0000-4000-8000-000000000001',
  '30000000-0000-4000-8000-000000000001',
  '10000000-0000-4000-8000-000000000001',
  5,
  'Ramesh fixed the concealed leakage cleanly without breaking extra tiles. Punctual and transparent pricing.',
  array['punctual','clean_work','fair_price']
)
on conflict (id) do nothing;
