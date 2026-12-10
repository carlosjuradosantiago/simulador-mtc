do $$
declare
  item record;
  matching_options integer;
  option_count integer;
  marked_options integer;
  marked_other integer;
  explanation constant text := 'La respuesta vigente es 30 km/h. El PDF del balotario conserva la clave anterior de 40 km/h. El límite de 30 km/h rige desde el 18 de julio de 2022 según el artículo 162.a.1 del Reglamento Nacional de Tránsito, modificado por el D. S. 025-2021-MTC.';
begin
  for item in
    select *
    from (values
      (54, 227, 228, true),
      (2356, 9225, 9226, true),
      (668, 2687, 2688, false),
      (870, 3495, 3496, false),
      (1071, 4299, 4300, false),
      (2814, 11057, 11058, false)
    ) as targets(question_id, current_option_id, previous_option_id, class_a)
  loop
    perform 1
    from public.pregunta
    where id = item.question_id
      and texto = case when item.class_a
        then 'Siempre que no exista una señal de límite de velocidad, en zonas urbanas el límite máximo de velocidad en calles y jirones es de:'
        else 'En zonas urbanas, el límite máximo de velocidad en calles y jirones es de'
      end
    for update;

    if not found then
      raise exception 'El enunciado de la pregunta % no coincide con el balotario previsto', item.question_id;
    end if;

    perform 1 from public.opcion_pregunta where id_pregunta = item.question_id for update;

    select count(*),
      count(*) filter (where
        (id = item.current_option_id and orden = 1 and texto = case when item.class_a then '30km/h.' else '30km/h' end)
        or (id = item.previous_option_id and orden = 2 and texto = case when item.class_a then '40km/h.' else '40 km/h' end)
      ),
      count(*) filter (where es_correcta),
      count(*) filter (where es_correcta and id not in (item.current_option_id, item.previous_option_id))
    into option_count, matching_options, marked_options, marked_other
    from public.opcion_pregunta
    where id_pregunta = item.question_id;

    if option_count <> 4 or matching_options <> 2 or marked_options <> 1 or marked_other <> 0 then
      raise exception 'Las alternativas de la pregunta % no coinciden con el balotario previsto', item.question_id;
    end if;

    update public.opcion_pregunta
    set es_correcta = false
    where id_pregunta = item.question_id and id = item.previous_option_id and es_correcta is distinct from false;

    update public.opcion_pregunta
    set es_correcta = true
    where id_pregunta = item.question_id and id = item.current_option_id and es_correcta is distinct from true;

    update public.pregunta
    set explicacion = explanation, actualizado_en = now()
    where id = item.question_id and explicacion is distinct from explanation;
  end loop;
end
$$;
