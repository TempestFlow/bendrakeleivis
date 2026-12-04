-- Priminimų užduotis (P4, verslo taisyklė 19): kas valandą duomenų bazė (pg_cron) per
-- pg_net kviečia sistemos maršrutą /api/cron/priminimai su slaptu raktu CRON_SECRET.
-- Pats laiškų siuntimas – sistemoje (lib/priminimai.ts), nes ten yra SMTP nustatymai ir šablonai.
--
-- Adresas ir raktas migracijoje nesaugomi (N12.7): juos į Supabase Vault (užšifruotą
-- paslapčių saugyklą) įrašo `npm run seed` iš .env.local (CRON_SECRET, PRIMINIMU_URL),
-- kviesdamas nustatyti_priminimus(). Kol jų nėra, užduotis nieko nedaro.

create extension if not exists pg_cron;
create extension if not exists pg_net with schema extensions;

-- Užduoties paleidimas: HTTP POST į sistemą. Grąžina pg_net užklausos id
-- (atsakymą galima pamatyti lentelėje net._http_response) arba NULL, jei nesukonfigūruota.
-- Ranka (TA43): select public.paleisti_priminimus();
create function public.paleisti_priminimus()
returns bigint
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_url text;
  v_raktas text;
begin
  select decrypted_secret into v_url from vault.decrypted_secrets where name = 'priminimu_url';
  select decrypted_secret into v_raktas from vault.decrypted_secrets where name = 'cron_secret';
  if v_url is null or v_raktas is null then
    raise notice 'Priminimų užduotis nesukonfigūruota (paleiskite npm run seed su CRON_SECRET)';
    return null;
  end if;

  return net.http_post(
    url := v_url,
    headers := jsonb_build_object('Authorization', 'Bearer ' || v_raktas, 'Content-Type', 'application/json'),
    body := '{}'::jsonb,
    timeout_milliseconds := 30000
  );
end;
$$;

-- Adreso ir rakto įrašymas į Vault (kviečia `npm run seed` su serverio raktu).
-- Kviečiant iš naujo senos reikšmės pakeičiamos.
create function public.nustatyti_priminimus(p_url text, p_raktas text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  delete from vault.secrets where name in ('priminimu_url', 'cron_secret');
  perform vault.create_secret(p_url, 'priminimu_url', 'Priminimų užduoties adresas (/api/cron/priminimai)');
  perform vault.create_secret(p_raktas, 'cron_secret', 'CRON_SECRET priminimų užduočiai');
end;
$$;

-- Funkcijos – ne naudotojams: tik serverio raktui (service_role) ir pačiai DB (pg_cron)
revoke execute on function public.paleisti_priminimus() from public, anon, authenticated;
revoke execute on function public.nustatyti_priminimus(text, text) from public, anon, authenticated;
grant execute on function public.paleisti_priminimus() to service_role;
grant execute on function public.nustatyti_priminimus(text, text) to service_role;

-- Kas valandą, pilną valandą (00 min.). Langą „prieš 48–49 val.“ skaičiuoja sistema.
select cron.schedule('priminimai', '0 * * * *', 'select public.paleisti_priminimus()');
