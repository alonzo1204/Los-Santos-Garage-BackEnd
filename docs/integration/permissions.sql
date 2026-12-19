\set ON_ERROR_STOP on
\if :apply
BEGIN;
\else
BEGIN READ ONLY;
\endif
SET LOCAL lock_timeout = '5s';
SET LOCAL statement_timeout = '30s';
SET LOCAL search_path = pg_catalog;
SELECT lower(replace(current_setting('data_directory'),chr(92),'/')) = lower(:'data_dir') AS correct_dir \gset
\if :correct_dir
\else
  ROLLBACK;
  SELECT 1/0 AS unexpected_directory;
\endif
SET LOCAL lsg.final_acl = 'off';
\ir check.sql
\echo PASS_INITIAL_IDENTITY_HISTORY_EMPTY_ACL
\if :apply
  \prompt 'Type APROBAR-55432 to authorize the nine-table change: ' approval
  SELECT :'approval' = 'APROBAR-55432' AS approved \gset
  \if :approved
    GRANT SELECT, INSERT, UPDATE, DELETE ON public.product_listings, public.product_images,
      public.product_attributes, public.product_compatibilities TO lsg_it_runner;
    GRANT SELECT, INSERT, DELETE, UPDATE (updated_at) ON public.motorcycle_brands,
      public.motorcycle_segments, public.motorcycle_models, public.motorcycle_generations,
      public.motorcycle_variants TO lsg_it_runner;
    SET LOCAL lsg.final_acl = 'on';
    \ir check.sql
    COMMIT;
    \echo PASS_FINAL_ACL
  \else
    ROLLBACK;
    \echo CANCELLED
  \endif
\else
  ROLLBACK;
\endif
