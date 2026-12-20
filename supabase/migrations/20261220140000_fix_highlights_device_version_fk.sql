-- Fase 2 (Estudo Ativo): Garante integridade composta entre device_id e device_version_id em user_device_highlights

alter table public.legal_device_versions
  add constraint legal_device_versions_id_device_unique unique (id, device_id);

alter table public.user_device_highlights
  add constraint user_device_highlights_version_belongs_to_device_fk
  foreign key (device_version_id, device_id)
  references public.legal_device_versions (id, device_id)
  on delete restrict;
