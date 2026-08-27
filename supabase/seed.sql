-- Run after creating the administrator in Authentication > Users.
-- This is intentionally idempotent and never creates or stores a password.
insert into public.admin_profiles (id, full_name, role)
select
  id,
  'The Penetralia Hub',
  'owner'
from auth.users
where lower(email) = lower('penetraliahub01@gmail.com')
on conflict (id) do update
set
  full_name = excluded.full_name,
  role = excluded.role,
  updated_at = now();

-- Public space catalog. Safe to rerun during development.
insert into public.spaces (
  slug, name, category, access_type, summary, description, capacity,
  minimum_hours, price_per_hour, location, amenities, status, featured
)
values
  ('executive-workspace', 'Executive Workspace', 'Private Workspace', 'Private Space', 'Designed for ultimate focus and productivity, this private suite offers a serene environment tailored for deep work and high-level strategy.', array['The Executive Workspace is a masterclass in minimalist design, providing a sanctuary for professionals who require uninterrupted focus. Featuring bespoke furniture and acoustic treatments, the environment is crafted to support profound concentration and clear thinking.', 'Natural light floods the room through expansive glazing, while subtle, adjustable ambient lighting ensures optimal conditions at any hour. This space is more than an office; it is a tool for achieving excellence in your daily tasks.'], 4, 1, 15000, 'Penetralia Hub', array['wifi', 'power', 'climate', 'seating', 'outlets', 'parking', 'whiteboard', 'display'], 'published', true),
  ('focus-room', 'The Focus Room', 'Workspace', 'Shared Workspace', 'A calm, light-filled workspace for focused sessions, flexible workdays, and small-team collaboration.', array['The Focus Room balances quiet concentration with the energy of a considered shared environment. Generous desks, ergonomic seating, and soft natural light make it a dependable base for demanding workdays.', 'Power, connectivity, and thoughtful hospitality are ready when you arrive, so you can settle in quickly and keep your attention on the work that matters.'], 8, 1, 45000, 'Penetralia Hub', array['wifi', 'power', 'climate', 'seating', 'outlets', 'parking', 'whiteboard', 'coffee'], 'published', true),
  ('creator-studio', 'Creator Studio', 'Podcast Studio', 'Private Studio', 'A professionally treated recording room built for podcasts, interviews, voiceovers, and video conversations.', array['Creator Studio combines a warm, camera-ready setting with reliable professional audio equipment. The room is acoustically treated to keep every conversation clear, intimate, and free from distracting reflections.', 'Flexible microphones, monitoring headphones, and an on-site setup team make the studio suitable for first-time hosts and experienced production teams alike.'], 4, 1, 80000, 'Penetralia Hub', array['recording', 'power', 'climate', 'seating', 'outlets', 'parking', 'display', 'coffee'], 'published', true),
  ('assembly-room', 'The Assembly Room', 'Training & Event Space', 'Private Event Space', 'A flexible, presentation-ready room for workshops, training sessions, launches, and team gatherings.', array['The Assembly Room adapts easily from classroom-style training to collaborative workshops and intimate launches. Movable furniture and an uncluttered floor plan let each host shape the room around the day’s agenda.', 'Integrated presentation technology, dependable connectivity, and comfortable climate control keep large sessions running smoothly from arrival through closing remarks.'], 50, 2, 150000, 'Penetralia Hub', array['wifi', 'power', 'climate', 'seating', 'outlets', 'parking', 'whiteboard', 'display'], 'published', false),
  ('boardroom', 'The Boardroom', 'Meeting Room', 'Private Meeting Room', 'An executive meeting environment designed for clear decisions, client presentations, and leadership sessions.', array['The Boardroom brings teams together around a generous central table with comfortable seating and distraction-free acoustics. It provides the right level of polish for important client conversations and strategic reviews.', 'A large presentation display, glass writing surface, and seamless video-call connectivity support both in-room and hybrid participants.'], 12, 1, 65000, 'Penetralia Hub', array['wifi', 'power', 'climate', 'seating', 'outlets', 'parking', 'whiteboard', 'display'], 'published', false),
  ('atrium-event-space', 'The Atrium', 'Event Space', 'Private Event Space', 'A dramatic, light-filled venue for receptions, exhibitions, community gatherings, and brand experiences.', array['The Atrium pairs generous proportions with warm architectural details to create an immediate sense of occasion. Its open layout supports receptions, exhibitions, talks, and thoughtfully staged brand moments.', 'Multiple seating zones, excellent natural light, and direct access to hospitality areas allow guest movement to feel effortless throughout an event.'], 80, 3, 200000, 'Penetralia Hub', array['wifi', 'power', 'climate', 'seating', 'outlets', 'parking', 'display', 'coffee'], 'published', false)
on conflict (slug) do update
set name = excluded.name,
    category = excluded.category,
    access_type = excluded.access_type,
    summary = excluded.summary,
    description = excluded.description,
    capacity = excluded.capacity,
    minimum_hours = excluded.minimum_hours,
    price_per_hour = excluded.price_per_hour,
    location = excluded.location,
    amenities = excluded.amenities,
    status = excluded.status,
    featured = excluded.featured;

delete from public.space_media
where space_id in (
  select id from public.spaces
  where slug in ('executive-workspace', 'focus-room', 'creator-studio', 'assembly-room', 'boardroom', 'atrium-event-space')
);

insert into public.space_media (space_id, media_type, url, alt_text, position)
select spaces.id, media.media_type, media.url, media.alt_text, media.position
from public.spaces
join (
  values
    ('executive-workspace', 'image', '/images/spaces/executive-main.png', 'Executive office with a walnut desk and city view', 0),
    ('executive-workspace', 'image', '/images/spaces/executive-coffee.png', 'Private office coffee station', 1),
    ('executive-workspace', 'image', '/images/spaces/executive-lounge.png', 'Quiet lounge seating inside the executive office', 2),
    ('focus-room', 'image', '/images/home/coworking.png', 'Professionals working in the Focus Room', 0),
    ('focus-room', 'image', '/images/spaces/executive-coffee.png', 'Coffee station available to Focus Room guests', 1),
    ('focus-room', 'image', '/images/home/hero.png', 'Shared lounge at Penetralia Hub', 2),
    ('creator-studio', 'image', '/images/home/podcast.png', 'Two creators recording in Creator Studio', 0),
    ('creator-studio', 'image', '/images/home/coworking.png', 'Creator preparation workspace', 1),
    ('creator-studio', 'image', '/images/spaces/executive-lounge.png', 'Creator Studio guest lounge', 2),
    ('assembly-room', 'image', '/images/home/training.png', 'The Assembly Room arranged for a training session', 0),
    ('assembly-room', 'image', '/images/home/hero.png', 'Event breakout space', 1),
    ('assembly-room', 'image', '/images/spaces/executive-coffee.png', 'Refreshment station for events', 2),
    ('boardroom', 'image', '/images/home/training.png', 'Bright executive meeting room', 0),
    ('boardroom', 'image', '/images/spaces/executive-lounge.png', 'Boardroom breakout lounge', 1),
    ('boardroom', 'image', '/images/spaces/executive-coffee.png', 'Boardroom refreshment station', 2),
    ('atrium-event-space', 'image', '/images/home/hero.png', 'The Atrium at Penetralia Hub', 0),
    ('atrium-event-space', 'image', '/images/home/training.png', 'Atrium presentation setup', 1),
    ('atrium-event-space', 'image', '/images/home/coworking.png', 'Atrium collaboration zone', 2)
) as media(slug, media_type, url, alt_text, position)
  on media.slug = spaces.slug;
