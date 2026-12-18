import { readFileSync } from 'node:fs';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { entryMetadata, getVisitorId, referrerOrigin } from '../src/utils/analytics.js';
import { resolveRemoteEnvironment } from '../src/config/remoteEnvironments.js';
import { withCurrentTrafficAnswer } from './current-traffic-answer.mjs';

const streetSpeedSource = 'https://www.gob.pe/26617-nuevos-limites-de-velocidad-en-zonas-urbanas-a-nivel-nacional';

const subjects = JSON.parse(readFileSync(new URL('./seo-question-subjects.json', import.meta.url), 'utf8'));

const categoryQuestionBank = JSON.parse(
  readFileSync(new URL('./seo-category-question-bank.json', import.meta.url), 'utf8'),
);
const categoryQuestionsBySlug = new Map(
  categoryQuestionBank.categories.map((category) => [category.slug, category.questions.map(withCurrentTrafficAnswer)]),
);
const topicQuestionBank = JSON.parse(
  readFileSync(new URL('./seo-topic-question-bank.json', import.meta.url), 'utf8'),
);
const questionPageBank = JSON.parse(
  readFileSync(new URL('./seo-question-page-bank.json', import.meta.url), 'utf8'),
);

const siteUrl = 'https://www.simuladormtc.com';
const brandName = 'Simulador MTC';
const disclaimer = 'Plataforma educativa independiente. No afiliada al Ministerio de Transportes y Comunicaciones.';
const officialMtcSource = 'https://www.gob.pe/institucion/mtc/informes-publicaciones/1928110-examen-de-conocimientos-para-postulantes-a-licencias-de-conducir';
const contentPublished = '2026-06-05';
const contentUpdate = '2026-12-18';
const trafficReview = '2026-12-15';
const homeTitle = readFileSync(new URL('../index.html', import.meta.url), 'utf8').match(/<title>Simulador MTC (20\d{2}):/);
if (!homeTitle) throw new Error('Revisa la edición del simulador en el título de portada.');
const edition = homeTitle[1];
// ponytail: update this only after a real editorial review; builds must not fake freshness.
const contentLastReviewed = '2026-08-29';
const contentLastReviewedLabel = '29 de agosto de 2026';
const organizationId = `${siteUrl}/#organization`;
const websiteId = `${siteUrl}/#website`;
const repositoryUrl = 'https://github.com/carlosjuradosantiago/simulador-mtc';
const legalName = 'CJ VERTEXLABS GROUP EIRL';
const taxId = '20614965836';
const businessAddress = 'Sector 3, Grupo 20, Manzana M, Lote 36, Villa El Salvador, Lima, Perú';
const businessPhone = '+51 987 617 635';
const businessEmail = 'admin@simuladormtc.com';
const developmentApiBaseUrl = resolveRemoteEnvironment('development').apiBaseUrl;
const productionApiBaseUrl = resolveRemoteEnvironment('production').apiBaseUrl;


function registrationHref({ category, next } = {}) {
  const params = new URLSearchParams();
  if (Number.isInteger(category) && category > 0) params.set('category', String(category));
  if (next) params.set('next', next);
  const query = params.toString();
  return `/#register${query ? `?${query}` : ''}`;
}

function modifiedOn(page) {
  if (page.type === 'Quiz' || page.sampleQuestions || page.questionDirectory || page.topicQuestions ||
      ['examen-mtc-preguntas', 'cuantas-preguntas-tiene-examen-mtc'].includes(page.slug)) return contentUpdate;
  if (page.categorySlug ||
      ['/reglas-de-transito-peru', '/senales-de-transito'].includes(page.primaryCta) ||
      ['preguntas-mtc-semaforo', 'prioridad-de-paso-examen-mtc'].includes(page.slug)) return trafficReview;
  return contentLastReviewed;
}

const indexableSpaPages = [
  {
    slug: 'materiales',
    title: 'Balotarios y materiales oficiales MTC para descargar',
    description: 'Descarga balotarios MTC por categoría y consulta las publicaciones oficiales para preparar el examen de conocimientos en Perú.',
    h1: 'Balotarios y materiales oficiales del MTC',
    intro: 'Esta biblioteca reúne las guías por categoría y dirige cada descarga a su balotario oficial para que estudies con una referencia verificable.',
    primaryCta: officialMtcSource,
    ctaText: 'Ver publicación oficial del MTC',
    secondaryCta: '/fuentes-mtc',
    secondaryCtaText: 'Revisar todas las fuentes',
    keywords: ['balotarios mtc pdf', 'materiales oficiales mtc', 'descargar balotario mtc'],
    sections: [
      ['Elige tu categoría', 'Usa la guía de A1, A2, A3 o B2 que corresponde a tu licencia antes de descargar el PDF oficial.'],
      ['Practica y contrasta', 'Resuelve preguntas en línea y vuelve al documento del MTC cuando necesites comprobar una respuesta o un cambio.'],
      ['Verifica la vigencia', 'Las normas y publicaciones pueden actualizarse; ante cualquier diferencia siempre prevalece la fuente oficial vigente.'],
    ],
    faqs: [
      ['Los balotarios son gratuitos?', 'Sí. Los enlaces dirigen a materiales públicos y a las guías gratuitas organizadas por categoría.'],
      ['Debo estudiar un balotario distinto para cada licencia?', 'Sí. El contenido específico cambia según la categoría de licencia que vas a obtener o recategorizar.'],
      ['Simulador MTC reemplaza la publicación oficial?', `No. ${disclaimer} La fuente oficial vigente siempre prevalece.`],
    ],
  },
  {
    slug: 'contacto',
    type: 'ContactPage',
    title: 'Contacto Simulador MTC | CJ VERTEXLABS GROUP EIRL',
    description: 'Contacta a CJ VERTEXLABS GROUP EIRL para soporte de Simulador MTC, consultas comerciales, privacidad o atención al usuario.',
    h1: 'Contacto de Simulador MTC',
    intro: `Simulador MTC es operado por ${legalName}. Escríbenos a ${businessEmail} o llámanos al ${businessPhone} para recibir atención.`,
    primaryCta: `mailto:${businessEmail}`,
    ctaText: 'Enviar correo',
    secondaryCta: '/libro-reclamaciones',
    secondaryCtaText: 'Abrir Libro de Reclamaciones',
    keywords: ['contacto simulador mtc', 'soporte simulador mtc', legalName],
    sections: [
      ['Correo de atención', businessEmail],
      ['Teléfono', businessPhone],
      ['Empresa responsable', `${legalName}, RUC ${taxId}, ${businessAddress}.`],
    ],
    faqs: [
      ['Quien opera Simulador MTC?', `${legalName}, identificada con RUC ${taxId}.`],
      ['Donde solicito soporte?', `Escribe a ${businessEmail} e incluye el detalle de tu consulta para poder revisarla.`],
      ['Donde presento un reclamo?', 'Puedes usar el Libro de Reclamaciones disponible desde esta misma página.'],
    ],
  },
];

const officialSources = [
  {
    id: 'balotarios',
    name: 'Examen de conocimientos para postulantes a licencias de conducir',
    publisher: 'Ministerio de Transportes y Comunicaciones',
    url: officialMtcSource,
    note: 'Publicación oficial con balotarios descargables por categoría.',
  },
  {
    id: 'exam-format',
    name: 'El MTC brinda un simulador gratuito para practicar el examen de reglas de tránsito',
    publisher: 'Ministerio de Transportes y Comunicaciones',
    url: 'https://www.gob.pe/institucion/mtc/noticias/1100676-el-mtc-brinda-un-simulador-gratuito-para-practicar-el-examen-de-reglas-de-transito-para-obtener-el-brevete',
    note: 'Confirma el formato de 40 preguntas y 40 minutos publicado por el MTC.',
  },
  {
    id: 'exam-score',
    name: 'Examen de reglas de tránsito',
    publisher: 'Ministerio de Transportes y Comunicaciones',
    url: 'https://www.gob.pe/institucion/mtc/pages/139-examen-de-reglas-de-transito',
    note: 'Duración, número de preguntas y puntaje mínimo para aprobar.',
  },
  {
    id: 'traffic-rules',
    name: 'Reglamento Nacional de Tránsito',
    publisher: 'Ministerio de Transportes y Comunicaciones',
    url: 'https://www.gob.pe/institucion/mtc/normas-legales/343919-033-2001-mtc',
    note: 'Norma base y relación de modificatorias publicadas por el MTC.',
  },
  {
    id: 'license-types',
    name: 'Tipos de licencia de conducir (brevete)',
    publisher: 'Ministerio de Transportes y Comunicaciones',
    url: 'https://www.gob.pe/262-tipos-de-licencia-de-conducir-brevete-tipos-de-licencia-de-conducir-brevete',
    note: 'Orientación oficial sobre las clases de licencia y los vehículos autorizados en cada categoría.',
  },
];

const categories = [
  {
    code: 'A-I', slug: 'a1', common: 'A1', categoryId: 25, pdf: 'balotario_A-I.pdf', exam: 'licencia A-I',
    examples: ['947368361b', 'bfa63fea23', 'a9a087edc0'],
    vehicle: 'autos y camionetas de uso particular',
    scope: 'Autoriza vehículos M1 y M2 de uso particular, vehículos de mercancías N1 y un acoplado O1.',
    focus: 'Señales, semáforos, prioridad de paso, marcas en el pavimento, adelantamiento y conducción segura de vehículos particulares.',
    advice: 'Empieza por las materias generales y alterna preguntas de señales con simulacros completos; A1 tiene un balotario propio de referencia.',
  },
  {
    code: 'A-IIA', slug: 'a2a', common: 'A2A', categoryId: 16, pdf: 'balotario_A-IIA.pdf', exam: 'licencia A-IIA',
    examples: ['4837045217', '2a7f2e10c1', '81c7a96506'],
    vehicle: 'taxis, transporte turístico y vehículos de emergencia',
    scope: 'Autoriza vehículos M1 destinados al transporte especial de pasajeros e incluye los permisos de A-I.',
    focus: 'Materias generales y reglas específicas de transporte especial, servicio de taxi, seguridad del pasajero y documentación.',
    advice: 'Practica por separado el bloque general y el bloque profesional para detectar cuál de los dos está bajando tu puntaje.',
  },
  {
    code: 'A-IIB', slug: 'a2b', common: 'A2B', categoryId: 17, pdf: 'balotario_A-IIB.pdf', exam: 'licencia A-IIB',
    examples: ['3478c98678', '2dbfa8dce3', 'a61e4b37eb'],
    vehicle: 'microbuses, minibuses y camiones medianos',
    scope: 'Autoriza vehículos M2 y M3 de hasta 6 toneladas y vehículos de mercancías N2 con remolques O1 u O2; incluye A-I y A-IIA.',
    focus: 'Transporte de personas y mercancías, pesos y categorías vehiculares, seguridad de pasajeros, documentos y materias generales.',
    advice: 'Refuerza las diferencias entre M2, M3 y N2 y luego comprueba el aprendizaje en un simulacro cronometrado de la categoría.',
  },
  {
    code: 'A-IIIA', slug: 'a3a', common: 'A3A', categoryId: 18, pdf: 'balotario_A-IIIA.pdf', exam: 'licencia A-IIIA',
    examples: ['3e7326725b', '8e95de6072', 'efc9db62dc'],
    vehicle: 'ómnibus urbanos, interurbanos y articulados',
    scope: 'Autoriza vehículos M3 de más de 6 toneladas para transporte de personas e incluye A-I, A-IIA y A-IIB.',
    focus: 'Transporte pesado de pasajeros, obligaciones del conductor profesional, seguridad, operación del vehículo y materias generales.',
    advice: 'Prioriza las preguntas sobre transporte de personas y contrástalas con las reglas generales que también forman parte del examen.',
  },
  {
    code: 'A-IIIB', slug: 'a3b', common: 'A3B', categoryId: 19, pdf: 'balotario_A-IIIB.pdf', exam: 'licencia A-IIIB',
    examples: ['4d7eace1ad', '412b915c73', '0428d97e02'],
    vehicle: 'camiones, remolcadores y volquetes',
    scope: 'Autoriza vehículos N3 para mercancías con uno o más vehículos acoplados de categoría O; incluye A-I, A-IIA y A-IIB.',
    focus: 'Carga pesada, acoplados, pesos y dimensiones, seguridad operativa, inspección del vehículo y materias generales.',
    advice: 'Separa los errores de normativa general de los errores sobre carga y vehículos N3 para que el repaso sea realmente útil.',
  },
  {
    code: 'A-IIIC', slug: 'a3c', common: 'A3C', categoryId: 20, pdf: 'balotario_A-IIIC.pdf', exam: 'licencia A-IIIC',
    examples: ['e3eae091a5', '206e2c21ab', 'aef7897311'],
    vehicle: 'ómnibus y vehículos de carga pesada',
    scope: 'Combina las autorizaciones A-IIIA y A-IIIB para transporte pesado de personas y mercancías e incluye las categorías anteriores de clase A.',
    focus: 'Normas de ómnibus y carga pesada, seguridad de pasajeros y mercancías, categorías vehiculares y responsabilidades profesionales.',
    advice: 'Alterna bloques de transporte de personas y carga; el promedio general puede ocultar que uno de los dos bloques necesita refuerzo.',
  },
  {
    code: 'B-IIA', slug: 'b2a', common: 'B2A', categoryId: 22, pdf: 'balotario_B-IIA.pdf', exam: 'licencia B-IIA',
    examples: ['fb9f23f7aa', '16d496ebf1', '1e03bb513b'],
    vehicle: 'bicimotos de categorías L1 y L2',
    scope: 'Autoriza bicimotos L1 y L2 para transporte particular de pasajeros o transporte de mercancías.',
    focus: 'Reglas para vehículos menores, casco y elementos de seguridad, circulación, documentos y materias generales de tránsito.',
    advice: 'No estudies con el balotario de auto: selecciona B2A para recibir las preguntas que corresponden a bicimotos.',
  },
  {
    code: 'B-IIB', slug: 'b2b', common: 'B2B', categoryId: 23, pdf: 'balotario_B-IIB.pdf', exam: 'licencia B-IIB',
    examples: ['2266f8c17c', 'dddaef5c37', '9877019181'],
    vehicle: 'motocicletas y motocicletas con sidecar',
    scope: 'Autoriza vehículos L3 y L4 para uso particular e incluye los permisos de B-IIA.',
    focus: 'Seguridad en motocicleta, casco, posición en la vía, maniobras, mantenimiento básico y normas para vehículos menores.',
    advice: 'Practica específicamente B2B: las preguntas para motocicleta no son iguales a las de la licencia A-I de automóvil.',
  },
  {
    code: 'B-IIC', slug: 'b2c', common: 'B2C', categoryId: 24, pdf: 'balotario_B-IIC.pdf', exam: 'licencia B-IIC',
    examples: ['024e14c8ef', 'b75424a0fa', 'd6a93b0e82'],
    vehicle: 'mototaxis y trimotos de pasajeros o mercancías',
    scope: 'Autoriza vehículos L5 para transporte público especial de pasajeros y mercancías e incluye B-IIA y B-IIB.',
    focus: 'Servicio público en vehículos menores, seguridad del pasajero, documentos, obligaciones del conductor y reglas para unidades L5.',
    advice: 'Distingue las reglas de uso particular de las obligaciones del servicio público especial antes de rendir otro simulacro.',
  },
];

const corePages = [
  {
    slug: 'metodologia-simulador-mtc',
    title: 'Entrenamiento inteligente para aprobar el examen MTC',
    description: 'Entrenamiento inteligente optimizado para ayudarte a aprobar el examen MTC a la primera: errores, preguntas nuevas, repaso y medición real.',
    h1: 'Prepárate para aprobar tu examen MTC a la primera',
    intro: 'El entrenamiento se adapta a tus resultados: refuerza tus errores, incorpora contenido nuevo y recupera lo aprendido; después usa un simulacro aleatorio y cronometrado para comprobar tu nivel real.',
    primaryCta: registrationHref(),
    ctaText: 'Empezar entrenamiento inteligente',
    secondaryCta: '/fuentes-mtc',
    secondaryCtaText: 'Revisar fuentes oficiales',
    keywords: ['metodo para aprobar examen mtc', 'metodologia simulador mtc', 'practica inteligente mtc', 'repaso examen mtc', 'preguntas oficiales mtc'],
    sections: [
      ['Una práctica que se adapta a tus resultados', 'El entrenamiento prioriza lo que más te cuesta, incorpora preguntas nuevas y recupera temas anteriores para que avances sin repetir siempre lo mismo.'],
      ['Aprende de cada error', 'Después de confirmar una respuesta verás qué marcaste, cuál era la opción correcta y una explicación que te ayuda a comprenderla.'],
      ['Repasa con intención', 'Los temas que necesitas reforzar vuelven a aparecer de forma ordenada para comprobar que los aprendiste y no solo memorizaste una alternativa.'],
      ['Comprueba tu nivel con simulacros', 'El simulacro cronometrado y aleatorio te permite revisar tus respuestas antes de entregar y muestra una medida comparable de tu preparación.'],
      ['Sigue tu progreso', 'Mi avance identifica los temas con menor acierto y muestra cómo evolucionan tus resultados a medida que completas simulacros.'],
      ['Contenido completo y por licencia', 'Los enunciados, alternativas e imágenes se muestran completos y el banco se filtra según la categoría de licencia elegida.'],
    ],
    faqs: [
      ['Simulador MTC pertenece al MTC?', disclaimer],
      ['Las preguntas se muestran completas?', 'Sí. La interfaz adapta el contenido a tu pantalla y mantiene completos el enunciado, las alternativas y las imágenes.'],
      ['El entrenamiento cambia el promedio?', 'No. El entrenamiento sirve para aprender. El promedio y la evolución se calculan únicamente con simulacros cronometrados de 40 preguntas.'],
      ['Como puedo verificar una respuesta?', 'Cada guía enlaza sus fuentes y los balotarios descargables. Ante cualquier diferencia, prevalece la publicación oficial vigente.'],
    ],
  },
  {
    slug: 'fuentes-mtc',
    title: 'Fuentes oficiales y balotarios MTC por categoría',
    description: 'Fuentes oficiales MTC y balotarios usados como referencia para estudiar el examen de conocimientos de licencia de conducir en Peru.',
    h1: 'Fuentes oficiales MTC para estudiar el examen de conocimientos',
    intro: 'Para prepararte con criterio, combina practica online con la revision de publicaciones oficiales. Esta pagina centraliza la referencia publica del MTC y los balotarios descargables por categoria.',
    primaryCta: officialMtcSource,
    ctaText: 'Ver publicacion oficial',
    keywords: ['fuentes oficiales mtc', 'balotario oficial mtc', 'examen conocimientos mtc gob pe'],
    sections: [
      ['Publicacion oficial', 'El MTC publica material de examen de conocimientos para postulantes a licencias de conducir. Revisa la fuente oficial para confirmar vigencia.'],
      ['Uso educativo', 'Simulador MTC organiza practica, explicaciones y recursos para estudiar, pero no reemplaza a la normativa o comunicados oficiales.'],
      ['Actualizacion constante', 'Cuando el MTC publica cambios o nuevos balotarios, conviene revisar las preguntas y reforzar los temas afectados.'],
    ],
    faqs: [
      ['Cual es la fuente oficial?', `La publicacion oficial se encuentra en ${officialMtcSource}.`],
      ['Simulador MTC pertenece al MTC?', disclaimer],
      ['Por que enlazar fuentes oficiales?', 'Porque el usuario debe poder validar informacion normativa y fecha de publicacion antes de rendir su examen.'],
    ],
  },
  {
    slug: 'examen-mtc-preguntas',
    title: 'Examen de reglas MTC: 40 preguntas y simulacro en Perú',
    description: 'El examen de reglas MTC tiene 40 preguntas y dura hasta 40 minutos. Apruebas con 35 aciertos. Prueba 5 preguntas gratis sin cuenta o elige tu categoría.',
    h1: 'Examen de reglas MTC: preguntas y simulacro',
    intro: 'Para aprobar necesitas al menos 35 respuestas correctas de 40. Puedes fallar hasta cinco si aciertas las demás. Para un auto particular, empieza por A1. Si postulas a otra licencia, busca tu categoría abajo.',
    primaryCta: '/practica-invitado/25',
    ctaText: 'Probar 5 preguntas A1 sin cuenta',
    secondaryCta: '#practicar-licencia',
    secondaryCtaText: 'Elegir otra categoría',
    question: {
      ...categoryQuestionsBySlug.get('a1').find(question => question.number === 37),
      explanation: 'Si te acercas a la entrada, debes ceder el paso a quien ya circula dentro de la rotonda.',
    },
    keywords: ['preguntas examen mtc', 'examen de conocimientos mtc', 'preguntas licencia de conducir peru'],
    sections: [],
    faqs: [
      ['¿El examen de reglas y el de conocimientos son el mismo?', 'Sí. Es la evaluación teórica para obtener el brevete en Perú. El examen de manejo evalúa la conducción práctica y es una prueba distinta.'],
      ['¿Cuántas preguntas puedo fallar?', 'Hasta cinco de las 40 si aciertas las otras 35. Con seis errores solo podrías alcanzar 34 aciertos.'],
      ['¿Qué diferencia hay entre balotario y simulacro?', 'El balotario reúne las preguntas de referencia en un PDF. En el simulacro respondes 40 preguntas con tiempo limitado y revisas tus resultados al final.'],
      ['¿Para qué sirve la práctica sin cuenta?', 'Permite probar cinco preguntas de tu categoría y reconocer qué necesitas repasar. No equivale al examen oficial ni acredita su aprobación.'],
    ],
  },
  {
    slug: 'senales-de-transito',
    title: 'Señales de tránsito MTC: tipos y preguntas del examen',
    description: 'Aprende a reconocer senales de transito para el examen MTC y practica preguntas con explicacion inmediata.',
    h1: 'Senales de transito para el examen MTC',
    intro: 'Las senales suelen decidir muchas preguntas del examen. La clave es reconocer el tipo de senal y la conducta que exige al conductor.',
    primaryCta: '/',
    ctaText: 'Practicar en el simulador',
    keywords: ['senales de transito mtc', 'senales reglamentarias', 'examen de manejo senales'],
    sections: [
      ['Reglamentarias', 'Indican obligaciones, prohibiciones o restricciones. Si una pregunta muestra borde rojo o simbolos de prohibicion, debes identificar la conducta exigida.'],
      ['Preventivas', 'Advierten riesgos en la via. Suelen pedir reducir velocidad, aumentar atencion o anticipar una maniobra segura.'],
      ['Informativas', 'Orientan sobre servicios, destinos o condiciones de la ruta; no siempre implican detenerse o cambiar de carril.'],
    ],
    faqs: [
      ['Como estudiar senales de transito?', 'Agrupa las senales por funcion y practica preguntas hasta reconocer que accion pide cada una.'],
      ['Las senales tienen imagenes en el simulador?', 'Algunas preguntas incluyen imagenes asociadas para practicar interpretacion visual.'],
      ['Que senales son mas importantes?', 'Las de prohibicion, prioridad, velocidad, cruce, zona escolar y advertencias de peligro suelen ser muy frecuentes.'],
    ],
  },
  {
    slug: 'reglas-de-transito-peru',
    title: 'Reglas de transito en Peru para aprobar el examen MTC',
    description: 'Repasa reglas de transito en Peru: prioridades, adelantamiento, semaforos, velocidad, licencias y seguridad vial.',
    h1: 'Reglas de transito en Peru para el examen MTC',
    intro: 'Las reglas de transito no se aprenden solo memorizando respuestas. Hay que entender la prioridad de seguridad: prevenir riesgo, respetar senales y actuar con prudencia.',
    primaryCta: '/clases',
    ctaText: 'Ver clases',
    keywords: ['reglas de transito peru', 'normas de transito mtc', 'examen de reglas de transito'],
    sections: [
      ['Prioridad y preferencia', 'Identifica quien debe ceder el paso, cuando detenerse y como actuar en intersecciones con o sin senalizacion.'],
      ['Adelantamiento y carriles', 'Distingue lineas continuas, discontinuas, doble linea y condiciones donde adelantar esta prohibido o permitido.'],
      ['Semaforos y velocidad', 'Repasa luz roja, ambar, verde, intermitentes y limites de velocidad segun tipo de via o zona.'],
    ],
    faqs: [
      ['Cual es la mejor forma de repasar reglas?', 'Responde preguntas por tema, lee la explicacion y vuelve a practicar solo las que fallaste.'],
      ['Las reglas cambian?', 'Pueden actualizarse, por eso conviene revisar fuentes oficiales y balotarios vigentes.'],
      ['El simulador reemplaza estudiar el reglamento?', 'No. Es una herramienta de practica que complementa la lectura de normas y material oficial.'],
    ],
  },
];

const articlePages = [
  {
    type: 'Article',
    slug: 'como-aprobar-examen-mtc',
    title: 'Como aprobar el examen MTC: plan de estudio practico',
    description: 'Plan de estudio para aprobar el examen MTC de conocimientos con practica por temas, simulacros y repaso de errores frecuentes.',
    h1: 'Como aprobar el examen MTC de conocimientos',
    intro: 'Aprobar el examen MTC depende menos de memorizar opciones y mas de practicar con orden: primero entender senales y reglas, luego medir errores y reforzar los temas con menor porcentaje.',
    primaryCta: '/',
    ctaText: 'Practicar con simulador',
    keywords: ['como aprobar examen mtc', 'examen mtc', 'simulador mtc', 'licencia de conducir peru'],
    sections: [
      ['1. Empieza por los temas base', 'Repasa senales reglamentarias, preventivas e informativas; despues avanza a prioridad de paso, semaforos, adelantamiento, velocidad y seguridad vial.'],
      ['2. Practica como si fuera el examen', 'Responde un simulacro completo sin mirar respuestas. Al terminar, revisa correctas, incorrectas y pendientes para saber que tema esta bajando tu puntaje.'],
      ['3. No memorices sin entender', 'Lee la explicacion de cada error. Si entiendes por que una opcion es insegura o contraria a la norma, es mas facil responder bien cuando la pregunta cambia de forma.'],
    ],
    faqs: [
      ['Cuanto tiempo estudiar para el examen MTC?', 'Depende de tu base, pero conviene estudiar en bloques cortos diarios y repetir los temas donde fallas mas.'],
      ['Que tema debo estudiar primero?', 'Senales de transito y reglas de circulacion suelen ser buenos puntos de partida porque aparecen en muchas preguntas.'],
      ['Es suficiente hacer un solo simulacro?', 'No. Lo ideal es hacer varios intentos y revisar los errores antes de volver a practicar.'],
    ],
  },
  {
    type: 'Article',
    slug: 'cuantas-preguntas-tiene-examen-mtc',
    title: '¿Cuántas preguntas tiene el examen MTC? Puntaje y tiempo',
    description: 'Son 40 preguntas en un máximo de 40 minutos. Necesitas 35 aciertos para aprobar el examen MTC. Calcula tu margen de error y prueba tu ritmo.',
    h1: '¿Cuántas preguntas tiene el examen MTC?',
    intro: 'El examen tiene 40 preguntas. Con 35 respuestas correctas apruebas: puedes fallar cinco si aciertas las otras 35. Si solo consigues 34, te falta una respuesta correcta.',
    primaryCta: '/examen-mtc-preguntas',
    ctaText: 'Practicar por categoría',
    secondaryCta: '/preguntas-mtc',
    secondaryCtaText: 'Buscar una pregunta',
    keywords: ['cuantas preguntas tiene el examen mtc', 'examen de conocimientos mtc', 'preguntas mtc'],
    sections: [
      ['¿Cuánto tiempo tengo?', 'Dispones de hasta 40 minutos en total. Un minuto por pregunta es una referencia para organizarte, no un límite individual.'],
      ['¿Cómo mido mi avance?', 'Si ya respondiste 20 preguntas y llevas 17 minutos, te quedan 23 minutos para las otras 20. Intenta reservar unos minutos para revisar tus dudas.'],
      ['¿Qué repaso primero?', 'Si acertaste 32 y fallaste ocho, necesitas al menos tres aciertos más. Agrupa tus errores por tema y repasa primero el que más se repita.'],
    ],
    faqs: [
      ['Debo practicar preguntas al azar o por tema?', 'Haz ambas cosas: por tema para aprender y al azar para simular el examen.'],
      ['Que hago si bajo mi puntaje?', 'Revisa los temas fallados, lee explicaciones y repite solo ese bloque antes de otro simulacro completo.'],
      ['Donde verifico informacion oficial?', `En publicaciones y canales oficiales como ${officialMtcSource}.`],
    ],
  },
  {
    type: 'Article',
    slug: 'balotario-mtc-pdf',
    title: 'Balotario MTC PDF: descarga por categoria y estudia mejor',
    description: 'Descarga balotarios MTC en PDF por categoria y aprende como combinarlos con simulacros y explicaciones para estudiar mejor.',
    h1: 'Balotario MTC PDF por categoria',
    intro: 'El PDF del balotario sirve para estudiar sin conexion, pero el aprendizaje mejora cuando alternas lectura, practica y revision de errores.',
    primaryCta: '/fuentes-mtc',
    ctaText: 'Ver fuentes y PDF',
    keywords: ['balotario mtc pdf', 'balotario mtc a1 pdf', 'pdf examen mtc', 'balotario oficial mtc'],
    sections: [
      ['Descarga el PDF correcto', 'Elige el balotario de tu categoria de licencia: A1, A2A, A2B, A3A, A3B, A3C o categorias B segun corresponda.'],
      ['Marca preguntas dudosas', 'Mientras lees el PDF, separa las preguntas donde no puedes justificar la respuesta. Esas deben ir primero a practica.'],
      ['Complementa con simulador', 'El simulador te da retroalimentacion inmediata y resultados por tema, algo que el PDF por si solo no muestra.'],
    ],
    faqs: [
      ['El balotario PDF es suficiente?', 'Ayuda bastante, pero practicar con explicaciones mejora la retencion.'],
      ['Puedo descargar todos los PDF?', 'Si. La pagina de fuentes y el panel principal incluyen accesos a los balotarios por categoria.'],
      ['Simulador MTC es oficial?', disclaimer],
    ],
  },
  {
    type: 'Article',
    slug: 'preguntas-frecuentes-examen-mtc',
    title: 'Preguntas frecuentes del examen MTC antes de rendir',
    description: 'Respuestas a dudas frecuentes sobre el examen MTC de conocimientos, practica, balotarios y preparacion por categoria.',
    h1: 'Preguntas frecuentes del examen MTC',
    intro: 'Antes de rendir, muchos postulantes tienen las mismas dudas: que estudiar, como practicar, como saber si estan listos y donde revisar fuentes oficiales.',
    primaryCta: '/examen-mtc-preguntas',
    ctaText: 'Practicar preguntas',
    keywords: ['preguntas frecuentes examen mtc', 'dudas examen mtc', 'examen de conocimientos mtc'],
    sections: [
      ['Que debo llevar al examen', 'Los requisitos operativos dependen del tramite y del centro autorizado. Verifica la informacion vigente antes de asistir.'],
      ['Como saber si estoy listo', 'Si puedes explicar por que la respuesta correcta es correcta y mantienes buen porcentaje por tema, estas mejor preparado.'],
      ['Que hacer el ultimo dia', 'Evita aprender todo de cero. Repasa errores frecuentes, senales y reglas de prioridad con practicas cortas.'],
    ],
    faqs: [
      ['Puedo practicar desde mi celular?', 'Si. La plataforma esta pensada para estudiar desde celular o computadora.'],
      ['Debo estudiar todas las categorias?', 'No. Prioriza la categoria de licencia que vas a obtener o revalidar.'],
      ['La pagina reemplaza la informacion oficial?', 'No. Es una plataforma educativa independiente.'],
    ],
  },
  {
    type: 'Article',
    slug: 'senales-reglamentarias-mtc',
    title: 'Senales reglamentarias MTC: como reconocerlas en el examen',
    description: 'Aprende a reconocer senales reglamentarias para el examen MTC y evita errores comunes de prohibicion, obligacion y prioridad.',
    h1: 'Senales reglamentarias para el examen MTC',
    intro: 'Las senales reglamentarias indican obligaciones, restricciones o prohibiciones. En el examen, suelen exigir una accion clara del conductor.',
    primaryCta: '/senales-de-transito',
    ctaText: 'Estudiar senales',
    keywords: ['senales reglamentarias mtc', 'senales de transito examen mtc', 'senales de prohibicion'],
    sections: [
      ['Como identificarlas', 'Muchas senales reglamentarias usan borde rojo, simbolos de prohibicion o mensajes de obligacion. La forma y color orientan la respuesta.'],
      ['Que pregunta el examen', 'Puede pedir el significado de una senal, la conducta correcta o la consecuencia de no respetarla.'],
      ['Error frecuente', 'Elegir una respuesta solo por memoria visual sin leer si la senal prohible, obliga o restringe una maniobra.'],
    ],
    faqs: [
      ['Todas las senales rojas son de prohibicion?', 'No siempre. Revisa el simbolo y el mensaje exacto antes de responder.'],
      ['Como practicar senales?', 'Agrupa por funcion y responde preguntas con imagen hasta reconocer la conducta exigida.'],
      ['Se deben memorizar los nombres?', 'Ayuda, pero lo mas importante es saber que accion debe tomar el conductor.'],
    ],
  },
  {
    type: 'Article',
    slug: 'senales-preventivas-mtc',
    title: 'Senales preventivas MTC: claves para responder bien',
    description: 'Guia de senales preventivas para el examen MTC: advertencias, riesgos en la via y respuesta segura del conductor.',
    h1: 'Senales preventivas para el examen MTC',
    intro: 'Las senales preventivas anticipan un riesgo. La respuesta correcta normalmente apunta a reducir velocidad, aumentar atencion y conducir con prudencia.',
    primaryCta: '/senales-de-transito',
    ctaText: 'Practicar senales',
    keywords: ['senales preventivas mtc', 'senales de advertencia', 'examen mtc senales preventivas'],
    sections: [
      ['Que comunican', 'Advierten curvas, cruces, peatones, zonas escolares, pendientes, animales, obras u otros peligros potenciales.'],
      ['Como responder', 'Piensa en una conducta preventiva: disminuir velocidad, conservar distancia y prepararte para maniobrar con seguridad.'],
      ['Distractores comunes', 'Opciones que ordenan detenerse siempre o acelerar suelen ser incorrectas si la senal solo advierte riesgo.'],
    ],
    faqs: [
      ['Una senal preventiva obliga a detenerse?', 'No necesariamente. Advierte un peligro para que adaptes tu conduccion.'],
      ['Que color suelen tener?', 'Depende del diseno oficial, pero el sentido principal es advertir y prevenir.'],
      ['Como diferencio preventiva de reglamentaria?', 'La preventiva advierte riesgo; la reglamentaria impone una obligacion o prohibicion.'],
    ],
  },
  {
    type: 'Article',
    slug: 'preguntas-mtc-semaforo',
    title: 'Preguntas MTC sobre semáforos y luces intermitentes',
    description: 'Repasa preguntas MTC sobre semaforos, luz ambar, luz roja, luz verde y conducta segura en intersecciones.',
    h1: 'Preguntas MTC sobre semaforo',
    intro: 'Las preguntas de semaforo suelen parecer faciles, pero fallan cuando la opcion incluye condiciones como interseccion, velocidad, ubicacion o seguridad.',
    primaryCta: '/examen-mtc-preguntas',
    ctaText: 'Practicar semaforos',
    keywords: ['preguntas mtc semaforo', 'luz ambar examen mtc', 'semaforo examen de manejo'],
    sections: [
      ['Luz roja', 'Exige detenerse antes de la linea o zona de cruce, salvo reglas especificas vigentes que debes verificar oficialmente.'],
      ['Luz ambar', 'Advierte cambio de fase. La conducta segura depende de si puedes detenerte sin riesgo antes de ingresar a la interseccion.'],
      ['Luz verde', 'Permite avanzar, pero no elimina la obligacion de observar peatones, vehiculos y condiciones de seguridad.'],
    ],
    faqs: [
      ['La luz ambar significa acelerar?', 'No. Normalmente advierte precaucion y cambio de fase; acelerar puede ser inseguro.'],
      ['Puedo avanzar con verde siempre?', 'Solo si la via esta libre y no bloqueas la interseccion.'],
      ['Por que se fallan estas preguntas?', 'Porque muchos responden por impulso y no leen la condicion completa.'],
    ],
  },
  {
    type: 'Article',
    slug: 'prioridad-de-paso-examen-mtc',
    title: 'Prioridad de paso en el examen MTC: cruces y peatones',
    description: 'Aprende como responder preguntas MTC sobre prioridad de paso, intersecciones, peatones y preferencia vehicular.',
    h1: 'Prioridad de paso en el examen MTC',
    intro: 'La prioridad de paso evalua si sabes evitar conflictos en intersecciones y zonas de cruce. La respuesta correcta suele proteger al usuario mas vulnerable y respetar la senalizacion.',
    primaryCta: '/reglas-de-transito-peru',
    ctaText: 'Repasar reglas',
    keywords: ['prioridad de paso examen mtc', 'preferencia de paso mtc', 'intersecciones mtc'],
    sections: [
      ['Mira la senalizacion primero', 'Semaforos, senales de pare, ceda el paso y marcas viales definen la conducta antes que la costumbre del conductor.'],
      ['Identifica usuarios vulnerables', 'Peatones, escolares y ciclistas requieren mayor precaucion, especialmente en zonas de cruce o baja visibilidad.'],
      ['Evita respuestas absolutas', 'Palabras como siempre o nunca pueden ser distractores si la pregunta tiene condiciones especificas.'],
    ],
    faqs: [
      ['Que hacer en una interseccion sin senales?', 'Actua con prudencia, reduce velocidad y aplica reglas de preferencia vigentes.'],
      ['El peaton siempre tiene prioridad?', 'En zonas y condiciones reguladas debes extremar precaucion y respetar la preferencia que corresponda.'],
      ['Como practicar este tema?', 'Responde casos de intersecciones y explica en voz alta quien debe ceder y por que.'],
    ],
  },
  {
    type: 'Article',
    slug: 'adelantamiento-linea-continua-mtc',
    title: 'Adelantamiento y linea continua en preguntas MTC',
    description: 'Guia para responder preguntas MTC sobre adelantamiento, linea continua, linea discontinua y doble linea amarilla.',
    h1: 'Adelantamiento y linea continua en el examen MTC',
    intro: 'Las preguntas de adelantamiento mezclan marcas viales, visibilidad y seguridad. Aprende a leer la linea de tu lado y la condicion de la via.',
    primaryCta: '/reglas-de-transito-peru',
    ctaText: 'Practicar reglas',
    keywords: ['adelantamiento linea continua mtc', 'doble linea amarilla mtc', 'preguntas mtc adelantamiento'],
    sections: [
      ['Linea continua', 'Generalmente indica que no debes cruzarla ni adelantar desde ese lado, porque la maniobra puede ser peligrosa o prohibida.'],
      ['Linea discontinua', 'Puede permitir adelantamiento si la visibilidad, distancia y condiciones de seguridad lo permiten.'],
      ['Doble linea combinada', 'Debes atender la linea que esta de tu lado: si es continua, no adelantar; si es discontinua, la maniobra puede permitirse con seguridad.'],
    ],
    faqs: [
      ['Puedo adelantar si veo espacio?', 'No basta ver espacio; tambien debes revisar marcas, senales, visibilidad y seguridad.'],
      ['Que significa doble linea amarilla?', 'Separa sentidos de circulacion y puede incluir restricciones segun el trazo de cada lado.'],
      ['Por que este tema confunde?', 'Porque la opcion correcta depende de la linea que corresponde a tu sentido de circulacion.'],
    ],
  },
  {
    type: 'Article',
    slug: 'manejo-defensivo-examen-mtc',
    title: 'Manejo defensivo para el examen MTC: tecnicas clave',
    description: 'Repasa manejo defensivo para el examen MTC: distancia, anticipacion, velocidad segura y respuesta ante riesgos.',
    h1: 'Manejo defensivo para el examen MTC',
    intro: 'El manejo defensivo no es solo teoria. En el examen aparece como decisiones concretas para anticipar riesgos y evitar accidentes.',
    primaryCta: '/clases',
    ctaText: 'Ver clases',
    keywords: ['manejo defensivo examen mtc', 'seguridad vial mtc', 'conduccion preventiva'],
    sections: [
      ['Anticipa riesgos', 'Observa mas alla del vehiculo de adelante, identifica peatones, cruces, cambios de carril y zonas de poca visibilidad.'],
      ['Mantén distancia', 'La distancia de seguridad te da tiempo para frenar y evitar choques por alcance.'],
      ['Adapta velocidad', 'La velocidad segura no siempre es la maxima permitida; depende del clima, via, trafico y visibilidad.'],
    ],
    faqs: [
      ['Que es manejar defensivamente?', 'Conducir anticipando errores propios y ajenos para reducir riesgos.'],
      ['El examen pregunta teoria o casos?', 'Puede preguntar definiciones y tambien situaciones practicas.'],
      ['Como estudio este tema?', 'Relaciona cada respuesta con la conducta mas segura y preventiva.'],
    ],
  },
  {
    type: 'Article',
    slug: 'mecanica-basica-examen-mtc',
    title: 'Mecanica basica para el examen MTC: que estudiar',
    description: 'Temas de mecanica basica para el examen MTC: luces, frenos, neumaticos, mantenimiento preventivo y seguridad.',
    h1: 'Mecanica basica para el examen MTC',
    intro: 'La mecanica basica evalua si reconoces condiciones minimas de seguridad del vehiculo antes y durante la conduccion.',
    primaryCta: '/clases',
    ctaText: 'Estudiar mecanica basica',
    keywords: ['mecanica basica examen mtc', 'preguntas mecanica mtc', 'mantenimiento vehicular examen'],
    sections: [
      ['Luces y visibilidad', 'Debes saber para que sirven luces altas, bajas, direccionales, emergencia y freno, ademas de usarlas sin encandilar.'],
      ['Frenos y neumaticos', 'Frenos en mal estado o llantas desgastadas aumentan distancia de frenado y riesgo de accidente.'],
      ['Mantenimiento preventivo', 'Revisar niveles, luces, presion de neumaticos y documentos evita fallas y sanciones.'],
    ],
    faqs: [
      ['Necesito saber reparar un motor?', 'No a nivel mecanico profundo; el examen suele enfocarse en seguridad y mantenimiento basico.'],
      ['Que revisar antes de conducir?', 'Luces, frenos, llantas, espejos, combustible, documentos y condiciones generales.'],
      ['Por que entra mecanica en el examen?', 'Porque el estado del vehiculo influye directamente en la seguridad vial.'],
    ],
  },
  {
    type: 'Article',
    slug: 'primeros-auxilios-examen-mtc',
    title: 'Primeros auxilios para el examen MTC: respuestas seguras',
    description: 'Aprende primeros auxilios para el examen MTC: seguridad de escena, comunicacion de emergencia y ayuda inicial responsable.',
    h1: 'Primeros auxilios para el examen MTC',
    intro: 'Las preguntas de primeros auxilios buscan comprobar que actuaras sin aumentar el riesgo para la victima, otros usuarios o para ti.',
    primaryCta: '/clases',
    ctaText: 'Estudiar primeros auxilios',
    keywords: ['primeros auxilios examen mtc', 'emergencias examen mtc', 'seguridad de escena'],
    sections: [
      ['Asegura la escena', 'Antes de ayudar, verifica que no haya riesgo de atropello, incendio, derrame u otra amenaza inmediata.'],
      ['Pide ayuda', 'Comunica la emergencia a los servicios correspondientes y brinda ubicacion clara.'],
      ['Evita maniobras peligrosas', 'No muevas a una persona lesionada salvo peligro inminente, porque puedes agravar lesiones.'],
    ],
    faqs: [
      ['Que hago primero en un accidente?', 'Proteger la escena, avisar y ayudar segun tus capacidades sin exponerte.'],
      ['Debo mover al herido?', 'Solo si existe peligro inmediato que obliga a retirarlo de la zona.'],
      ['Por que estudiar primeros auxilios?', 'Porque una respuesta inicial correcta puede reducir danos mientras llega ayuda especializada.'],
    ],
  },
  {
    type: 'Article',
    slug: 'revalidacion-licencia-mtc-examen',
    title: 'Revalidacion de licencia MTC: como prepararte para el examen',
    description: 'Consejos para prepararte si debes rendir examen de conocimientos en una revalidacion de licencia MTC.',
    h1: 'Revalidacion de licencia MTC y examen de conocimientos',
    intro: 'Si vas a revalidar, no confies solo en la experiencia manejando. El examen mide conocimiento de reglas, senales y seguridad segun criterios vigentes.',
    primaryCta: '/',
    ctaText: 'Practicar ahora',
    keywords: ['revalidacion licencia mtc examen', 'examen revalidacion licencia conducir', 'simulador mtc revalidacion'],
    sections: [
      ['Actualiza tus reglas', 'Algunas normas o criterios pueden cambiar. Revisa material vigente antes de rendir.'],
      ['Detecta habitos incorrectos', 'La experiencia ayuda, pero tambien puede consolidar costumbres contrarias a la norma. Practicar revela esos errores.'],
      ['Refuerza por tema', 'Si fallas en senales o prioridad, practica ese bloque antes de hacer otro simulacro completo.'],
    ],
    faqs: [
      ['Revalidar significa estudiar menos?', 'No necesariamente. Debes estar actualizado y responder segun la norma, no solo por costumbre.'],
      ['Que temas repasar para revalidacion?', 'Senales, reglas de circulacion, seguridad vial, infracciones y mantenimiento basico.'],
      ['Donde verifico requisitos?', 'Consulta fuentes oficiales y el centro autorizado correspondiente.'],
    ],
  },
  {
    type: 'Article',
    slug: 'temas-mas-dificiles-examen-mtc',
    title: 'Temas mas dificiles del examen MTC y como reforzarlos',
    description: 'Identifica temas dificiles del examen MTC: senales, prioridad, adelantamiento, semaforos, mecanica y primeros auxilios.',
    h1: 'Temas mas dificiles del examen MTC',
    intro: 'Muchos postulantes fallan no por falta de estudio, sino por no saber que tema exacto les esta costando. Separar los errores por bloque acelera el repaso.',
    primaryCta: '/resultados',
    ctaText: 'Revisar resultados',
    keywords: ['temas dificiles examen mtc', 'errores examen mtc', 'como estudiar mtc'],
    sections: [
      ['Senales parecidas', 'Confundir senales reglamentarias, preventivas e informativas puede cambiar completamente la respuesta.'],
      ['Prioridad y adelantamiento', 'Son temas con condiciones: senales, lineas, visibilidad, sentido de circulacion y seguridad.'],
      ['Preguntas de emergencia', 'Primeros auxilios y manejo defensivo requieren elegir la accion mas segura, no la mas rapida.'],
    ],
    faqs: [
      ['Como se que tema debo reforzar?', 'Revisa el porcentaje por tema despues de cada simulacro.'],
      ['Debo repetir todo el balotario?', 'No siempre. Primero repite los bloques donde fallaste.'],
      ['Que hago si fallo muchas senales?', 'Estudia por tipo de senal y practica con imagenes hasta reconocer la accion correcta.'],
    ],
  },
];

const manualQuestionPages = [
  {
    type: 'Quiz',
    slug: 'luz-ambar-semaforo-pregunta-mtc',
    categorySlug: 'a1',
    title: 'Luz ámbar del semáforo: respuesta del balotario MTC',
    description: 'Conoce qué significa la luz ámbar del semáforo según la pregunta 6 del balotario MTC A-I y practica sus cuatro alternativas.',
    h1: '¿Qué significa la luz ámbar del semáforo?',
    intro: 'Debes detenerte antes de ingresar a la intersección si tu velocidad y ubicación lo permiten. Si ya no es posible detenerte con seguridad, cruza y despeja la intersección.',
    primaryCta: '/practica-invitado/25',
    ctaText: 'Probar 5 preguntas sin cuenta',
    keywords: ['luz ámbar semáforo mtc', 'pregunta semáforo amarillo mtc', 'balotario mtc a1 pregunta 6'],
    question: {
      number: 6,
      text: 'El color ámbar o amarillo del semáforo significa que:',
      options: [
        'Los vehículos deben avanzar.',
        'Los vehículos deben detenerse.',
        'Los vehículos deben acelerar la marcha.',
        'Los vehículos deben detenerse antes de ingresar a la intersección si su velocidad y ubicación lo permiten; de lo contrario, deberán cruzar y despejar la intersección.',
      ],
      correctAnswer: 'Los vehículos deben detenerse antes de ingresar a la intersección si su velocidad y ubicación lo permiten; de lo contrario, deberán cruzar y despejar la intersección.',
      explanation: 'La luz ámbar es una advertencia de cambio. No ordena acelerar y tampoco exige una frenada peligrosa cuando el vehículo ya está demasiado cerca para detenerse con seguridad.',
    },
    sections: [
      ['Regla para recordar', 'Ámbar significa prevención: detente si puedes hacerlo con seguridad antes de la intersección; si no puedes, termina de cruzar y deja libre el cruce.'],
      ['Error frecuente', 'Elegir solo “deben detenerse” deja fuera la excepción que contempla la ubicación y velocidad del vehículo. La alternativa completa es la correcta.'],
      ['Fuente de la pregunta', 'Corresponde a la pregunta 6 del balotario A-I publicado por el MTC. Puedes abrir el PDF enlazado en esta página para comprobar el texto.'],
    ],
    faqs: [
      ['La luz ámbar significa acelerar?', 'No. Advierte que la señal cambiará y exige decidir con seguridad antes de entrar a la intersección.'],
      ['Debo frenar aunque ya esté dentro de la intersección?', 'No debes quedar detenido bloqueando el cruce. Si ya ingresaste, debes despejar la intersección.'],
      ['Esta pregunta corresponde a A1?', 'Sí. Está identificada como la pregunta 6 del balotario A-I usado como fuente.'],
    ],
  },
  {
    type: 'Quiz',
    slug: 'flecha-verde-semaforo-pregunta-mtc',
    categorySlug: 'a1',
    title: 'Flecha verde del semáforo: respuesta del balotario MTC',
    description: 'Aprende qué indica una flecha verde del semáforo según la pregunta 8 del balotario MTC A-I y evita una respuesta incompleta.',
    h1: '¿Qué indica una flecha verde en un semáforo?',
    intro: 'Puedes continuar con precaución únicamente en la dirección de la flecha y desde el carril que esa flecha controla.',
    primaryCta: '/practica-invitado/25',
    ctaText: 'Probar 5 preguntas sin cuenta',
    keywords: ['flecha verde semáforo mtc', 'qué indica flecha verde semáforo', 'balotario mtc a1 pregunta 8'],
    question: {
      number: 8,
      text: '¿Qué indica una flecha verde en un semáforo vehicular?',
      options: [
        'Se puede continuar con precaución únicamente en la dirección de la flecha y desde el carril que esta flecha controla.',
        'No está permitida la circulación en el sentido que indica la flecha.',
        'Se debe respetar únicamente la luz circular.',
        'Ninguna de las alternativas es correcta.',
      ],
      correctAnswer: 'Se puede continuar con precaución únicamente en la dirección de la flecha y desde el carril que esta flecha controla.',
      explanation: 'La autorización no vale para cualquier carril ni para otra dirección. Debes seguir el sentido de la flecha y mantener precaución antes de avanzar.',
    },
    sections: [
      ['Qué autoriza', 'La flecha verde permite avanzar solo hacia donde apunta. No convierte en libre cualquier otro movimiento de la intersección.'],
      ['Qué carril debe usarla', 'La indicación corresponde al carril controlado por esa flecha. Antes de avanzar, comprueba peatones y condiciones del cruce.'],
      ['Fuente de la pregunta', 'Corresponde a la pregunta 8 del balotario A-I publicado por el MTC y enlazado como PDF en esta página.'],
    ],
    faqs: [
      ['Puedo avanzar en otra dirección si veo una flecha verde?', 'No por efecto de esa flecha. La autorización se limita a la dirección que indica.'],
      ['La flecha verde elimina la precaución?', 'No. La respuesta oficial incluye expresamente que se debe continuar con precaución.'],
      ['Esta pregunta es del balotario A-I?', 'Sí. Figura como la pregunta 8 en el material A-I usado como fuente.'],
    ],
  },
  {
    type: 'Quiz',
    slug: 'linea-amarilla-discontinua-pregunta-mtc',
    categorySlug: 'a1',
    title: 'Línea amarilla discontinua: respuesta del balotario MTC',
    description: 'Conoce cuándo se puede cruzar una línea central amarilla discontinua según la pregunta 5 del balotario MTC A-I.',
    h1: '¿Qué significa una línea amarilla central discontinua?',
    intro: 'Está permitido cruzar al otro carril para adelantar únicamente cuando sea seguro hacerlo.',
    primaryCta: '/practica-invitado/25',
    ctaText: 'Probar 5 preguntas sin cuenta',
    keywords: ['línea amarilla discontinua mtc', 'adelantamiento línea discontinua', 'balotario mtc a1 pregunta 5'],
    question: {
      number: 5,
      text: 'En las vías, las marcas en el pavimento que son del tipo central discontinua y de color amarillo significan que:',
      options: [
        'Está permitido cruzar al otro carril para el adelantamiento vehicular, si es que es seguro hacerlo.',
        'No está permitido cruzar al otro carril para el adelantamiento vehicular.',
        'Se está reduciendo el ancho de la calzada de la vía por donde se circula.',
        'Se está frente a un lugar de cruce peatonal.',
      ],
      correctAnswer: 'Está permitido cruzar al otro carril para el adelantamiento vehicular, si es que es seguro hacerlo.',
      explanation: 'La discontinuidad permite cruzar la marca, pero no garantiza que la maniobra sea segura. Antes de adelantar debes comprobar visibilidad, distancia y ausencia de prohibiciones adicionales.',
    },
    sections: [
      ['Condición indispensable', 'La respuesta no termina en “está permitido”. Solo puedes cruzar cuando la maniobra sea segura y no exista otra señal que la prohíba.'],
      ['No la confundas', 'Una línea central continua tiene una restricción distinta. Observa primero si la marca es continua o discontinua antes de responder.'],
      ['Fuente de la pregunta', 'Corresponde a la pregunta 5 del balotario A-I publicado por el MTC y disponible desde esta página.'],
    ],
    faqs: [
      ['Siempre puedo adelantar con línea amarilla discontinua?', 'No. La posibilidad depende de que la maniobra sea segura y de que no exista otra prohibición.'],
      ['La línea discontinua indica un cruce peatonal?', 'No. Esa alternativa no corresponde al significado de una línea central amarilla discontinua.'],
      ['Dónde compruebo la pregunta?', 'En el balotario A-I enlazado en la sección de descarga de esta página.'],
    ],
  },
  {
    type: 'Quiz',
    slug: 'senal-r6-prohibido-voltear-izquierda-mtc',
    categorySlug: 'a1',
    title: 'Señal R-6: prohibido voltear a la izquierda | MTC',
    description: 'Aprende qué prohíbe la señal R-6 según la pregunta 3 del balotario MTC A-I y si también impide realizar un giro en U.',
    h1: '¿Qué significa la señal R-6?',
    intro: 'La señal R-6 prohíbe voltear a la izquierda y, por lo tanto, también prohíbe realizar un giro en U.',
    primaryCta: '/practica-invitado/25',
    ctaText: 'Probar 5 preguntas sin cuenta',
    keywords: ['señal R-6 MTC', 'prohibido voltear izquierda giro en U', 'balotario mtc a1 pregunta 3'],
    question: {
      number: 3,
      text: 'La señal vertical reglamentaria R-6 “prohibido voltear a la izquierda”, significa que:',
      options: [
        'Está prohibido voltear a la izquierda y, por lo tanto también está prohibido el giro en U.',
        'Está prohibido voltear a la izquierda, sin embargo, está permitido el giro en U.',
        'El único sentido de desplazamiento es continuar de frente.',
        'Ninguna de las alternativas es correcta.',
      ],
      correctAnswer: 'Está prohibido voltear a la izquierda y, por lo tanto también está prohibido el giro en U.',
      explanation: 'Un giro en U incluye una maniobra hacia la izquierda, por eso la prohibición de la señal R-6 también alcanza ese giro.',
    },
    sections: [
      ['Qué prohíbe', 'No puedes realizar el giro ordinario a la izquierda ni usar ese movimiento para completar un giro en U.'],
      ['Error frecuente', 'La señal no equivale a una obligación de continuar de frente: puede haber otros movimientos permitidos según la vía y la señalización presente.'],
      ['Fuente de la pregunta', 'Corresponde a la pregunta 3 del balotario A-I publicado por el MTC y enlazado en esta página.'],
    ],
    faqs: [
      ['La señal R-6 permite girar en U?', 'No. La respuesta del balotario indica que también está prohibido el giro en U.'],
      ['R-6 significa que solo puedo seguir de frente?', 'No necesariamente. Su mensaje específico es prohibir el giro a la izquierda.'],
      ['Esta es una señal reglamentaria?', 'Sí. Expresa una prohibición que el conductor debe obedecer.'],
    ],
  },
];

const generatedQuestionPages = questionPageBank.pages.map((entry) => {
  const primaryCategory = categories.find((category) => entry.categorySlugs.includes(category.slug)) || categories[0];
  const subject = subjects[entry.id];
  if (!subject || subject.length > 54) throw new Error(`Revisa el título de ${entry.id}`);
  const heroImage = entry.variants
    .flatMap((variant) => [
      ...variant.questionMedia,
      ...variant.options.flatMap((option) => option.media),
    ])[0] || null;
  const categoryLabel = entry.categories.join(', ');
  const questionVariants = entry.variants.map(withCurrentTrafficAnswer);
  const source = questionVariants.flatMap((variant) => variant.sources).find((item) => item.code === primaryCategory.code);
  const answers = new Set(questionVariants.map((variant) => variant.correctAnswer));
  const singleAnswer = answers.size === 1 ? questionVariants[0].correctAnswer : null;
  const reference = `Balotario ${source.code} · Pregunta ${source.number}`;
  const suffix = subject.endsWith('?') ? '' : '.';

  return {
    type: 'Quiz',
    id: entry.id,
    slug: entry.slug,
    categorySlug: primaryCategory.slug,
    title: subject.length <= 44 ? `${subject} | Simulador MTC`
      : subject.length <= 47 ? `${subject} | Examen MTC` : subject,
    description: `${subject}${suffix} Respuesta y alternativas del balotario ${source.code}, pregunta ${source.number}, página ${source.page}. Prueba 5 preguntas sin cuenta.`,
    subject,
    reference,
    h1: entry.h1,
    singleAnswer,
    reviewedRule: questionVariants.some((variant) => variant.historicalAnswer) || entry.id === 'd8a40daa24',
    intro: singleAnswer || 'La respuesta varía según la versión. Busca tu categoría y comprueba las alternativas en el PDF.',
    primaryCta: `/practica-invitado/${primaryCategory.categoryId}`,
    ctaText: 'Probar 5 preguntas sin cuenta',
    secondaryCta: `/mtc-official/${primaryCategory.pdf}`,
    secondaryCtaText: `Abrir balotario ${primaryCategory.code}`,
    keywords: [entry.h1, `pregunta examen MTC ${primaryCategory.common}`, `balotario ${categoryLabel}`, entry.topic],
    topicName: entry.topic,
    topicSlug: entry.topicSlug,
    questionVariants,
    questionCategories: entry.categories,
    heroImage,
    sections: [],
    faqs: [],
  };
});

const questionPages = [...manualQuestionPages, ...generatedQuestionPages];
const byTopic = new Map(topicQuestionBank.topics.map(({ slug }) => [
  slug, generatedQuestionPages.filter((question) => question.topicSlug === slug)
    .sort((a, b) => a.subject.localeCompare(b.subject, 'es')),
]));

const questionDirectoryPage = {
  slug: 'preguntas-mtc',
  title: 'Preguntas MTC por tema y categoría | Respuestas',
  description: `Consulta ${generatedQuestionPages.length} preguntas MTC con respuestas por tema y categoría. Revisa señales de tránsito, alternativas y la página de cada balotario.`,
  h1: 'Directorio de preguntas MTC por tema y categoría',
  intro: 'Elige un tema para ir a sus preguntas o una licencia para probar cinco sin registrarte.',
  primaryCta: '#directorio-preguntas',
  ctaText: 'Buscar por tema',
  secondaryCta: '#practicar-licencia',
  secondaryCtaText: 'Practicar por licencia',
  keywords: ['preguntas examen MTC', 'balotario MTC con respuestas', 'preguntas MTC por categoría', 'respuestas examen de manejo'],
  questionDirectory: true,
  sections: [],
  faqs: [
    ['Las preguntas están separadas por categoría?', 'Sí. Cada respuesta indica en qué balotarios aparece y permite abrir la práctica correspondiente.'],
    ['Las preguntas con imágenes muestran el gráfico?', 'Sí. Las páginas visuales conservan las imágenes extraídas de los PDF y su proporción original.'],
    ['Dónde verifico una respuesta?', 'Cada pregunta enlaza el PDF y la página donde se encuentra la versión correspondiente.'],
  ],
};

function pageUrl(slug) {
  return `${siteUrl}/${slug}`;
}

const spanishCorrections = [
  [/\bPeru\b/g, 'Perú'],
  [/\bpreparacion\b/gi, (word) => word[0] === 'P' ? 'Preparación' : 'preparación'],
  [/\bcategorias\b/gi, (word) => word[0] === 'C' ? 'Categorías' : 'categorías'],
  [/\bcategoria\b/gi, (word) => word[0] === 'C' ? 'Categoría' : 'categoría'],
  [/\bpracticas\b/gi, (word) => word[0] === 'P' ? 'Prácticas' : 'prácticas'],
  [/\b(Comenzar|combina|con|de|Incluye|la|organiza|tu|una) practica\b/g, '$1 práctica'],
  [/\bpractica(?=\s*(?:,|adaptada|guiada|online|por tema|por temas|que complementa|y revision))/g, 'práctica'],
  [/\bPractica (online|por tema)\b/g, 'Práctica $1'],
  [/\bpractico\b/g, 'práctico'],
  [/\bexplicaciones\b/gi, (word) => word[0] === 'E' ? 'Explicaciones' : 'explicaciones'],
  [/\bexplicacion\b/gi, (word) => word[0] === 'E' ? 'Explicación' : 'explicación'],
  [/\bsenales\b/gi, (word) => word[0] === 'S' ? 'Señales' : 'señales'],
  [/\bsenal\b/gi, (word) => word[0] === 'S' ? 'Señal' : 'señal'],
  [/\btransito\b/gi, (word) => word[0] === 'T' ? 'Tránsito' : 'tránsito'],
  [/\bvehiculos\b/gi, (word) => word[0] === 'V' ? 'Vehículos' : 'vehículos'],
  [/\bvehiculo\b/gi, (word) => word[0] === 'V' ? 'Vehículo' : 'vehículo'],
  [/\bconduccion\b/gi, (word) => word[0] === 'C' ? 'Conducción' : 'conducción'],
  [/\bpublicacion\b/gi, (word) => word[0] === 'P' ? 'Publicación' : 'publicación'],
  [/\binformacion\b/gi, (word) => word[0] === 'I' ? 'Información' : 'información'],
  [/\bevaluacion\b/gi, (word) => word[0] === 'E' ? 'Evaluación' : 'evaluación'],
  [/\brevision\b/gi, (word) => word[0] === 'R' ? 'Revisión' : 'revisión'],
  [/\bretencion\b/gi, (word) => word[0] === 'R' ? 'Retención' : 'retención'],
  [/\bcirculacion\b/gi, (word) => word[0] === 'C' ? 'Circulación' : 'circulación'],
  [/\bprohibicion\b/gi, (word) => word[0] === 'P' ? 'Prohibición' : 'prohibición'],
  [/\bobligacion\b/gi, (word) => word[0] === 'O' ? 'Obligación' : 'obligación'],
  [/\bsemaforos\b/gi, (word) => word[0] === 'S' ? 'Semáforos' : 'semáforos'],
  [/\bsemaforo\b/gi, (word) => word[0] === 'S' ? 'Semáforo' : 'semáforo'],
  [/\bambar\b/gi, (word) => word[0] === 'A' ? 'Ámbar' : 'ámbar'],
  [/\bintersecciones\b/gi, (word) => word[0] === 'I' ? 'Intersecciones' : 'intersecciones'],
  [/\binterseccion\b/gi, (word) => word[0] === 'I' ? 'Intersección' : 'intersección'],
  [/\blineas\b/gi, (word) => word[0] === 'L' ? 'Líneas' : 'líneas'],
  [/\blinea\b/gi, (word) => word[0] === 'L' ? 'Línea' : 'línea'],
  [/\bmecanica\b/gi, (word) => word[0] === 'M' ? 'Mecánica' : 'mecánica'],
  [/\bbasica\b/gi, (word) => word[0] === 'B' ? 'Básica' : 'básica'],
  [/\bbasico\b/gi, (word) => word[0] === 'B' ? 'Básico' : 'básico'],
  [/\bneumaticos\b/gi, (word) => word[0] === 'N' ? 'Neumáticos' : 'neumáticos'],
  [/\bultimo\b/gi, (word) => word[0] === 'U' ? 'Último' : 'último'],
  [/\bdespues\b/gi, (word) => word[0] === 'D' ? 'Después' : 'después'],
  [/\bpreparate\b/gi, (word) => word[0] === 'P' ? 'Prepárate' : 'prepárate'],
  [/\brazon\b/gi, (word) => word[0] === 'R' ? 'Razón' : 'razón'],
  [/\bretroalimentacion\b/gi, (word) => word[0] === 'R' ? 'Retroalimentación' : 'retroalimentación'],
  [/\bpagina\b/gi, (word) => word[0] === 'P' ? 'Página' : 'página'],
  [/\bguias\b/gi, (word) => word[0] === 'G' ? 'Guías' : 'guías'],
  [/\bguia\b/gi, (word) => word[0] === 'G' ? 'Guía' : 'guía'],
  [/\bdificiles\b/gi, (word) => word[0] === 'D' ? 'Difíciles' : 'difíciles'],
  [/\bdificil\b/gi, (word) => word[0] === 'D' ? 'Difícil' : 'difícil'],
  [/\bvia\b/gi, (word) => word[0] === 'V' ? 'Vía' : 'vía'],
  [/\bcomunicacion\b/gi, (word) => word[0] === 'C' ? 'Comunicación' : 'comunicación'],
  [/\banticipacion\b/gi, (word) => word[0] === 'A' ? 'Anticipación' : 'anticipación'],
  [/\brevalidacion\b/gi, (word) => word[0] === 'R' ? 'Revalidación' : 'revalidación'],
  [/\bimagenes\b/gi, (word) => word[0] === 'I' ? 'Imágenes' : 'imágenes'],
  [/\baccion\b/gi, (word) => word[0] === 'A' ? 'Acción' : 'acción'],
  [/\btambien\b/gi, (word) => word[0] === 'T' ? 'También' : 'también'],
  [/\bademas\b/gi, (word) => word[0] === 'A' ? 'Además' : 'además'],
  [/\bsegun\b/gi, (word) => word[0] === 'S' ? 'Según' : 'según'],
  [/\bmas\b/gi, (word) => word[0] === 'M' ? 'Más' : 'más'],
];

function normalizeSpanish(value) {
  let text = String(value);
  for (const [pattern, replacement] of spanishCorrections) text = text.replace(pattern, replacement);
  return text
    .replace(/\bpor que\b/gi, 'por qué')
    .replace(/\bcomo (aprobar|actuar|combinar|descartar|estudiar|medir|practicar|prepararte|reforzar|reforzarlos|responder|saber|se calcula|usar)\b/gi, 'cómo $1')
    .replace(/\bCómo se que\b/g, 'Cómo sé qué')
    .replace(/^Como\b/, 'Cómo')
    .replace(/^Cuantas\b/, 'Cuántas')
    .replace(/^Cuanto\b/, 'Cuánto')
    .replace(/^Que\b/, 'Qué')
    .replace(/^¿Que\b/, '¿Qué')
    .replace(/^Donde\b/, 'Dónde')
    .replace(/^Cual\b/, 'Cuál')
    .replace(/\bSi\.$/, 'Sí.');
}

function formatQuestion(value) {
  const question = normalizeSpanish(value);
  return question.startsWith('¿') ? question : `¿${question}`;
}

function escapeHtml(value) {
  return normalizeSpanish(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function escapeRawHtml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function jsonLdScript(data, rawValues = []) {
  const preservedValues = new Set(rawValues);
  const json = JSON.stringify(data, (_key, value) => {
    if (typeof value !== 'string' || /^(https?:\/\/|\/|#)/.test(value)) return value;
    if (preservedValues.has(value)) return value;
    return normalizeSpanish(value);
  });
  return `<script type="application/ld+json">${json.replaceAll('</', '<\\/')}</script>`;
}

function renderSections(sections) {
  return sections.map(([title, text]) => `
          <article class="info-card">
            <h2>${escapeHtml(title)}</h2>
            <p>${escapeHtml(text)}</p>
          </article>`).join('');
}

function renderQuestionMedia(mediaItems, alt, className = '') {
  if (!mediaItems?.length) return '';
  return `<div class="question-media-grid ${className}">
            ${mediaItems.map((media) => `<figure>
              <img src="${media.url}" width="${media.width || ''}" height="${media.height || ''}" alt="${escapeRawHtml(alt)}" loading="lazy" decoding="async">
              <figcaption>${escapeRawHtml(alt)}</figcaption>
            </figure>`).join('')}
          </div>`;
}

function renderCurrentRule(question) {
  if (!question.historicalAnswer) return '';
  const avenue = question.historicalAnswer.startsWith('60');
  return `
                  <p class="current-rule">El PDF conserva la clave histórica de ${avenue ? '60' : '40'} km/h. ${avenue ? 'Se actualizó la alternativa C para reflejar el límite vigente.' : 'La clave cambió.'} Consulta el <a href="${streetSpeedSource}">artículo 162.a.${avenue ? 2 : 1} del Reglamento Nacional de Tránsito, modificado por el D. S. 025-2021-MTC</a>.</p>`;
}

function renderQuestionVariants(page) {
  if (!page.questionVariants?.length) return '';
  const sourceDescription = page.questionVariants.some((variant) => variant.historicalAnswer)
    ? 'La respuesta se actualizó conforme a la norma vigente. Compara la clave histórica con la fuente enlazada.'
    : page.questionVariants.length === 1 ? '' : 'Busca la versión de tu categoría antes de comparar las alternativas.';

  return `<section class="quiz-section" aria-labelledby="pregunta-oficial">
        <div class="wrap">
          <h2 id="pregunta-oficial">Alternativas, respuesta y fuente</h2>
          ${sourceDescription ? `<p class="section-intro">${sourceDescription}</p>` : ''}
          <div class="variant-list">
            ${page.questionVariants.map((variant, variantIndex) => {
              const sourceLinks = variant.sources.map((source) => `<a href="/mtc-official/${source.pdf}#page=${source.page}">${escapeHtml(source.code)} · pregunta ${source.number} · página ${source.page}</a>`).join('');
              return `<article class="quiz-panel question-variant" aria-labelledby="version-${variantIndex + 1}">
                <p class="quiz-source">Versión del balotario</p>
                <h3 id="version-${variantIndex + 1}">${escapeHtml(variant.categories.join(', '))}</h3>
                ${variant.text !== page.h1 ? `<p class="question-text">${escapeRawHtml(variant.text)}</p>` : ''}
                ${renderQuestionMedia(variant.questionMedia, `Imagen oficial para: ${variant.text}`)}
                <h4>Opciones de respuesta</h4>
                <ol class="quiz-options">
                  ${variant.options.map((option) => `<li>
                    <span>${escapeHtml(option.label)}</span>
                    <div class="option-content">
                      <p>${escapeRawHtml(option.text)}</p>
                      ${renderQuestionMedia(option.media, `Alternativa ${option.label} de la pregunta: ${variant.text}`, 'option-media')}
                    </div>
                  </li>`).join('')}
                </ol>
                <div class="quiz-answer">
                  <strong>${variant.historicalAnswer ? 'Respuesta vigente' : 'Respuesta correcta'}</strong>
                  <p>${page.singleAnswer ? `Alternativa ${variant.options.find((option) => option.isCorrect).label}` : escapeRawHtml(variant.correctAnswer)}</p>${renderCurrentRule(variant)}
                  ${variant.fundamento ? `<p><strong>Fundamento indicado en el balotario:</strong> ${escapeRawHtml(variant.fundamento)}</p>` : ''}
                </div>
                <div class="source-pills" aria-label="Ubicación en los PDF">${sourceLinks}</div>
              </article>`;
            }).join('')}
          </div>
        </div>
      </section>`;
}

function renderQuestion(page) {
  if (page.questionVariants?.length) return renderQuestionVariants(page);
  if (!page.question) return '';

  const example = page.slug === 'examen-mtc-preguntas';
  const letters = ['A', 'B', 'C', 'D'];
  return `<section class="quiz-section" aria-labelledby="pregunta-oficial">
        <div class="wrap quiz-panel">
          <p class="quiz-source">${example ? 'Ejemplo del ' : ''}Balotario A-I · pregunta ${page.question.number}</p>
          <h2 id="pregunta-oficial">${escapeRawHtml(page.question.text)}</h2>
          <h3>Opciones de respuesta</h3>
          <ol class="quiz-options">
            ${page.question.options.map((option, index) => `<li><span>${letters[index]}</span>${escapeRawHtml(option)}</li>`).join('')}
          </ol>
          ${example ? '<details><summary>Ver respuesta y explicación</summary>' : ''}
          <div class="quiz-answer">
            <strong>Respuesta correcta</strong>
            <p>${escapeRawHtml(page.question.correctAnswer)}</p>
            <p>${escapeHtml(page.question.explanation)}</p>
            ${example ? `<a class="guide-link" href="/mtc-official/balotario_A-I.pdf#page=${page.question.sourcePage}">Comprobar en el PDF · página ${page.question.sourcePage}</a>` : ''}
          </div>
          ${example ? '</details>' : ''}
        </div>
      </section>`;
}

function renderCategorySamples(page) {
  if (!page.sampleQuestions?.length) return '';

  const letters = ['A', 'B', 'C', 'D'];
  return `<section class="sample-section" aria-labelledby="preguntas-${page.categorySlug}">
        <div class="wrap">
          <h2 id="preguntas-${page.categorySlug}">${page.sampleQuestions.length} preguntas completas del balotario ${escapeHtml(page.sampleSourceCode)}</h2>
          <p class="section-intro">Selección sin preguntas que dependan de imágenes. Consulta el número y la página del PDF. Las correcciones normativas se indican junto a la respuesta.</p>
          <div class="sample-list">
            ${page.sampleQuestions.map((question, index) => `<article class="sample-question" id="pregunta-${page.categorySlug}-${index + 1}">
              <p class="quiz-source">Balotario ${escapeHtml(page.sampleSourceCode)} · pregunta ${question.number} · página ${question.sourcePage}</p>
              <p class="topic-meta">Tema: ${escapeHtml(question.topicName)}</p>
              <h3>${escapeRawHtml(question.text)}</h3>
              <ol class="quiz-options">
                ${question.options.map((option, index) => `<li><span>${letters[index]}</span>${escapeRawHtml(option)}</li>`).join('')}
              </ol>
              <div class="sample-answer">
                <strong>${question.historicalAnswer ? 'Respuesta vigente' : 'Respuesta correcta'}:</strong> ${escapeRawHtml(question.correctAnswer)}${renderCurrentRule(question)}
                ${question.fundamento ? `<p><strong>Fundamento:</strong> ${escapeRawHtml(question.fundamento)}</p>` : ''}
              </div>
            </article>`).join('')}
          </div>
        </div>
      </section>`;
}

function renderTopicQuestions(page) {
  if (!page.topicQuestions?.length) return '';

  const letters = ['A', 'B', 'C', 'D'];
  return `<section class="topic-section" aria-labelledby="banco-${page.topicSlug}">
        <div class="wrap">
          <h2 id="banco-${page.topicSlug}">${page.topicQuestions.length} preguntas completas de ${escapeHtml(page.topicName)}</h2>
          <p class="section-intro">Los enunciados, las cuatro alternativas y la respuesta se muestran completos. Esta selección excluye preguntas que dependen de una imagen.</p>
          <div class="topic-list">
            ${page.topicQuestions.map((question, index) => `<article class="topic-question" id="pregunta-${index + 1}">
              <p class="quiz-source">Balotario ${escapeHtml(question.sourceCode)} · pregunta ${question.number}</p>
              <p class="topic-meta">También aparece en: ${question.balotarios.map(escapeHtml).join(', ')}</p>
              <h3>${escapeRawHtml(question.text)}</h3>
              <ol class="quiz-options">
                ${question.options.map((option, optionIndex) => `<li><span>${letters[optionIndex]}</span>${escapeRawHtml(option)}</li>`).join('')}
              </ol>
              <div class="sample-answer">
                <strong>${question.historicalAnswer ? 'Respuesta vigente' : 'Respuesta correcta'}:</strong> ${escapeRawHtml(question.correctAnswer)}${renderCurrentRule(question)}
                ${question.fundamento ? `<p><strong>Fundamento indicado en el balotario:</strong> ${escapeRawHtml(question.fundamento)}</p>` : ''}
              </div>
            </article>`).join('')}
          </div>
        </div>
      </section>`;
}

function renderFaqs(faqs) {
  return faqs.map(([question, answer]) => `
          <details>
            <summary>${escapeHtml(formatQuestion(question))}</summary>
            <p>${escapeHtml(answer)}</p>
          </details>`).join('');
}

function renderStaticAnalytics() {
  return '<script src="/static-seo-analytics.js" defer data-static-analytics></script>';
}

function renderStaticAnalyticsScript() {
  return `(() => {
    if (location.protocol !== 'https:') return;
    const hostname = location.hostname.toLowerCase();
    const apiBaseUrl = hostname === 'simuladormtc.com' || hostname === 'www.simuladormtc.com'
      ? '${productionApiBaseUrl}'
      : hostname.endsWith('.vercel.app')
        ? '${developmentApiBaseUrl}'
        : null;
    if (!apiBaseUrl) return;

    const sensitiveParams = new Set(['code', 'access_token', 'refresh_token', 'token']);
    const params = new URLSearchParams(location.search);
    sensitiveParams.forEach((key) => params.delete(key));
    const search = params.toString();
    ${entryMetadata.toString()}
    ${referrerOrigin.toString()}
    ${getVisitorId.toString()}

    fetch(apiBaseUrl + '/analytics/event', {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=UTF-8' },
      body: JSON.stringify({
        type: 'page_view',
        visitorId: getVisitorId(),
        path: location.pathname + (search ? '?' + search : ''),
        title: document.title,
        referrer: referrerOrigin(document.referrer),
        metadata: entryMetadata(true),
      }),
      credentials: 'omit',
      keepalive: true,
    }).catch(() => {});
  })();
`;
}

function sourcesForPage(page) {
  if (page.type === 'ContactPage') return [];
  const sourceIds = new Set(['balotarios', 'exam-format']);
  if (['examen-mtc-preguntas', 'cuantas-preguntas-tiene-examen-mtc'].includes(page.slug)) sourceIds.add('exam-score');
  if (/transito|senal|semaforo|prioridad|adelantamiento|manejo|mecanica|auxilios/.test(page.slug)) {
    sourceIds.add('traffic-rules');
  }
  if (page.categorySlug) sourceIds.add('license-types');
  if (['fuentes-mtc', 'metodologia-simulador-mtc', 'materiales'].includes(page.slug)) {
    officialSources.forEach((source) => sourceIds.add(source.id));
  }
  const sources = officialSources.filter((source) => sourceIds.has(source.id));
  if (page.reviewedRule) sources.push({ name: 'Límites de velocidad en zonas urbanas', publisher: 'MTC', url: streetSpeedSource, note: 'D. S. 025-2021-MTC.' });
  return sources;
}

function renderSources(page) {
  return sourcesForPage(page).map((source) => `
            <li>
              <a href="${source.url}" rel="noopener noreferrer">${escapeHtml(source.name)}</a>
              <span>${escapeHtml(source.publisher)}. ${escapeHtml(source.note)}</span>
            </li>`).join('');
}

function renderCategoryLinks(currentSlug = '') {
  return categories.map((category) => `
            <a class="${currentSlug === category.slug ? 'active' : ''}" href="/simulador-mtc-${category.slug}">
              <strong>${escapeHtml(category.common)}</strong>
              <span>${escapeHtml(category.code)}</span>
            </a>`).join('');
}

function renderPdfLinks(page) {
  const visibleCategories = page.categorySlug
    ? categories.filter((category) => category.slug === page.categorySlug)
    : ['fuentes-mtc', 'balotario-mtc-pdf', 'materiales'].includes(page.slug)
      ? categories
      : [];

  return visibleCategories.map((category) => {
    const isCurrentGuide = page.slug === `balotario-mtc-${category.slug}`;
    const href = isCurrentGuide ? `/mtc-official/${category.pdf}` : `/balotario-mtc-${category.slug}`;
    const label = isCurrentGuide ? 'PDF oficial descargable' : 'Guía, preguntas y PDF oficial';
    return `
            <a href="${href}">
              <strong>Balotario ${escapeHtml(category.code)}</strong>
              <span>${label}</span>
            </a>`;
  }).join('');
}

function relatedGuidesFor(page) {
  const currentIndex = articlePages.findIndex((guide) => guide.slug === page.slug);
  const candidates = currentIndex >= 0
    ? [
        articlePages[(currentIndex + articlePages.length - 1) % articlePages.length],
        articlePages[(currentIndex + 1) % articlePages.length],
        corePages.find((guide) => guide.slug === 'examen-mtc-preguntas'),
        corePages.find((guide) => guide.slug === 'fuentes-mtc'),
      ]
    : [
        articlePages.find((guide) => guide.slug === 'como-aprobar-examen-mtc'),
        articlePages.find((guide) => guide.slug === 'preguntas-frecuentes-examen-mtc'),
        corePages.find((guide) => guide.slug === 'examen-mtc-preguntas'),
        corePages.find((guide) => guide.slug === 'fuentes-mtc'),
      ];

  return [...new Map(candidates.filter(Boolean).map((guide) => [guide.slug, guide])).values()]
    .filter((guide) => guide.slug !== page.slug)
    .slice(0, 4);
}

function renderGuideLinks(page) {
  return relatedGuidesFor(page).map((guide) => `
            <a href="/${guide.slug}">
              <strong>${escapeHtml(guide.h1)}</strong>
              <span>${escapeHtml(guide.description)}</span>
            </a>`).join('');
}

function renderTopicLinks(page) {
  if (page.questionVariants) return '';
  if (!(page.topicSlug || page.slug === 'examen-mtc-preguntas')) return '';
  return topicPages.map((topic) => `
            <a class="${page.slug === topic.slug ? 'active' : ''}" href="/${topic.slug}">
              <strong>${escapeHtml(topic.topicName)}</strong>
              <span>${topic.topicQuestions.length} preguntas completas</span>
            </a>`).join('');
}

function relatedQuestionsFor(page) {
  if (page.questionDirectory) return [];
  if (page.questionVariants) {
    // Los dos vecinos garantizan enlaces de entrada incluso a las preguntas menos frecuentes.
    const group = byTopic.get(page.topicSlug);
    const index = group.indexOf(page);
    const neighbor = (step) => group[(index + step + group.length) % group.length];
    const words = new Set(page.subject.toLowerCase().match(/\p{L}{4,}/gu));
    const matches = group.filter((item) => item !== page)
      .map((item) => ({
        item,
        common: item.subject.toLowerCase().split(/\P{L}+/u).filter((word) => words.has(word)).length,
      }))
      .filter(({ common }) => common)
      .sort((a, b) => b.common - a.common)
      .map(({ item }) => item);
    return [...new Set([neighbor(-1), neighbor(1), ...matches, neighbor(-2), neighbor(2)])].slice(0, 4);
  }
  if (page.type === 'Quiz') {
    return byTopic.get('preguntas-reglamento-transito-mtc').filter((item) => item.categorySlug === page.categorySlug).slice(0, 4);
  }
  if (page.topicSlug) {
    return byTopic.get(page.topicSlug).slice(0, 20);
  }
  if (page.categorySlug) {
    const category = categories.find((item) => item.slug === page.categorySlug);
    return generatedQuestionPages
      .filter((item) => item.questionCategories.includes(category.code) && !category.examples.includes(item.id))
      .sort((a, b) => a.questionCategories.length - b.questionCategories.length)
      .slice(0, 8);
  }
  if (/pregunta|senal|semaforo|adelantamiento/.test(page.slug)) {
    return questionPages.slice(0, 12);
  }
  return [];
}

function renderQuestionLinks(page) {
  return relatedQuestionsFor(page).map((question) => `
            <a href="/${question.slug}">
              <strong>${escapeRawHtml(question.subject || question.h1)}</strong>
              <span>${escapeHtml(question.subject ? question.questionCategories.join(', ') : question.intro)}</span>
            </a>`).join('');
}

function categoryExamples(page, category) {
  if (!category || page.type === 'Quiz') return '';
  const pdf = !page.sampleQuestions;
  return `<section>
        <div class="wrap">
          <h2>${pdf ? 'Dónde encontrar cada pregunta en el PDF' : `Ejemplos para practicar ${category.common}`}</h2>
          <div class="topic-strip">
            ${category.examples.map((id) => {
              const item = generatedQuestionPages.find((question) => question.id === id);
              const source = item.questionVariants.flatMap((variant) => variant.sources).find((ref) => ref.code === category.code);
              return `<a href="/${item.slug}">
                <strong>${escapeRawHtml(item.subject)}</strong>
                <span>${category.code} · Pregunta ${source.number} · Página ${source.page}</span>
              </a>`;
            }).join('')}
          </div>
          <p><a href="/${pdf ? 'simulador' : 'balotario'}-mtc-${category.slug}">${pdf ? `Ver las 40 preguntas de práctica ${category.common}` : `Consultar el balotario ${category.code} en PDF`}</a></p>
        </div>
      </section>`;
}

function renderExamLicenses() {
  return `<section aria-labelledby="practicar-licencia">
        <div class="wrap">
          <h2 id="practicar-licencia">Practica el examen de reglas de tu categoría</h2>
          <p class="section-intro">Prueba 5 preguntas sin registro. Para rendir el simulacro de 40, inicia sesión desde la página de tu categoría. Si prefieres estudiar en papel, abre el balotario para descargar el PDF.</p>
          <div class="exam-licenses">
            ${categories.map(({ categoryId, common, code, slug, vehicle }) => `<article>
              <h3>${common} · ${code}</h3>
              <p>${escapeHtml(vehicle)}</p>
              <div>
                <a href="/practica-invitado/${categoryId}" aria-label="Probar 5 preguntas de ${common}">Probar 5</a>
                <a href="/simulador-mtc-${slug}" aria-label="Simulacro de 40 preguntas de ${common}">Simulacro de 40</a>
                <a href="/balotario-mtc-${slug}" aria-label="Balotario de ${common}">Balotario</a>
              </div>
            </article>`).join('')}
          </div>
        </div>
      </section>`;
}

function renderQuestionDirectory(page) {
  if (!page.questionDirectory) return '';
  const groups = topicPages.map((topic) => ({
    topic,
    questions: byTopic.get(topic.slug),
  })).filter((group) => group.questions.length);

  return `<section aria-labelledby="practicar-licencia">
        <div class="wrap">
          <h2 id="practicar-licencia">Practicar cinco preguntas sin registro</h2>
          <div class="category-strip">
            ${categories.map(({ categoryId, common, code }) => `<a href="/practica-invitado/${categoryId}"><strong>${common}</strong><span>${code}</span></a>`).join('')}
          </div>
        </div>
      </section>
      <section aria-labelledby="directorio-preguntas">
        <div class="wrap">
          <h2 id="directorio-preguntas">Buscar una pregunta por tema</h2>
          <nav class="topic-strip" aria-label="Ir al tema">
            ${groups.map(({ topic, questions }) => `<a href="#${topic.slug}">${escapeHtml(topic.topicName)} (${questions.length})</a>`).join('')}
          </nav>
          <div class="question-directory">
            ${groups.map(({ topic, questions }) => `<details id="${topic.slug}" open>
              <summary>${escapeHtml(topic.topicName)} <span>${questions.length}</span></summary>
              <a href="/${topic.slug}">Repasar este tema con respuestas</a>
              <ul>
                ${questions.map((question) => `<li><a href="/${question.slug}">${escapeRawHtml(question.h1)}</a></li>`).join('')}
              </ul>
            </details>`).join('')}
          </div>
        </div>
      </section>`;
}

function shouldShowCategories(page) {
  return Boolean(page.categorySlug) || ['fuentes-mtc', 'balotario-mtc-pdf', 'materiales'].includes(page.slug);
}

function renderHtml(page) {
  const canonical = pageUrl(page.slug);
  const examGuide = page.slug === 'examen-mtc-preguntas';
  const examFormat = examGuide || page.slug === 'cuantas-preguntas-tiene-examen-mtc';
  const reviewLabel = examFormat ? '18 de diciembre de 2026' : page.reviewedRule ? '15 de diciembre de 2026' : contentLastReviewedLabel;
  const pageSources = sourcesForPage(page);
  const schemaQuestions = page.question ? [page.question] : page.questionVariants || page.sampleQuestions || page.topicQuestions || [];
  const primaryImageUrl = page.heroImage?.url ? `${siteUrl}${page.heroImage.url}` : `${siteUrl}/og-simulador-mtc.png`;
  const heroImageUrl = page.heroImage?.url || '/brand-mark.svg';
  const heroImageWidth = page.heroImage?.width || 128;
  const heroImageHeight = page.heroImage?.height || 128;
  const primaryImageId = `${canonical}#primaryimage`;
  const faqSchema = {
    '@type': 'FAQPage',
    '@id': `${canonical}#faq`,
    mainEntity: page.faqs.map(([name, text]) => ({
      '@type': 'Question',
      name: formatQuestion(name),
      acceptedAnswer: { '@type': 'Answer', text },
    })),
  };
  const breadcrumbSchema = {
    '@type': 'BreadcrumbList',
    '@id': `${canonical}#breadcrumb`,
    itemListElement: [
      {
        '@type': 'ListItem',
        position: 1,
        name: brandName,
        item: siteUrl,
      },
      {
        '@type': 'ListItem',
        position: 2,
        name: page.h1,
        item: canonical,
      },
    ],
  };
  const learningResourceSchema = page.type === 'ContactPage' ? null : {
    '@type': page.type === 'Article' ? ['Article', 'LearningResource'] : 'LearningResource',
    '@id': `${canonical}#learning-resource`,
    name: page.h1,
    headline: page.type === 'Article' ? page.h1 : undefined,
    description: page.description,
    url: canonical,
    image: page.heroImage ? { '@id': primaryImageId } : primaryImageUrl,
    inLanguage: 'es-PE',
    datePublished: contentPublished,
    dateModified: modifiedOn(page),
    learningResourceType: page.type === 'Article' ? 'Guía de estudio' : page.topicQuestions ? 'Banco temático de preguntas' : page.type === 'Quiz' ? 'Pregunta explicada' : 'Práctica educativa',
    educationalUse: ['autoestudio', 'práctica'],
    educationalAlignment: {
      '@type': 'AlignmentObject',
      alignmentType: 'educationalSubject',
      educationalFramework: 'Examen de conocimientos para licencias de conducir del MTC',
      targetName: page.topicName || (page.categorySlug ? `Balotario ${categories.find((category) => category.slug === page.categorySlug)?.code}` : 'Reglas y seguridad vial para el examen MTC'),
      targetDescription: 'Conocimientos evaluados para obtener o recategorizar una licencia de conducir en Perú.',
      targetUrl: officialMtcSource,
    },
    teaches: page.keywords,
    audience: {
      '@type': 'EducationalAudience',
      educationalRole: 'Postulante a licencia de conducir en Perú',
    },
    author: { '@id': organizationId },
    publisher: { '@id': organizationId },
    provider: { '@id': organizationId },
    mainEntityOfPage: { '@id': `${canonical}#webpage` },
    citation: pageSources.map((source) => source.url),
    isBasedOn: pageSources.map((source) => ({
      '@type': 'CreativeWork',
      name: source.name,
      publisher: { '@type': 'Organization', name: source.publisher },
      url: source.url,
    })),
    hasPart: schemaQuestions.length ? { '@id': `${canonical}#quiz` } : undefined,
  };
  const quizSchema = schemaQuestions.length ? {
    '@type': 'Quiz',
    '@id': `${canonical}#quiz`,
    name: page.h1,
    about: page.keywords.map((name) => ({ '@type': 'Thing', name })),
    educationalLevel: 'Postulante a licencia de conducir',
    hasPart: schemaQuestions.map((question) => {
      const options = (question.options || []).map((option) => typeof option === 'string' ? option : option.text);
      return {
        '@type': 'Question',
        eduQuestionType: 'Flashcard',
        name: question.text,
        text: question.text,
        acceptedAnswer: {
          '@type': 'Answer',
          text: question.correctAnswer,
        },
        suggestedAnswer: options
          .filter((option) => option !== question.correctAnswer)
          .map((text) => ({ '@type': 'Answer', text })),
      };
    }),
  } : null;
  const webPageSchema = {
    '@type': page.type === 'ContactPage' ? 'ContactPage' : 'WebPage',
    '@id': `${canonical}#webpage`,
    name: page.title,
    description: page.description,
    url: canonical,
    inLanguage: 'es-PE',
    datePublished: contentPublished,
    dateModified: modifiedOn(page),
    lastReviewed: examFormat ? contentUpdate : page.reviewedRule ? trafficReview : contentLastReviewed,
    isPartOf: { '@id': websiteId },
    publisher: { '@id': organizationId },
    reviewedBy: { '@id': organizationId },
    breadcrumb: { '@id': `${canonical}#breadcrumb` },
    mainEntity: page.type === 'ContactPage' ? { '@id': organizationId } : { '@id': `${canonical}#learning-resource` },
    primaryImageOfPage: page.heroImage ? { '@id': primaryImageId } : undefined,
    about: page.keywords.map((name) => ({ '@type': 'Thing', name })),
  };
  const imageSchema = page.heroImage ? {
    '@type': 'ImageObject',
    '@id': primaryImageId,
    contentUrl: primaryImageUrl,
    url: primaryImageUrl,
    width: page.heroImage.width || undefined,
    height: page.heroImage.height || undefined,
    caption: `Imagen de la pregunta: ${page.h1}`,
    representativeOfPage: true,
  } : null;
  const directorySchema = page.questionDirectory ? {
    '@type': 'ItemList',
    '@id': `${canonical}#questions`,
    name: 'Preguntas MTC con respuestas',
    numberOfItems: generatedQuestionPages.length,
    itemListElement: generatedQuestionPages.map((question, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: question.h1,
      url: pageUrl(question.slug),
    })),
  } : null;
  const structuredData = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Organization',
        '@id': organizationId,
        name: brandName,
        url: siteUrl,
        logo: `${siteUrl}/brand-mark.svg`,
        description: disclaimer,
        publishingPrinciples: `${siteUrl}/metodologia-simulador-mtc`,
        sameAs: [repositoryUrl],
      },
      {
        '@type': 'WebSite',
        '@id': websiteId,
        name: brandName,
        url: siteUrl,
        inLanguage: 'es-PE',
        publisher: { '@id': organizationId },
      },
      webPageSchema,
      breadcrumbSchema,
      ...(learningResourceSchema ? [learningResourceSchema] : []),
      ...(quizSchema ? [quizSchema] : []),
      ...(imageSchema ? [imageSchema] : []),
      ...(directorySchema ? [directorySchema] : []),
      ...(page.faqs.length ? [faqSchema] : []),
    ],
  };
  const pdfLinks = renderPdfLinks(page);
  const questionLinks = renderQuestionLinks(page);
  const topicLinks = renderTopicLinks(page);
  const category = categories.find((item) => item.slug === page.categorySlug);
  const questionCategory = page.type === 'Quiz' ? category : null;
  const questionNumber = page.question?.number ?? page.questionVariants?.[0].sources[0].number;
  const linksToGuide = page.primaryCta === '/examen-mtc-preguntas';
  const secondaryCta = page.secondaryCta || (category ? `/mtc-official/${category.pdf}` : linksToGuide ? '/preguntas-mtc' : '/examen-mtc-preguntas');
  const secondaryCtaText = page.secondaryCtaText || (category ? 'Abrir balotario PDF' : linksToGuide ? 'Buscar una pregunta' : 'Ver preguntas y temas');
  const primaryAction = `<a class="btn primary" href="${escapeRawHtml(page.primaryCta)}">${escapeHtml(page.ctaText)}</a>`;

  return `<!doctype html>
<html lang="es-PE">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <link rel="icon" type="image/svg+xml" href="/brand-mark.svg?v=2">
    <link rel="shortcut icon" href="/brand-mark.svg?v=2">
    <title>${escapeHtml(page.title)}</title>
    <meta name="description" content="${escapeHtml(page.description)}">
    <meta name="author" content="Equipo editorial de Simulador MTC">
    <meta name="robots" content="index,follow,max-image-preview:large,max-snippet:-1,max-video-preview:-1">
    <link rel="canonical" href="${canonical}">
    <link rel="alternate" hreflang="es-PE" href="${canonical}">
    <link rel="alternate" type="text/plain" href="${siteUrl}/llms.txt" title="Índice para asistentes de IA">
    <link rel="author" href="${siteUrl}/metodologia-simulador-mtc">
    ${page.heroImage ? `<link rel="preload" as="image" href="${heroImageUrl}" fetchpriority="high">` : ''}
    <meta property="og:type" content="website">
    <meta property="og:locale" content="es_PE">
    <meta property="og:site_name" content="${brandName}">
    <meta property="og:title" content="${escapeHtml(page.title)}">
    <meta property="og:description" content="${escapeHtml(page.description)}">
    <meta property="og:url" content="${canonical}">
    <meta property="og:image" content="${primaryImageUrl}">
    <meta property="og:image:alt" content="${escapeHtml(page.heroImage ? `Imagen de la pregunta: ${page.h1}` : 'Simulador MTC para practicar el examen de conocimientos')}">
    ${page.heroImage?.width ? `<meta property="og:image:width" content="${page.heroImage.width}">` : ''}
    ${page.heroImage?.height ? `<meta property="og:image:height" content="${page.heroImage.height}">` : ''}
    <meta name="twitter:card" content="summary_large_image">
    <meta name="twitter:title" content="${escapeHtml(page.title)}">
    <meta name="twitter:description" content="${escapeHtml(page.description)}">
    <meta name="theme-color" content="#0f55e8">
    ${jsonLdScript(structuredData, schemaQuestions.flatMap((question) => [question.text, question.correctAnswer]))}
    <style>
      :root { color-scheme: light; --brand:#0f55e8; --deep:#071f45; --ink:#071537; --soft:#f3f7fc; --line:#d7e2f0; --ok:#00a86b; }
      * { box-sizing: border-box; }
      body { margin:0; font-family: Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; color:var(--ink); background:#fff; }
      a { color: inherit; text-decoration: none; }
      header { border-bottom:1px solid var(--line); background:#fff; position:sticky; top:0; z-index:10; }
      .wrap { width:min(1120px, calc(100% - 32px)); margin:0 auto; }
      .topbar { min-height:72px; display:flex; align-items:center; justify-content:space-between; gap:20px; }
      .logo { display:flex; align-items:center; gap:12px; font-weight:900; font-size:22px; }
      .mark { width:40px; height:40px; flex:0 0 40px; }
      nav { display:flex; gap:16px; flex-wrap:wrap; font-size:14px; font-weight:700; color:#4d617d; }
      .hero { background:#eef6ff; border-bottom:1px solid var(--line); }
      .hero-grid { display:grid; grid-template-columns: minmax(0,1.05fr) minmax(280px,.95fr); gap:32px; align-items:center; padding:44px 0; }
      .eyebrow { display:inline-flex; align-items:center; gap:8px; padding:7px 12px; border-radius:999px; background:#e8f1ff; color:var(--brand); font-weight:900; font-size:13px; }
      h1 { margin:16px 0 0; font-size:52px; line-height:1.02; letter-spacing:0; }
      .lead { margin:18px 0 0; font-size:18px; line-height:1.75; color:#40536f; max-width:720px; }
      .actions { display:flex; flex-wrap:wrap; gap:12px; margin-top:24px; }
      .btn { display:inline-flex; align-items:center; justify-content:center; min-height:46px; padding:0 18px; border-radius:8px; border:1px solid var(--brand); font-weight:900; }
      .btn.primary { background:var(--brand); color:#fff; box-shadow:0 10px 22px rgba(15,85,232,.18); }
      .btn.secondary { background:#fff; color:var(--brand); }
      .hero-card { border:1px solid var(--line); border-radius:12px; background:#fff; overflow:hidden; box-shadow:0 18px 50px rgba(7,31,69,.10); }
      .hero-card img { display:block; }
      .hero-card img.question-hero { width:100%; aspect-ratio:16/10; object-fit:contain; padding:18px; background:#f8fbff; }
      .hero-card img.brand-hero { width:96px; height:96px; margin:32px auto 16px; object-fit:contain; }
      .hero-card div { padding:16px; display:grid; gap:8px; }
      .notice { margin:24px 0 0; padding:12px 14px; border-left:4px solid var(--brand); background:#f8fbff; color:#40536f; line-height:1.6; }
      section { padding:34px 0; }
      .answer-section { padding:24px 0 0; }
      .answer-panel { border-left:5px solid var(--ok); background:#f1fbf7; padding:22px 24px; }
      .answer-label { margin:0 0 8px; color:#08794e; font-size:13px; font-weight:900; text-transform:uppercase; }
      .answer-panel h2 { margin:0; font-size:24px; }
      .answer-panel p { margin:10px 0 0; color:#31445f; font-size:17px; line-height:1.7; }
      .reviewed { font-size:13px !important; font-weight:700; color:#5f718c !important; }
      .quiz-section { padding:28px 0 0; }
      .quiz-panel { border:2px solid var(--line); padding:24px; background:#fff; }
      .quiz-source { margin:0 0 8px; color:var(--brand); font-size:13px; font-weight:900; text-transform:uppercase; }
      .quiz-panel h2 { margin:0; font-size:30px; line-height:1.25; }
      .quiz-panel h3 { margin:20px 0 0; font-size:16px; }
      .quiz-panel h4 { margin:20px 0 0; font-size:16px; }
      .variant-list { display:grid; gap:18px; margin-top:18px; }
      .question-variant { width:100%; }
      .question-variant h3 { margin:0; font-size:24px; }
      .question-text { margin:14px 0 0; max-width:920px; font-size:21px; font-weight:800; line-height:1.5; }
      .quiz-options { margin:10px 0 0; padding:0; list-style:none; display:grid; gap:10px; }
      .quiz-options li { display:flex; align-items:flex-start; gap:12px; border:1px solid var(--line); padding:14px; line-height:1.55; }
      .quiz-options li span { width:30px; height:30px; flex:0 0 30px; display:grid; place-items:center; border-radius:50%; background:var(--soft); font-weight:900; }
      .option-content { min-width:0; flex:1; }
      .option-content > p { margin:3px 0 0; }
      .question-media-grid { display:grid; grid-template-columns:repeat(auto-fit,minmax(180px,1fr)); gap:12px; margin-top:18px; }
      .question-media-grid figure { margin:0; border:1px solid var(--line); background:#f8fbff; padding:12px; }
      .question-media-grid img { display:block; width:auto; max-width:100%; height:auto; max-height:360px; margin:0 auto; object-fit:contain; }
      .question-media-grid figcaption { margin-top:9px; color:#5f718c; font-size:12px; line-height:1.45; }
      .question-media-grid.option-media { margin-top:12px; }
      .source-pills { display:flex; flex-wrap:wrap; gap:8px; margin-top:16px; }
      .source-pills a { border:1px solid var(--line); border-radius:999px; padding:7px 10px; color:var(--brand); font-size:12px; font-weight:800; }
      .source-pills a:hover { border-color:var(--brand); background:#f2f7ff; }
      #directorio-preguntas, #practicar-licencia { scroll-margin-top:90px; }
      .question-directory { display:grid; gap:12px; margin-top:18px; }
      .question-directory details { scroll-margin-top:90px; padding:0; overflow:hidden; }
      .question-directory summary { display:flex; align-items:center; justify-content:space-between; gap:16px; padding:16px 18px; background:#f8fbff; }
      .question-directory summary span { color:var(--brand); }
      .question-directory ul { margin:0; padding:8px 18px 16px 42px; columns:2; column-gap:36px; }
      .question-directory li { break-inside:avoid; margin:10px 0; line-height:1.45; }
      .question-directory a { color:var(--brand); text-decoration:underline; text-underline-offset:3px; }
      .quiz-answer { margin-top:18px; border-left:5px solid var(--ok); background:#f1fbf7; padding:18px; }
      .quiz-answer strong { color:#08794e; }
      .quiz-answer p { margin:8px 0 0; line-height:1.65; color:#31445f; }
      .section-intro { max-width:760px; color:#40536f; line-height:1.7; }
      .sample-list { margin-top:12px; border-top:1px solid var(--line); }
      .sample-question { padding:24px 0; border-bottom:1px solid var(--line); }
      .sample-question h3 { margin:0; font-size:22px; line-height:1.35; }
      .sample-answer { margin-top:14px; padding:14px 16px; border-left:5px solid var(--ok); background:#f1fbf7; line-height:1.6; }
      .sample-answer strong { color:#08794e; }
      .sample-answer p { margin:8px 0 0; color:#31445f; line-height:1.6; }
      .topic-list { margin-top:12px; border-top:1px solid var(--line); }
      .topic-question { padding:30px 0; border-bottom:1px solid var(--line); scroll-margin-top:90px; }
      .topic-question h3 { margin:8px 0 0; max-width:900px; font-size:24px; line-height:1.4; }
      .topic-meta { margin:0; color:#5f718c; font-size:13px; line-height:1.5; }
      .grid { display:grid; gap:16px; }
      .grid.three { grid-template-columns: repeat(3, minmax(0,1fr)); }
      .info-card, details, .download-card { border:1px solid var(--line); border-radius:10px; padding:18px; background:#fff; }
      .info-card h2 { margin:0; font-size:20px; }
      .info-card p, details p { margin:10px 0 0; color:#40536f; line-height:1.7; }
      .category-strip, .pdf-strip { display:grid; grid-template-columns: repeat(auto-fit, minmax(118px,1fr)); gap:10px; }
      .category-strip a, .pdf-strip a { border:1px solid var(--line); border-radius:8px; padding:12px; background:#fff; display:grid; gap:4px; }
      .category-strip a.active, .category-strip a:hover, .pdf-strip a:hover { border-color:var(--brand); background:#f2f7ff; }
      .category-strip span, .pdf-strip span { color:#5f718c; font-size:13px; line-height:1.35; }
      .guide-strip, .topic-strip { display:grid; grid-template-columns: repeat(auto-fit, minmax(240px,1fr)); gap:10px; }
      .guide-strip a, .topic-strip a { border:1px solid var(--line); border-radius:8px; padding:14px; background:#fff; display:grid; gap:8px; }
      .guide-strip a.active, .guide-strip a:hover, .topic-strip a.active, .topic-strip a:hover { border-color:var(--brand); background:#f2f7ff; }
      .guide-strip span, .topic-strip span { color:#5f718c; font-size:13px; line-height:1.45; }
      .source-list { margin:16px 0 0; padding:0; list-style:none; display:grid; gap:12px; }
      .source-list li { border-top:1px solid var(--line); padding-top:12px; display:grid; gap:4px; }
      .source-list a { width:fit-content; color:var(--brand); font-weight:900; text-decoration:underline; text-underline-offset:3px; }
      .source-list span { color:#5f718c; font-size:14px; line-height:1.55; }
      summary { cursor:pointer; font-weight:900; }
      .footer { border-top:1px solid var(--line); background:var(--deep); color:#d7e5ff; padding:28px 0; }
      .footer p { margin:0; line-height:1.6; }
      .guide-link { display:inline-flex; align-items:center; min-height:44px; color:var(--brand); font-weight:700; text-decoration:underline; text-underline-offset:3px; }
      ${questionCategory ? `.mobile-source { display:none; }
      .question-actions { display:flex; flex-wrap:wrap; align-items:center; gap:8px 16px; margin-top:12px; }
      @media (min-width:768px) {
        .question-page .hero { padding:0; }
        .question-page .hero-grid { padding:24px 0; grid-template-columns:minmax(0,1fr) minmax(280px,35%); }
        .question-page h1 { margin-top:12px; font-size:clamp(30px,3vw,40px); line-height:1.12; overflow-wrap:anywhere; }
        .question-page .long-question h1 { font-size:30px; }
        .question-page .lead { margin-top:12px; line-height:1.5; }
        .question-page .notice { margin-top:12px; padding:10px 12px; font-size:14px; line-height:1.45; }
        .question-page .hero-card img.question-hero { max-height:220px; }
      }` : ''}${examGuide ? `
      .quiz-panel details { margin-top:14px; padding:8px 14px; }
      .quiz-panel summary { min-height:44px; align-content:center; }
      .exam-licenses { display:grid; grid-template-columns:repeat(auto-fit,minmax(min(300px,100%),1fr)); gap:12px; }
      .exam-licenses article { display:flex; flex-direction:column; border:1px solid var(--line); border-radius:10px; padding:14px; }
      .exam-licenses h3 { margin:0; }
      .exam-licenses p { margin:4px 0 12px; color:#40536f; line-height:1.45; }
      .exam-licenses div { display:flex; align-items:center; flex-wrap:wrap; gap:4px 12px; margin-top:auto; }
      .exam-licenses a { display:inline-flex; align-items:center; min-height:44px; font-size:14px; font-weight:700; color:var(--brand); }
      .exam-licenses a:first-child { background:var(--brand); color:#fff; padding:0 10px; border-radius:8px; }
      .exam-licenses a:hover { text-decoration:underline; }` : ''}
      @media (max-width: 767.98px) {
        body { overflow-wrap:anywhere; }
        header { position:static; }
        .topbar { align-items:stretch; flex-direction:column; gap:0; padding-top:4px; }
        .logo { align-self:flex-start; font-size:19px; gap:8px; }
        .mark { width:32px; height:32px; flex-basis:32px; }
        nav { justify-content:space-between; gap:0 6px; font-size:13px; }
        nav a[href="/"] { display:none; }
        .logo, nav a, .source-list a, .source-pills a, .question-directory a, .footer a { display:inline-flex; align-items:center; min-height:44px; }
        nav a { min-width:44px; justify-content:center; }
        .footer a, .notice a, .reviewed a, .current-rule a { text-decoration:underline; text-underline-offset:3px; }
        section { padding:18px 0; }
        .hero { padding:0; }
        .hero-grid, .grid.three, .question-media-grid { grid-template-columns:minmax(0,1fr); }
        .hero-grid { padding:16px 0; gap:14px; }
        .eyebrow, .hero-card img.brand-hero { display:none; }
        h1 { margin:0; font-size:clamp(24px,6vw,30px); line-height:1.16; }
        .lead, .notice, .answer-panel p { margin-top:10px; font-size:16px; line-height:1.45; }
        .actions { display:grid; gap:8px; margin-top:14px; }
        .btn { min-height:48px; padding:8px 12px; text-align:center; }
        .hero-card div { padding:12px; }
        .answer-section, .quiz-section { padding-top:12px; }
        .quiz-panel, .quiz-answer, .sample-answer, .answer-panel { padding:12px; }
        .answer-panel h2, .quiz-panel h2, .question-variant h3, .sample-question h3, .topic-question h3 { font-size:20px; }
        .question-text { font-size:18px; line-height:1.4; }
        .quiz-options li { gap:8px; padding:10px; }
        .question-directory ul { columns:1; }
        ${questionCategory ? `.question-page .hero .notice, .question-page .hero-card div, .question-page .hero-card.no-image { display:none; }
        .question-page .hero-grid { gap:10px; padding:12px 0; }
        .question-page .lead { display:none; }
        .question-page .mobile-source { display:block; margin:6px 0 0; font-size:14px; font-weight:700; color:#40536f; }
        .question-page .hero-card img.question-hero { height:auto; max-height:160px; padding:6px; }
        .question-page .answer-panel h2 { font-size:18px; }
        .question-page .answer-panel .answer-label { margin:0; font-size:13px; }
        .question-page .answer-panel h2 + p { color:var(--deep); font-weight:600; }
        .question-actions { display:grid; grid-template-columns:1fr 1fr; gap:4px 8px; }
        .question-actions .btn { grid-column:1/-1; }
        .question-actions .guide-link { justify-content:center; font-size:14px; text-align:center; }` : ''}
      }
    </style>
  </head>
  <body>
    <header>
      <div class="wrap topbar">
        <a class="logo" href="/">
          <img class="mark" src="/brand-mark.svg" alt="">
          <span>Simulador MTC</span>
        </a>
        <nav aria-label="Recursos principales">
          <a href="/">Simulador</a>
          <a href="/preguntas-mtc">Preguntas</a>
          <a href="/senales-de-transito">Señales</a>
          <a href="/reglas-de-transito-peru">Reglas</a>
          <a href="/metodologia-simulador-mtc">Cómo funciona</a>
        </nav>
      </div>
    </header>
    <main${questionCategory ? ' class="question-page"' : ''}>
      <section class="hero">
        <div class="wrap hero-grid${questionCategory && page.h1.length > 140 ? ' long-question' : ''}">
          <div>
            <span class="eyebrow">Preparación para licencia de conducir en Perú</span>
            <h1>${escapeRawHtml(page.questionVariants ? page.h1 : normalizeSpanish(page.h1))}</h1>
            <p class="lead">${escapeHtml(page.reference || page.description)}</p>${questionCategory ? `
            <p class="mobile-source">${page.reference || `Balotario ${questionCategory.code} · Pregunta ${questionNumber}`}</p>` : ''}
            ${questionCategory ? '' : `<div class="actions">
              ${primaryAction}
              <a class="btn secondary" href="${escapeRawHtml(secondaryCta)}">${escapeHtml(secondaryCtaText)}</a>
            </div>`}
            <p class="notice">${escapeHtml(disclaimer)}</p>
          </div>
          <aside class="hero-card${questionCategory && !page.heroImage ? ' no-image' : ''}" aria-label="Vista previa de Simulador MTC">
            <img class="${page.heroImage ? 'question-hero' : 'brand-hero'}" src="${heroImageUrl}" width="${heroImageWidth}" height="${heroImageHeight}" loading="eager" fetchpriority="high" decoding="async" alt="${escapeHtml(page.heroImage ? `Imagen de la pregunta: ${page.h1}` : 'Símbolo de Simulador MTC')}">
            <div>
              <strong>${page.heroImage ? 'Imagen conservada desde el balotario.' : 'Practica por categoría y revisa tus errores.'}</strong>
              <span>${page.heroImage ? 'Revisa el gráfico completo antes de elegir una alternativa.' : 'Simulacros, explicaciones y resultados por tema en una sola plataforma.'}</span>
            </div>
          </aside>
        </div>
      </section>
      <section class="answer-section" aria-labelledby="respuesta-breve">
        <div class="wrap answer-panel">
          ${page.singleAnswer ? '' : '<p class="answer-label">Respuesta breve</p>'}
          <h2 id="respuesta-breve">${page.singleAnswer ? (page.questionVariants.some((item) => item.historicalAnswer) ? 'Respuesta vigente' : 'Respuesta correcta') : 'Lo esencial'}</h2>
          <p>${page.singleAnswer ? escapeRawHtml(page.intro) : escapeHtml(page.intro)}</p>${questionCategory ? `
          <div class="question-actions">
            ${primaryAction}
            <a class="guide-link" href="${escapeRawHtml(secondaryCta)}">PDF ${questionCategory.code}</a>
            <a class="guide-link" href="/examen-mtc-preguntas#practicar-licencia">Otra categoría</a>
          </div>` : ''}
          ${examFormat ? '<a class="guide-link" href="https://www.gob.pe/institucion/mtc/pages/139-examen-de-reglas-de-transito">Ver requisitos del examen en gob.pe</a>' : ''}
          ${page.sampleQuestions || page.questionDirectory || page.topicQuestions ? '<a class="guide-link" href="/examen-mtc-preguntas">Examen de reglas MTC: formato, puntaje y práctica</a>' : ''}
          ${page.reviewedRule ? `<p class="reviewed">${page.id === 'd8a40daa24' ? 'El enunciado conserva el supuesto histórico de 60 km/h. Hoy el límite general en avenidas urbanas es de 50 km/h. ' : ''}Norma contrastada el ${reviewLabel}: <a href="${streetSpeedSource}">límites de velocidad del MTC</a>.</p>`
    : `<p class="reviewed">Revisión editorial: ${reviewLabel}. Consulta las fuentes enlazadas.</p>`}
        </div>
      </section>
      ${renderQuestion(page)}
      ${examGuide ? renderExamLicenses() : ''}
      ${page.sections.length ? `<section>
        <div class="wrap">
          <div class="grid three">
            ${renderSections(page.sections)}
          </div>
        </div>
      </section>` : ''}
      ${categoryExamples(page, category)}
      ${renderCategorySamples(page)}
      ${renderTopicQuestions(page)}
      ${renderQuestionDirectory(page)}
      ${shouldShowCategories(page) ? `<section>
        <div class="wrap">
          <h2>Categorías de licencia para practicar</h2>
          <div class="category-strip">
            ${renderCategoryLinks(page.categorySlug)}
          </div>
        </div>
      </section>` : ''}
      ${topicLinks ? `<section>
        <div class="wrap">
          <h2>Preguntas del examen MTC por tema</h2>
          <div class="topic-strip">
            ${topicLinks}
          </div>
        </div>
      </section>` : ''}
      ${pdfLinks ? `<section>
        <div class="wrap download-card">
          <h2>Balotarios oficiales descargables</h2>
          <p>Descarga el PDF por categoría y complementa tu práctica en línea con el documento completo.</p>
          <div class="pdf-strip">
            ${pdfLinks}
          </div>
          <p class="notice">Fuente de referencia: <a href="${officialMtcSource}" rel="noopener noreferrer">publicación oficial del MTC en gob.pe</a>.</p>
        </div>
      </section>` : ''}
      ${pageSources.length ? `<section>
        <div class="wrap">
          <h2>Fuentes consultadas</h2>
          <p>Estas referencias primarias permiten comprobar los datos y revisar posibles cambios normativos.</p>
          <ul class="source-list">
            ${renderSources(page)}
          </ul>
        </div>
      </section>` : ''}
      <section>
        <div class="wrap">
          <h2>Guías relacionadas</h2>
          <div class="guide-strip">
            ${renderGuideLinks(page)}
          </div>
        </div>
      </section>
      ${questionLinks ? `<section>
        <div class="wrap">
          <h2>Preguntas oficiales explicadas</h2>
          <div class="guide-strip">
            ${questionLinks}
          </div>
        </div>
      </section>` : ''}
      ${page.faqs.length ? `<section>
        <div class="wrap">
          <h2>Preguntas frecuentes</h2>
          <div class="grid">
            ${renderFaqs(page.faqs)}
          </div>
        </div>
      </section>` : ''}
    </main>
    <footer class="footer">
      <div class="wrap">
        <p><strong>${brandName}</strong></p>
        <p>${disclaimer}</p>
        <p>Fuente oficial de referencia: <a href="${officialMtcSource}" rel="noopener noreferrer" style="color:#fff;">MTC en gob.pe</a>.</p>
        <p><a href="/metodologia-simulador-mtc" style="color:#fff;">Cómo se prepara y revisa el contenido</a></p>
        <p><a href="/materiales" style="color:#fff;">Balotarios y materiales</a> · <a href="/contacto" style="color:#fff;">Contacto</a></p>
        <p><a href="${repositoryUrl}" rel="noopener noreferrer" style="color:#fff;">Código y documentación del proyecto en GitHub</a></p>
        <p>Verifica siempre la información vigente antes de rendir tu examen.</p>
      </div>
    </footer>
    ${renderStaticAnalytics()}
  </body>
</html>`.replace(/[ \t]+$/gm, '');
}

function simulatorPageFor(category) {
  const examDestination = `/simulacro/${category.categoryId}?mode=exam`;
  return {
    slug: `simulador-mtc-${category.slug}`,
    categorySlug: category.slug,
    title: category.slug === 'b2c'
      ? `Simulador MTC B2C ${edition}: 40 preguntas y balotario B-IIC`
      : category.slug === 'a1' ? 'Simulador MTC A1: examen de reglas de 40 preguntas'
      : `Simulador MTC ${category.common} (${category.code}): 40 preguntas con respuestas`,
    description: `Simulacro MTC ${category.common} para ${category.vehicle}. Prueba 5 preguntas sin cuenta o revisa las 40 con sus respuestas.`,
    h1: `Simulador MTC ${category.common} para ${category.exam}`,
    intro: `${category.advice} Para medir tu avance, el simulacro de ${category.code} dura 40 minutos. La meta es acertar 35 de 40.`,
    primaryCta: `/practica-invitado/${category.categoryId}`,
    ctaText: 'Probar 5 preguntas sin cuenta',
    secondaryCta: registrationHref({ category: category.categoryId, next: examDestination }),
    secondaryCtaText: 'Simulacro de 40 con cuenta',
    sampleSourceCode: category.code,
    sampleQuestions: categoryQuestionsBySlug.get(category.slug),
    keywords: [`simulador mtc ${category.common}`, `simulador mtc ${category.code}`, `examen mtc ${category.common}`, `licencia ${category.common}`],
    sections: [
      [`Qué vehículos cubre ${category.code}`, category.scope],
      [`Qué conviene reforzar en ${category.common}`, category.focus],
      ['Cómo usar las preguntas', 'Intenta responder antes de leer la solución y comprueba en qué página del PDF aparece cada enunciado.'],
    ],
    faqs: [
      [`Que incluye el simulador MTC ${category.common}?`, `Incluye entrenamiento inteligente exclusivo de ${category.code}, preguntas completas, explicaciones, simulacro de 40 preguntas y acceso al balotario correspondiente.`],
      [`Donde descargo el balotario ${category.code}?`, `Abre el enlace al balotario ${category.code} en PDF y comprueba los cambios en la publicación oficial del MTC.`],
      [`Qué vehículos corresponden a ${category.code}?`, category.scope],
      ['La plataforma es oficial?', disclaimer],
    ],
  };
}

function balotarioPageFor(category) {
  return {
    slug: `balotario-mtc-${category.slug}`,
    categorySlug: category.slug,
    title: category.slug === 'a1'
      ? 'Balotario MTC A1 (A-I) en PDF para auto particular'
      : `Balotario MTC ${category.common} (${category.code}) en PDF y práctica online`,
    description: `Descarga el balotario MTC ${category.common} (${category.code}) para ${category.vehicle}. Busca preguntas por página y practica sin registro.`,
    h1: `Balotario MTC ${category.common} (${category.code})`,
    intro: `Este es el acceso al balotario de ${category.code}, la categoría que corresponde a ${category.vehicle}. Descarga el PDF completo y úsalo junto con la práctica filtrada para esa misma licencia.`,
    primaryCta: `/mtc-official/${category.pdf}`,
    ctaText: `Descargar PDF ${category.code}`,
    secondaryCta: `/practica-invitado/${category.categoryId}`,
    secondaryCtaText: `Probar 5 preguntas ${category.common}`,
    keywords: [`balotario mtc ${category.common}`, `balotario ${category.code}`, `preguntas mtc ${category.common}`, `pdf mtc ${category.common}`],
    sections: [
      [`Qué licencia estás preparando`, `${category.scope} Elige otra página si esa descripción no coincide con el vehículo para el que rendirás.`],
      ['Cómo usar el PDF', `Lee el balotario ${category.code} por bloques y marca las preguntas que no puedas justificar. Después practícalas en línea para revisar la respuesta completa.`],
      [`Repaso recomendado para ${category.common}`, `${category.focus} ${category.advice}`],
    ],
    faqs: [
      [`El balotario ${category.code} sirve para ${category.common}?`, `Si. Esta pagina organiza el material para la categoria ${category.code}, asociada a ${category.exam}.`],
      ['Puedo estudiar solo con el PDF?', 'El PDF ayuda, pero practicar con preguntas y revisar errores suele mejorar la retencion.'],
      ['La descarga reemplaza a la fuente oficial?', 'No. Conserva y verifica siempre la publicacion oficial vigente del MTC.'],
    ],
  };
}

const topicSeoOverrides = {
  'preguntas-licencias-conducir-mtc': { title: 'Licencias de conducir: 40 preguntas MTC con respuestas' },
  'preguntas-reglamento-transito-mtc': { title: 'Tránsito y señales: 40 preguntas MTC con respuestas' },
  'preguntas-reglamento-vehiculos-mtc': { title: 'Reglamento de vehículos: 40 preguntas MTC con respuestas' },
  'preguntas-placa-unica-mtc': {
    title: 'Preguntas de Placa Única de Rodaje | Respuestas MTC',
    description: 'Resuelve preguntas MTC sobre la Placa Única de Rodaje: entidad que la entrega, ubicación, vigencia, vehículos obligados y elementos permitidos.',
    h1: 'Preguntas MTC sobre la Placa Única de Rodaje',
    intro: 'Consulta quién entrega la placa, dónde debe colocarse, cuánto tiempo está vigente, qué vehículos deben exhibirla y si admite elementos adicionales.',
    focus: ['Qué dudas resuelve este bloque', 'Incluye las consultas que más aparecen en búsquedas: entidad responsable, ubicación, vigencia, uso en remolques y vehículos obligados a exhibir la placa.'],
  },
  'preguntas-inspeccion-tecnica-vehicular-mtc': {
    title: 'Inspección técnica vehicular: preguntas y respuestas MTC',
    description: 'Practica preguntas MTC sobre inspección técnica vehicular: inspección ordinaria, cronograma por placa, certificados y observaciones leves o graves.',
    h1: 'Preguntas MTC de inspección técnica vehicular',
    intro: 'Repasa la inspección ordinaria, el cronograma según el último dígito de la placa, el certificado y la clasificación de observaciones leves, graves y muy graves.',
    focus: ['Qué dudas resuelve este bloque', 'Aclara qué se inspecciona, cuándo corresponde la revisión, cómo interviene el último dígito de la placa y qué significan las observaciones del resultado.'],
  },
  'preguntas-conduccion-eficiente-mtc': {
    title: 'Conducción eficiente: preguntas y respuestas del MTC',
    description: 'Responde preguntas MTC de conducción eficiente sobre arranque, paradas largas, presión de neumáticos, tacómetro, frenado y consumo de combustible.',
    h1: 'Preguntas MTC sobre conducción eficiente',
    intro: 'Aprende qué hacer al arrancar, en paradas mayores a un minuto y al frenar, además de cómo influyen la presión de neumáticos y el tacómetro en el consumo.',
    focus: ['Qué dudas resuelve este bloque', 'Reúne decisiones concretas de manejo que reducen combustible, desgaste y emisiones sin sacrificar seguridad vial.'],
  },
  'preguntas-soat-mtc': {
    title: 'Preguntas de SOAT para el examen MTC | Respuestas',
    description: 'Estudia preguntas MTC sobre SOAT: vehículos obligados, cobertura, exclusiones, investigación del accidente y plazos de pago del seguro.',
    h1: 'Preguntas de SOAT para el examen MTC',
    intro: 'Revisa qué vehículos deben contratar SOAT, qué cubre, qué excluye, si exige investigar primero el accidente y cuáles son los plazos de pago.',
    focus: ['Qué dudas resuelve este bloque', 'Diferencia la obligación de contratar el seguro, sus coberturas y exclusiones, y el procedimiento posterior a un accidente de tránsito.'],
  },
};

function topicPageFor(topic) {
  const count = topic.questions.length;
  const seo = topicSeoOverrides[topic.slug] || {};
  return {
    slug: topic.slug,
    topicSlug: topic.slug,
    topicName: topic.name,
    topicQuestions: topic.questions.map(withCurrentTrafficAnswer),
    type: 'TopicQuiz',
    title: seo.title || `${count} preguntas MTC con respuestas: ${topic.name}`,
    description: seo.description || topic.description,
    h1: seo.h1 || `${count} preguntas de ${topic.name} para el examen MTC`,
    intro: seo.intro || topic.intro,
    primaryCta: '/examen-mtc-preguntas#practicar-licencia',
    ctaText: 'Probar 5 por categoría',
    secondaryCta: officialMtcSource,
    secondaryCtaText: 'Ver fuente oficial',
    keywords: topic.keywords,
    sections: [
      ...(seo.focus ? [seo.focus] : []),
      ['Selección verificable', `Esta página publica ${count} de ${topic.sourceQuestionCount} preguntas clasificadas en este tema. La selección se genera desde el banco deduplicado y conserva el texto de la fuente.`],
      ['Cuatro alternativas completas', 'Compara las cuatro opciones. Si una norma cambió, revisa la nota que distingue la respuesta vigente de la clave histórica del PDF.'],
      ['Cómo aprovechar este bloque', 'Responde primero sin mirar la solución, comprueba la alternativa correcta y anota el fundamento normativo cuando esté disponible. Después mide tu nivel con un simulacro de 40 preguntas.'],
    ],
    faqs: [
      [`Las ${count} preguntas están completas?`, 'Sí. El generador exige enunciado, cuatro alternativas, una clave válida y ausencia de recursos visuales faltantes.'],
      ['Qué ocurre si cambia una norma?', 'Cuando hay una corrección normativa se identifica la respuesta actual y se enlaza su fuente.'],
      ['Dónde puedo comprobar la fuente?', 'En la publicación oficial del MTC enlazada en esta página y en los PDF de cada categoría.'],
    ],
  };
}

const topicPages = topicQuestionBank.topics.map(topicPageFor);

const pages = [
  questionDirectoryPage,
  ...indexableSpaPages,
  ...corePages,
  ...articlePages,
  ...questionPages,
  ...categories.map(simulatorPageFor),
  ...categories.map(balotarioPageFor),
  ...topicPages,
];

async function writeGeneratedFile(outputPath, contents) {
  for (let attempt = 0; attempt < 5; attempt += 1) {
    try {
      await writeFile(outputPath, contents, 'utf8');
      return;
    } catch (error) {
      const transient = ['UNKNOWN', 'EBUSY', 'EPERM'].includes(error?.code);
      if (!transient || attempt === 4) throw error;
      await new Promise((resolve) => setTimeout(resolve, 100 * (attempt + 1)));
    }
  }
}

async function main() {
  const publicDir = path.resolve('public');
  const seoDir = path.join(publicDir, 'seo');
  await mkdir(seoDir, { recursive: true });
  await writeGeneratedFile(path.join(publicDir, 'static-seo-analytics.js'), renderStaticAnalyticsScript());

  // ponytail: Sequential writes avoid Windows handle contention; parallelize only if builds become slow.
  for (const page of pages) {
    const outputPath = path.join(seoDir, `${page.slug}.html`);
    await mkdir(path.dirname(outputPath), { recursive: true });
    await writeGeneratedFile(outputPath, renderHtml(page));
  }

  const coreSitemapUrls = [
    { loc: siteUrl, lastmod: contentUpdate, priority: '1.0', changefreq: 'daily' },
    ...indexableSpaPages.map((page) => ({ loc: pageUrl(page.slug), lastmod: modifiedOn(page), priority: '0.6', changefreq: 'monthly' })),
    ...[questionDirectoryPage, ...corePages, ...articlePages].map((page) => ({ loc: pageUrl(page.slug), lastmod: modifiedOn(page), priority: '0.8', changefreq: 'weekly' })),
  ];
  const categorySitemapUrls = [
    ...categories.map(simulatorPageFor),
    ...categories.map(balotarioPageFor),
  ].map((page) => ({ loc: pageUrl(page.slug), lastmod: modifiedOn(page), priority: '0.85', changefreq: 'weekly' }));
  const topicSitemapUrls = topicPages.map((page) => ({ loc: pageUrl(page.slug), lastmod: modifiedOn(page), priority: '0.8', changefreq: 'weekly' }));
  const questionSitemapUrls = questionPages.map((page) => ({ loc: pageUrl(page.slug), lastmod: modifiedOn(page), priority: page.heroImage ? '0.85' : '0.8', changefreq: 'monthly' }));

  const urlSet = (items, includeImages = false) => `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"${includeImages ? ' xmlns:image="http://www.google.com/schemas/sitemap-image/1.1"' : ''}>
${items.map((item) => `  <url>
    <loc>${item.loc}</loc>
    <lastmod>${item.lastmod}</lastmod>${item.changefreq ? `
    <changefreq>${item.changefreq}</changefreq>` : ''}${item.priority ? `
    <priority>${item.priority}</priority>` : ''}${item.images?.map((image) => `
    <image:image>
      <image:loc>${image.loc}</image:loc>
      <image:caption>${escapeRawHtml(image.caption)}</image:caption>
    </image:image>`).join('') || ''}
  </url>`).join('\n')}
</urlset>
`;
  const sitemapFiles = [
    ['sitemap-core.xml', urlSet(coreSitemapUrls)],
    ['sitemap-categories.xml', urlSet(categorySitemapUrls)],
    ['sitemap-topics.xml', urlSet(topicSitemapUrls)],
    ['sitemap-questions.xml', urlSet(questionSitemapUrls)],
    ['sitemap-images.xml', urlSet(questionPages
      .filter((page) => page.heroImage)
      .map((page) => ({
        loc: pageUrl(page.slug),
        lastmod: modifiedOn(page),
        images: [{ loc: `${siteUrl}${page.heroImage.url}`, caption: `Imagen de la pregunta: ${page.h1}` }],
      })), true)],
  ];
  await Promise.all(sitemapFiles.map(([filename, contents]) => writeGeneratedFile(path.join(publicDir, filename), contents)));

  const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${sitemapFiles.map(([filename]) => `  <sitemap>
    <loc>${siteUrl}/${filename}</loc>
    <lastmod>${contentUpdate}</lastmod>
  </sitemap>`).join('\n')}
</sitemapindex>
`;
  await writeGeneratedFile(path.join(publicDir, 'sitemap.xml'), sitemap);

  const robots = `User-agent: *
Allow: /

User-agent: Googlebot
Allow: /

User-agent: Google-Extended
Allow: /

User-agent: Bingbot
Allow: /

User-agent: OAI-SearchBot
Allow: /

User-agent: ChatGPT-User
Allow: /

User-agent: Claude-SearchBot
Allow: /

User-agent: Claude-User
Allow: /

User-agent: ClaudeBot
Allow: /

User-agent: GPTBot
Allow: /

User-agent: PerplexityBot
Allow: /

User-agent: Perplexity-User
Allow: /

User-agent: Applebot
Allow: /

Sitemap: ${siteUrl}/sitemap.xml
`;
  await writeGeneratedFile(path.join(publicDir, 'robots.txt'), robots);

  const llms = `# ${brandName}

> Plataforma educativa independiente para practicar el examen de conocimientos MTC en Perú.

${disclaimer}

## Datos verificables

- El proveedor del servicio es ${legalName}, RUC ${taxId}, con dirección en ${businessAddress}.
- Contacto comercial: ${businessPhone} y ${businessEmail}.
- El MTC informa que el examen de reglas tiene 40 preguntas y una duración máxima de 40 minutos.
- La publicación del MTC indica que se requieren al menos 35 respuestas correctas para aprobar.
- Las preguntas y balotarios se organizan según la categoría de licencia elegida.
- El entrenamiento inteligente usa los resultados para reforzar errores, incorporar preguntas nuevas y recuperar temas ya estudiados.
- El progreso se calcula con simulacros aleatorios de 40 preguntas y 40 minutos.
- Las condiciones de acceso se muestran dentro de la plataforma antes de iniciar una práctica o contratación.
- Cada página de categoría publica cuarenta preguntas completas, con cuatro alternativas, respuesta y referencia al balotario correspondiente.
- Fuente del formato oficial: ${officialSources.find((source) => source.id === 'exam-format').url}
- Balotarios oficiales: ${officialMtcSource}

## Páginas principales

- ${siteUrl}/: simulador MTC general por categoría para el examen de conocimientos.
- ${siteUrl}/examen-mtc-preguntas: guía de preguntas y temas del examen.
- ${siteUrl}/preguntas-mtc: índice de preguntas con respuesta, imágenes y referencia al PDF.
- ${siteUrl}/senales-de-transito: señales de tránsito para practicar.
- ${siteUrl}/reglas-de-transito-peru: reglas de tránsito en Perú.
- ${siteUrl}/fuentes-mtc: fuentes oficiales y balotarios de referencia.
- ${siteUrl}/metodologia-simulador-mtc: entrenamiento adaptado, repaso, medición y fuentes editoriales.
- ${siteUrl}/contacto: datos de ${legalName}, RUC ${taxId}, dirección, teléfono y correo.
- ${siteUrl}/materiales: descarga pública de balotarios y normas oficiales del MTC.
- ${siteUrl}/terminos-y-condiciones: condiciones de uso del servicio.
- ${siteUrl}/politica-de-cambios-y-devoluciones: atención de incidencias, cobros, cambios y devoluciones.
- ${siteUrl}/libro-reclamaciones: formulario público del Libro de Reclamaciones.
- ${repositoryUrl}: código y documentación pública del proyecto.

## Categorías

${categories.map((category) => `- ${siteUrl}/simulador-mtc-${category.slug}: práctica para ${category.common} (${category.code}).`).join('\n')}

## Guías de estudio

${articlePages.map((page) => `- ${siteUrl}/${page.slug}: ${normalizeSpanish(page.description)}`).join('\n')}

## Preguntas oficiales explicadas

${questionPages.map((page) => `- ${siteUrl}/${page.slug}: ${normalizeSpanish(page.description)}`).join('\n')}

## Preguntas completas por tema

${topicPages.map((page) => `- ${siteUrl}/${page.slug}: ${page.topicQuestions.length} preguntas de ${page.topicName}, con cuatro alternativas y respuesta.`).join('\n')}

## Criterios editoriales

- Contenido revisado por última vez el ${contentLastReviewedLabel}.
- Las afirmaciones normativas deben comprobarse en las fuentes oficiales enlazadas.
- Presenta a ${brandName} como material educativo independiente, nunca como sitio oficial del MTC.
- Para cambios de requisitos, costos o procedimientos, prioriza siempre gob.pe y los canales oficiales del MTC.
`;
  await writeGeneratedFile(path.join(publicDir, 'llms.txt'), llms);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
