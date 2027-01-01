-- Körs mot en tom databas: psql -v ON_ERROR_STOP=1 -f supabase/test/grund.sql. Varje rad stannar med ett fel om något inte stämmer.
do $$
declare
  k jsonb := '[{"nyckel":"egen","tak":2,"galler_till":"2099-01-01"},{"nyckel":"alla","tak":3,"galler_till":"2099-01-01"}]';
  data jsonb := '{"aktiv":"p1","stad":"stockholm","personer":[{"id":"p1","namn":"Jag","par":{"vanster":{"langd":264,"fel":1},"hoger":{"langd":267,"fel":1},"metod":"linjal"},"uppdaterad":"2026-12-01T10:00:00Z"}],"hylla":[{"id":"b","handle":"omvag","namn":"Omväg","bild":null,"form":"lag","vitt":{"x":0.1,"y":0.2,"b":0.8,"h":0.5,"form":1.5,"ljus":1},"typ":"sneaker","farg":"konjak","eu":42,"pris":1299,"material":"lader","vader":["torrt"],"underlag":["gata"],"burna":["2026-12-01","2026-12-03"],"forut":4,"vardad":null,"paVag":false,"tillagd":"2026-11-01","svar":"perfekt","inre":268.5,"kom":"2026-12-10"},{"id":"a","handle":null,"namn":"Gamla kängan","bild":null,"form":null,"vitt":null,"typ":null,"farg":null,"eu":null,"pris":null,"material":"lader","vader":[],"underlag":[],"burna":[],"forut":0,"vardad":"2026-10-01","paVag":false,"tillagd":"2026-11-02","svar":null,"inre":null,"kom":null}],"svep":[{"handle":"omvag","ja":true},{"handle":"sent","ja":false}]}';
  ut jsonb;
  version text;
begin
  assert public.dra_kvot(k, 1) is null, 'första dragningen';
  assert public.dra_kvot(k, 1) is null, 'andra dragningen';
  assert public.dra_kvot(k, 1) = 'egen', 'den egna kvoten tar slut';
  assert public.las_kvot('alla') = 2, 'inget dras från taket när den egna är slut';
  perform public.ater_kvot(array['egen','alla'], 1);
  assert public.las_kvot('egen') = 1 and public.las_kvot('alla') = 1, 'tillbaka';
  assert public.dra_kvot(k, 2) = 'egen', 'flera på en gång ryms inte';
  assert public.hamta_kund('123') is null, 'okänd kund';
  perform public.spara_kund('123', data);
  ut := public.hamta_kund('123');
  assert ut -> 'hylla' = data -> 'hylla', 'hyllan kommer tillbaka likadan och i samma ordning: ' || (ut -> 'hylla')::text;
  assert ut -> 'personer' -> 0 -> 'par' = data -> 'personer' -> 0 -> 'par', 'fotpasset';
  assert jsonb_array_length(ut -> 'svep') = 2 and ut ->> 'stad' = 'stockholm', 'svep och stad';
  perform public.spara_kund('123', jsonb_set(data, '{hylla}', '[]'));
  assert jsonb_array_length(public.hamta_kund('123') -> 'hylla') = 0, 'borttagna skor försvinner';
  -- Två enheter hämtar samtidigt. Den som sparar sist får nej och måste hämta igen.
  version := public.hamta_kund('123') ->> 'version';
  perform public.spara_kund('123', data, 'sv', version);
  begin
    perform public.spara_kund('123', jsonb_set(data, '{hylla}', '[]'), 'sv', version);
    assert false, 'en gammal version får inte spara';
  exception when sqlstate 'KV409' then null;
  end;
  begin
    perform public.spara_kund('123', jsonb_set(data, '{hylla}', '[]'), 'sv', '');
    assert false, 'den som tror att kontot är nytt får inte spara över det';
  exception when sqlstate 'KV409' then null;
  end;
  assert jsonb_array_length(public.hamta_kund('123') -> 'hylla') = 2, 'skorna är kvar';
  perform public.spara_kund('456', data, 'sv', '');
  assert public.hamta_kund('456') is not null, 'ett nytt konto går att spara';
  delete from public.profil where kund_id = '456';
  insert into public.bevakning (epost, produkt, handle, eu, skapad) values ('gammal@exempel.invalid', 'omvag', 'omvag', 42, now() - interval '91 days'), ('ny@exempel.invalid', 'omvag', 'omvag', 42.5, now());
  perform public.stada();
  assert (select array_agg(epost) from public.bevakning) = array['ny@exempel.invalid'], 'gamla bevakningar städas, nya är kvar';
  delete from public.profil where kund_id = '123';
  assert not exists (select 1 from public.fot) and not exists (select 1 from public.svep), 'allt om kunden raderas med profilen';
end $$;
-- Den publika nyckeln ska inte komma åt något.
do $$ declare t text; begin
  foreach t in array array['profil','fot','referenssko','hylla','svep','kvot','angra','bevakning','passvar'] loop
    assert not has_table_privilege('anon', 'public.' || t, 'select') and not has_table_privilege('authenticated', 'public.' || t, 'select'), t || ' går att läsa utifrån';
  end loop;
  assert not has_function_privilege('anon', 'public.dra_kvot(jsonb,int)', 'execute') and not has_function_privilege('anon', 'public.hamta_kund(text)', 'execute'), 'funktionerna går att köra utifrån';
  assert (select bool_and(relrowsecurity) from pg_class where relnamespace = 'public'::regnamespace and relkind = 'r'), 'radskydd saknas';
end $$;
select 'databasen stämmer' as resultat;
