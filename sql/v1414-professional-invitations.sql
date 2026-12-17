-- V141.4: private expiring invitations and email attempt tracking.
alter table public.gc_nutrition_professional_requests
 add column invite_token uuid not null default gen_random_uuid(),
 add column invite_expires_at timestamptz not null default (now()+interval '7 days'),
 add column accepted_at timestamptz,
 add column accepted_by uuid references auth.users(id) on delete set null,
 add column invite_email_status text not null default 'not_sent' check (invite_email_status in ('not_sent','sending','sent','failed','not_configured')),
 add column invite_email_attempted_at timestamptz,
 add column invite_email_sent_at timestamptz,
 add column approval_email_status text not null default 'not_sent' check (approval_email_status in ('not_sent','sending','sent','failed','not_configured')),
 add column approval_email_attempted_at timestamptz,
 add column approval_email_sent_at timestamptz;
create unique index gc_nutrition_request_invite_token on public.gc_nutrition_professional_requests(invite_token);
-- Existing column-scoped grants: only service_role can modify invitation/acceptance fields.
-- A verified request and the professional credential remain separate from acceptance.
