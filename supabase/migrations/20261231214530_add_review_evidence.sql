-- Evidence for a review that no other table holds: what a student said, or a teacher's word about practice.
alter table public.review_items add column facts jsonb not null default '[]'
  constraint facts_is_a_list check (jsonb_typeof(facts) = 'array');

update public.review_items set facts = '[{"label": "Concern, 12 Dec", "value": "Chemistry pace too fast", "source": "Told to you"}]'
where reason = 'Raised a concern about Chemistry';
update public.review_items set facts = '[{"label": "Class practice", "value": "Good", "source": "Ravi · 11 Dec"}]'
where reason = 'Good in practice, low in Weekly Tests';
