-- Se conserva el ID de la alternativa correcta, incluso en los intentos en curso.
do $$
declare
  item record;
  expected text[];
  before_text text[];
  saved_text text[];
  saved_explanation text;
  explanation constant text := 'En avenidas de zonas urbanas, el límite general es 50 km/h si no hay señalización ni otra restricción aplicable. El balotario histórico indicaba 60 km/h. Desde el 18 de julio de 2022 rige el artículo 162.a.2 del Reglamento Nacional de Tránsito, modificado por el D. S. 025-2021-MTC.';
begin
  for item in
    select * from (values
      (617, 2485, true),
      (669, 2693, false),
      (871, 3501, false),
      (1072, 4305, false),
      (1226, 4921, true),
      (1229, 4933, true),
      (2357, 9231, true),
      (2815, 11063, false)
    ) as targets(question_id, correct_id, has_sign_clause)
  loop
    select explicacion into saved_explanation
    from public.pregunta
    where id = item.question_id and id_tipo_examen = 2
      and texto = case when item.has_sign_clause
        then 'Siempre que no exista una señal de límite de velocidad, en zonas urbanas el límite máximo de velocidad en avenidas es de:'
        else 'En zonas urbanas, el límite máximo de velocidad en avenidas es de'
      end
    for update;
    if not found then
      raise exception 'Enunciado inesperado en la pregunta %', item.question_id;
    end if;

    before_text := case when item.has_sign_clause
      then array['30km/h.', '40km/h.', '60km/h.', '80km/h.']
      else array['30km/h', '40 km/h', '60 km/h', '80 km/h']
    end;
    expected := before_text;
    expected[3] := '50 km/h';

    perform 1 from public.opcion_pregunta where id_pregunta = item.question_id for update;
    select array_agg(texto::text order by orden) into saved_text
    from public.opcion_pregunta
    where id_pregunta = item.question_id
    having array_agg(orden::int order by orden) = array[1, 2, 3, 4]
      and array_agg(id::bigint order by orden) = array[item.correct_id - 2, item.correct_id - 1, item.correct_id, item.correct_id + 1]::bigint[]
      and array_agg(es_correcta order by orden) = array[false, false, true, false];

    if saved_text = expected and saved_explanation = explanation then
      continue;
    end if;
    if saved_text is distinct from before_text or coalesce(saved_explanation, '') !~* '^Respuesta correcta: (C\) )?60 ?km/h\.' then
      raise exception 'Clave, alternativas o explicación inesperadas en la pregunta %', item.question_id;
    end if;

    update public.opcion_pregunta set texto = expected[3]
    where id_pregunta = item.question_id and id = item.correct_id and es_correcta;
    update public.pregunta set explicacion = explanation, actualizado_en = now()
    where id = item.question_id;

    if not exists (
      select 1 from public.pregunta p
      join public.opcion_pregunta o on o.id_pregunta = p.id
      where p.id = item.question_id and p.explicacion = explanation
      having array_agg(o.texto::text order by o.orden) = expected
         and array_agg(o.id::bigint) filter (where o.es_correcta) = array[item.correct_id::bigint]
    ) then
      raise exception 'Falló la verificación de la pregunta %', item.question_id;
    end if;
  end loop;
end
$$;
