-- Accesos del cuerpo técnico: cuentas con rol "entrenador" (mismos permisos que el entrenador) ligadas a su ficha
alter table public.perfil add column if not exists cuerpo_tecnico_id bigint unique references public.cuerpo_tecnico(id) on delete cascade;
alter table public.perfil add constraint perfil_cuerpo_solo_entrenador check (cuerpo_tecnico_id is null or rol = 'entrenador');
-- Si se borra una ficha, la cuenta no se borra sola (se quita antes desde la app); así nunca se pierde la cuenta principal
alter table public.perfil drop constraint if exists perfil_cuerpo_tecnico_id_fkey;
alter table public.perfil add constraint perfil_cuerpo_tecnico_id_fkey foreign key (cuerpo_tecnico_id) references public.cuerpo_tecnico(id) on delete set null;
-- La cuenta principal del entrenador queda ligada a su ficha
update public.perfil set cuerpo_tecnico_id = 1 where usuario = 'entrenador' and rol = 'entrenador' and cuerpo_tecnico_id is null;
