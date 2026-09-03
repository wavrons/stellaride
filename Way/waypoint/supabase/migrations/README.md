# Migration state

This directory does not fully mirror the remote. Read this before assuming it does.

## Remote is the source of truth

Project `pnkrzwaaxrathldbinpi`. `supabase_migrations.schema_migrations` holds, in order:

| Version | Name | File here |
|---|---|---|
| 20260515173342 | `rename_way_prefix` | ✅ |
| 20260515173427 | `lzy_initial_schema` | ✅ |
| 20260610072225 | `gym_coach_v1_schema` | ❌ another app |
| 20260610072403 | `gym_coach_add_prefix` | ❌ another app |
| 20260611045745 | `gym_coach_switch_to_lb` | ❌ another app |
| 20260611045807 | `gym_coach_view_lb` | ❌ another app |
| 20260902133746 | `waypoint_v55_trip_tables` | ❌ see below |
| 20260902133808 | `waypoint_v55_rls` | ❌ see below |
| 20260902133833 | `waypoint_v55_get_trip_bundle` | ❌ see below |
| 20260902135426 | `waypoint_v55_trip_images_bucket` | ❌ see below |

## The v5.5 migrations

Applied directly to the remote on 2026-09-02. Their full SQL is stored in the remote
migration table, so recover the files with:

```bash
supabase link --project-ref pnkrzwaaxrathldbinpi
supabase db pull
```

They create the 8 v5.5 tables, membership RLS, `get_trip_bundle`, and the private
`trip-images` bucket. They are additive: no existing `way_*` table and no `gym_*` table
is modified.

## The 001–007 files predate the way_ rename

They reference unprefixed table names (`trips`, `itinerary_items`, `todos`) that no
longer exist — `20260515173342_rename_way_prefix.sql` renamed them. They are kept as
history and **must not be replayed against the live database**.

Note the numbering collision this leaves: `002_fix_invitation_code_rls.sql` and
`003_fix_signup_policies.sql` share ordinals with what were once
`002_rename_way_prefix.sql` and `003_lzy_initial_schema.sql`. Those two have been
renamed to their real remote versions above, which resolves the ambiguity.

## `gym_*` is a different application

Sharing this Supabase project. Never modify it — Build Spec hard rule 1.
