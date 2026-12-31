-- M7 (owner, 30 Dec): reports are looked at by the owner, not by an AI. Each waiting report is emailed to the support
-- inbox with a private link; the link opens a page where the owner says fine, remove, or remove and block.
-- `mailed_at` is when it was last emailed (again after a day if still undecided); `review_token` is the link's key.
alter table public.reports add column mailed_at timestamptz;
alter table public.reports add column review_token text;
create index reports_review_token on public.reports (review_token) where review_token is not null;
