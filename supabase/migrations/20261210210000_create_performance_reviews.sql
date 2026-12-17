begin;

-- =====================================================
-- PERFORMANCE MANAGEMENT
-- =====================================================

create table public.performance_reviews (

    id uuid primary key default gen_random_uuid(),

    organization_id uuid not null
        references public.organizations(id)
        on delete cascade,

    employee_id uuid not null,

    reviewer_id uuid not null default auth.uid(),

    period_start date not null,

    period_end date not null,

    -- Performance rating criteria

    quality_of_work integer not null
        check (quality_of_work between 1 and 5),

    productivity integer not null
        check (productivity between 1 and 5),

    communication integer not null
        check (communication between 1 and 5),

    teamwork integer not null
        check (teamwork between 1 and 5),

    reliability integer not null
        check (reliability between 1 and 5),

    -- Automatically calculated overall rating

    overall_rating numeric(3, 2)
        generated always as (
            round(
                (
                    quality_of_work +
                    productivity +
                    communication +
                    teamwork +
                    reliability
                )::numeric / 5,
                2
            )
        ) stored,

    -- Manager feedback

    strengths text not null default ''
        check (char_length(strengths) <= 2000),

    improvements text not null default ''
        check (char_length(improvements) <= 2000),

    feedback text not null default ''
        check (char_length(feedback) <= 3000),

    goals text not null default ''
        check (char_length(goals) <= 2000),

    -- Review lifecycle

    status text not null default 'Draft'
        check (status in ('Draft', 'Finalized')),

    finalized_at timestamptz,

    created_at timestamptz not null default now(),

    updated_at timestamptz not null default now(),

    -- Organization isolation

    constraint performance_reviews_employee_fk
        foreign key (organization_id, employee_id)
        references public.employees(organization_id, id),

    constraint performance_reviews_reviewer_fk
        foreign key (organization_id, reviewer_id)
        references public.profiles(organization_id, id),

    -- Date validation

    constraint performance_reviews_valid_period
        check (period_end >= period_start),

    -- Prevent duplicate reviews

    constraint performance_reviews_unique_period
        unique (
            organization_id,
            employee_id,
            period_start,
            period_end
        ),

    -- Finalization validation

    constraint performance_reviews_finalized_feedback
        check (
            status <> 'Finalized'
            or char_length(btrim(feedback)) > 0
        ),

    constraint performance_reviews_finalized_timestamp
        check (
            (
                status = 'Draft'
                and finalized_at is null
            )
            or
            (
                status = 'Finalized'
                and finalized_at is not null
            )
        )
);


-- =====================================================
-- DATABASE INDEXES
-- =====================================================

create index performance_reviews_employee_idx
    on public.performance_reviews (
        organization_id,
        employee_id
    );

create index performance_reviews_status_idx
    on public.performance_reviews (
        organization_id,
        status
    );

create index performance_reviews_period_idx
    on public.performance_reviews (
        organization_id,
        period_end desc
    );

create index performance_reviews_reviewer_idx
    on public.performance_reviews (
        organization_id,
        reviewer_id
    );


-- =====================================================
-- REVIEW LIFECYCLE VALIDATION
-- =====================================================

create or replace function
    public.hrm_validate_performance_review()

returns trigger

language plpgsql

security invoker

set search_path = ''

as $$
begin

    -- Finalized reviews cannot be deleted.

    if TG_OP = 'DELETE' then

        if OLD.status = 'Finalized' then
            raise exception
                'Finalized performance reviews cannot be deleted.'
                using errcode = '23514';
        end if;

        return OLD;

    end if;


    -- Finalized reviews cannot be modified.

    if TG_OP = 'UPDATE' then

        if OLD.status = 'Finalized' then
            raise exception
                'Finalized performance reviews cannot be modified.'
                using errcode = '23514';
        end if;

        -- Protect immutable record metadata.

        if NEW.id is distinct from OLD.id
            or NEW.organization_id
                is distinct from OLD.organization_id
            or NEW.reviewer_id
                is distinct from OLD.reviewer_id
            or NEW.created_at
                is distinct from OLD.created_at
        then
            raise exception
                'Review identity and creator cannot be modified.'
                using errcode = '23514';
        end if;

    end if;


    -- Review periods cannot end in the future.
    -- Use India Standard Time.

    if NEW.period_end >
        (now() at time zone 'Asia/Kolkata')::date
    then
        raise exception
            'Review period cannot end in the future.'
            using errcode = '23514';
    end if;


    -- Require an active employee for a new review
    -- or when changing the selected employee.

    if TG_OP = 'INSERT' then

        perform 1
        from public.employees
        where id = NEW.employee_id
          and organization_id = NEW.organization_id
          and status = 'active'
        for share;

        if not found then
            raise exception
                'Performance reviews require an active employee.'
                using errcode = '23514';
        end if;

    elsif NEW.employee_id is distinct from OLD.employee_id then

        perform 1
        from public.employees
        where id = NEW.employee_id
          and organization_id = NEW.organization_id
          and status = 'active'
        for share;

        if not found then
            raise exception
                'Performance reviews require an active employee.'
                using errcode = '23514';
        end if;

    end if;


    -- Manage finalization timestamp automatically.

    if NEW.status = 'Finalized' then

        if char_length(btrim(NEW.feedback)) = 0 then
            raise exception
                'Manager feedback is required to finalize a review.'
                using errcode = '23514';
        end if;

        NEW.finalized_at := now();

    else

        NEW.finalized_at := null;

    end if;

    return NEW;

end;
$$;


-- =====================================================
-- DATABASE TRIGGERS
-- =====================================================

create trigger performance_reviews_validate

before insert or update or delete

on public.performance_reviews

for each row

execute function public.hrm_validate_performance_review();


create trigger performance_reviews_updated_at

before update

on public.performance_reviews

for each row

execute function public.hrm_set_updated_at();


-- =====================================================
-- ROW LEVEL SECURITY
-- =====================================================

alter table public.performance_reviews
    enable row level security;


-- Managers and admins can view organization reviews.

create policy performance_reviews_manager_select

on public.performance_reviews

for select

to authenticated

using (
    public.can_manage_hrm(organization_id)
);


-- Managers and admins can create reviews.
-- Reviewer must be the authenticated user.

create policy performance_reviews_manager_insert

on public.performance_reviews

for insert

to authenticated

with check (
    public.can_manage_hrm(organization_id)
    and reviewer_id = auth.uid()
);


-- Only the original reviewer can update a draft,
-- provided they still have manager/admin access.

create policy performance_reviews_manager_update

on public.performance_reviews

for update

to authenticated

using (
    public.can_manage_hrm(organization_id)
    and reviewer_id = auth.uid()
    and status = 'Draft'
)

with check (
    public.can_manage_hrm(organization_id)
    and reviewer_id = auth.uid()
);


-- Only the original reviewer can delete a draft.

create policy performance_reviews_manager_delete

on public.performance_reviews

for delete

to authenticated

using (
    public.can_manage_hrm(organization_id)
    and reviewer_id = auth.uid()
    and status = 'Draft'
);


-- =====================================================
-- DATABASE PERMISSIONS
-- =====================================================

revoke all on table public.performance_reviews
    from public, anon, authenticated;


grant select, delete
    on table public.performance_reviews
    to authenticated;


-- Do not allow client-controlled reviewer IDs,
-- calculated ratings or system timestamps.

grant insert (
    organization_id,
    employee_id,
    period_start,
    period_end,
    quality_of_work,
    productivity,
    communication,
    teamwork,
    reliability,
    strengths,
    improvements,
    feedback,
    goals,
    status
)

on public.performance_reviews

to authenticated;


grant update (
    employee_id,
    period_start,
    period_end,
    quality_of_work,
    productivity,
    communication,
    teamwork,
    reliability,
    strengths,
    improvements,
    feedback,
    goals,
    status
)

on public.performance_reviews

to authenticated;


revoke all on function
    public.hrm_validate_performance_review()
    from public, anon, authenticated;

commit;