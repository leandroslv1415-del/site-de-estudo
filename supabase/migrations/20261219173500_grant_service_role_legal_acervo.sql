-- Concede privilegios administrativos explicitos ao role service_role
grant all on public.legal_norms to service_role;
grant all on public.legal_norm_occurrences to service_role;
grant all on public.legal_devices to service_role;
grant all on public.legal_device_versions to service_role;
grant all on public.official_sources to service_role;
grant all on public.ingestion_runs to service_role;
grant all on public.legal_audit_items to service_role;
