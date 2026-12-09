import type { ReactNode } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ClipboardCheck,
  CloudSun,
  Cpu,
  Database,
  HelpCircle,
  KeyRound,
  LayoutDashboard,
  Link as LinkIcon,
  ListChecks,
  SunMedium,
  TerminalSquare,
  Wifi,
} from "lucide-react";
import { publicServerUrl, ServerAddressCard } from "@/components/common/ServerAddressCard";
import { NavLink } from "@/lib/router";

const helpSections = [
  ["Primeros pasos", "primeros-pasos"],
  ["Registrar dispositivo", "registrar-dispositivo"],
  ["Guardar credenciales", "guardar-credenciales"],
  ["Conectar panel solar", "panel-solar"],
  ["Conectar estación meteorológica", "meteorologia"],
  ["Ver datos en Dashboard", "dashboard"],
  ["Problemas frecuentes", "problemas"],
  ["Checklist final", "checklist"],
  ["Tus datos", "tus-datos"],
];

const dataAnswers = [
  {
    question: "¿Dónde se guardan?",
    answer: "En la base de datos del servidor de Solar Monitor. No se guardan en tu celular ni en tu navegador.",
  },
  {
    question: "¿Quién puede verlos?",
    answer: "En la aplicación, cada cuenta ve solamente sus propios dispositivos y lecturas. El responsable del servidor administra la base de datos y las copias.",
  },
  {
    question: "¿Hay copias de seguridad?",
    answer: "El servidor está configurado para crear una copia diaria y conservarla durante 30 días.",
  },
  {
    question: "¿Puedo descargarlos?",
    answer: "Las lecturas solares se descargan en PDF, un día a la vez, desde el Dashboard.",
  },
  {
    question: "¿Qué pasa si elimino un dispositivo?",
    answer: "Deja de aparecer en tu cuenta, pero sus lecturas se conservan en el servidor.",
  },
  {
    question: "¿Y si no hay conexión?",
    answer: "Si el servidor no está disponible, no podrás consultar la información ni se recibirán lecturas nuevas. Lo que ya estaba guardado se mantiene.",
  },
];

const quickStartSteps = [
  "Inicia sesión con tu cuenta de usuario operativo.",
  "Entra a Dispositivos y registra tu ESP32, Raspberry Pi u otro equipo IoT.",
  "Copia BACKEND_URL, DEVICE_ID y DEVICE_KEY al crear el dispositivo.",
  "Elige el endpoint correcto: panel solar o estación meteorológica.",
  "Carga el código en tu equipo y revisa si aparecen lecturas en Dashboard.",
];

const registerSteps = [
  "Abre Dispositivos.",
  "Presiona Nuevo dispositivo.",
  "Selecciona tipo de equipo y modelo.",
  "Guarda el DEVICE_ID y el DEVICE_KEY que muestra la app.",
  "Descarga el código base correspondiente y pega tus credenciales.",
];

const dashboardChecks = [
  "Si el Dashboard está vacío, probablemente todavía no llegó ninguna lectura.",
  "Revisa que el dispositivo esté creado en Dispositivos.",
  "Confirma que el endpoint use el DEVICE_ID correcto.",
  "Confirma que el código use el DEVICE_KEY guardado al crear el dispositivo.",
  "Espera unos segundos y actualiza el rango del Dashboard.",
];

const finalChecklist = [
  "Dispositivo creado",
  "DEVICE_ID copiado",
  "DEVICE_KEY guardado en lugar seguro",
  "Endpoint correcto seleccionado",
  "WiFi funcionando",
  "Payload JSON válido",
  "Lecturas visibles en Dashboard",
];

const troubleshooting = [
  {
    code: "-1",
    title: "El equipo no llegó al backend",
    text: "Suele indicar problema de WiFi, DNS, HTTPS, BACKEND_URL o servidor no disponible. Revisa que la URL no tenga espacios y que empiece con https://.",
  },
  {
    code: "400",
    title: "JSON inválido",
    text: "El backend recibió la solicitud, pero el contenido no cumple el formato esperado. Revisa nombres de campos, comas, llaves y que los valores sean numéricos.",
  },
  {
    code: "401/403",
    title: "Clave rechazada",
    text: "El DEVICE_KEY no corresponde al DEVICE_ID, está incompleto o no se envió en el header x-device-key. Si perdiste la clave, crea un nuevo dispositivo.",
  },
  {
    code: "404",
    title: "Ruta incorrecta",
    text: "El endpoint está mal escrito. Panel solar usa /readings y meteorología usa /weather-readings.",
  },
];

const solarPayload = `{
  "generation": {
    "voltage": 32.5,
    "current": 5.0,
    "power": 162.5,
    "energy": 12.35
  },
  "consumption": {
    "voltage": 120.0,
    "current": 1.1,
    "power": 132.0,
    "energy": 8.75
  }
}`;

const weatherPayload = `{
  "temperatureC": 26.5,
  "humidityPct": 58.0,
  "irradianceWm2": 740.0,
  "windSpeedMs": 2.4,
  "windDirectionDeg": 135.0,
  "pressureHpa": 1013.0,
  "rainfallMm": 0.0
}`;

export function HelpPage() {
  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <section className="surface-card rounded-[2rem] p-7" id="inicio">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-xs font-black uppercase tracking-[0.35em] text-emerald-700">Centro de ayuda</p>
            <h1 className="mt-3 font-display text-4xl text-slate-950 md:text-5xl">Conectar equipos a Solar Monitor</h1>
            <p className="mt-3 max-w-3xl text-base leading-7 text-slate-600">
              Guía rápida para registrar un dispositivo, guardar credenciales y enviar lecturas desde ESP32 o Raspberry Pi.
            </p>
          </div>
          <div className="rounded-3xl border border-emerald-100 bg-emerald-50/80 p-4 text-sm text-emerald-900">
            <p className="font-black">Resumen</p>
            <p className="mt-1 leading-6">Dispositivo IoT → API de SolarMonitor → PostgreSQL → Dashboard.</p>
          </div>
        </div>
      </section>

      <ServerAddressCard />

      <section className="surface-card rounded-[2rem] p-5">
        <SectionTitle icon={<ListChecks />} title="Índice" />
        <nav className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-4" aria-label="Secciones de ayuda">
          {helpSections.map(([label, id]) => (
            <a
              key={id}
              href={`#${id}`}
              className="rounded-2xl border border-slate-200 bg-white/85 px-4 py-3 text-sm font-bold text-slate-700 transition hover:border-emerald-200 hover:bg-emerald-50 hover:text-emerald-800"
            >
              {label}
            </a>
          ))}
        </nav>
      </section>

      <section className="grid gap-4 md:grid-cols-3">
        <NavCard to="/app/devices" icon={<Cpu />} title="Ir a Dispositivos" text="Crear equipos, copiar DEVICE_ID y descargar código base." />
        <NavCard to="/app/dashboard" icon={<LayoutDashboard />} title="Ir al Dashboard" text="Ver generación, consumo, balance e históricos solares." />
        <NavCard to="/app/weather-station" icon={<CloudSun />} title="Ir a Meteorología" text="Consultar temperatura, humedad, irradiancia y viento." />
      </section>

      <section className="grid gap-5 lg:grid-cols-[0.95fr_1.05fr]">
        <HelpPanel id="primeros-pasos" icon={<HelpCircle />} title="Primeros pasos" defaultOpen>
          <NumberedList items={quickStartSteps} />
        </HelpPanel>

        <HelpPanel id="registrar-dispositivo" icon={<Cpu />} title="Registrar dispositivo" defaultOpen>
          <NumberedList items={registerSteps} />
          <p className="mt-4 rounded-2xl border border-slate-200 bg-slate-50/90 p-4 text-sm leading-6 text-slate-600">
            Un mismo equipo puede enviar datos solares, meteorológicos o ambos si el código usa el endpoint correcto.
          </p>
        </HelpPanel>
      </section>

      <section id="guardar-credenciales" className="surface-card rounded-[2rem] border-amber-200/80 p-6">
        <SectionTitle icon={<KeyRound />} title="DEVICE_KEY" />
        <div className="mt-5 grid gap-4 lg:grid-cols-[1fr_1fr]">
          <div className="rounded-2xl border border-amber-100 bg-amber-50/85 p-5 text-amber-950">
            <p className="font-black">Solo aparece una vez</p>
            <p className="mt-2 text-sm leading-6">
              El DEVICE_KEY es secreto. SolarMonitor lo muestra únicamente al crear el dispositivo para evitar que otra persona pueda enviar datos en su nombre.
            </p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white/85 p-5">
            <p className="font-black text-slate-950">Qué debes guardar</p>
            <ul className="mt-3 space-y-2 text-sm leading-6 text-slate-600">
              <li>BACKEND_URL: dirección pública del servidor.</li>
              <li>DEVICE_ID: identificador del dispositivo.</li>
              <li>DEVICE_KEY: clave secreta de envío.</li>
            </ul>
          </div>
        </div>
        <div className="mt-4 rounded-2xl border border-rose-100 bg-rose-50/80 p-4 text-sm leading-6 text-rose-900">
          Si pierdes el DEVICE_KEY, no se puede recuperar. Registra un nuevo dispositivo y guarda la nueva clave en un lugar seguro.
        </div>
      </section>

      <section className="grid gap-5 lg:grid-cols-2">
        <ConnectionBlock
          id="panel-solar"
          icon={<SunMedium />}
          title="Conectar panel solar"
          endpoint={`${publicServerUrl()}/api/ingestion/devices/DEVICE_ID/readings`}
          notes={[
            "Usa este endpoint para generación, consumo o ambos.",
            "El DEVICE_KEY se envía en el header x-device-key.",
            "El payload debe contener números válidos.",
          ]}
        />
        <ConnectionBlock
          id="meteorologia"
          icon={<CloudSun />}
          title="Conectar estación meteorológica"
          endpoint={`${publicServerUrl()}/api/ingestion/devices/DEVICE_ID/weather-readings`}
          notes={[
            "Usa este endpoint para temperatura, humedad, irradiancia y viento.",
            "También usa el mismo header x-device-key.",
            "No mezcles el endpoint solar con el payload meteorológico.",
          ]}
        />
      </section>

      <section className="surface-card rounded-[2rem] p-6">
        <SectionTitle icon={<TerminalSquare />} title="Probar conexión manualmente" />
        <p className="mt-3 text-sm leading-6 text-slate-600">
          Esta sección es solo documentación. No envía datos automáticamente ni ejecuta llamadas al backend.
        </p>
        <div className="mt-5 grid gap-4 lg:grid-cols-2">
          <ExampleBlock
            title="Endpoint solar"
            endpoint={`POST ${publicServerUrl()}/api/ingestion/devices/DEVICE_ID/readings`}
            payload={solarPayload}
          />
          <ExampleBlock
            title="Endpoint meteorológico"
            endpoint={`POST ${publicServerUrl()}/api/ingestion/devices/DEVICE_ID/weather-readings`}
            payload={weatherPayload}
          />
        </div>
        <div className="mt-4 rounded-2xl border border-slate-200 bg-slate-50/90 p-4 text-sm leading-6 text-slate-600">
          Header requerido: <span className="font-mono font-bold text-slate-900">x-device-key: DEVICE_KEY</span>
        </div>
      </section>

      <HelpPanel id="dashboard" icon={<LayoutDashboard />} title="Ver datos en Dashboard" defaultOpen>
        <div className="grid gap-3 md:grid-cols-2">
          {dashboardChecks.map((item) => (
            <div key={item} className="flex gap-3 rounded-2xl border border-slate-200 bg-white/85 p-3 text-sm leading-6 text-slate-600">
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
              <span>{item}</span>
            </div>
          ))}
        </div>
      </HelpPanel>

      <section id="problemas" className="surface-card rounded-[2rem] p-6">
        <SectionTitle icon={<AlertTriangle />} title="Problemas frecuentes" />
        <div className="mt-5 grid gap-3 md:grid-cols-2">
          {troubleshooting.map((item) => (
            <article key={item.code} className="rounded-2xl border border-slate-200 bg-white/85 p-4">
              <div className="flex items-center gap-3">
                <span className="rounded-xl bg-slate-950 px-3 py-1 font-mono text-xs font-black text-emerald-200">{item.code}</span>
                <h3 className="font-black text-slate-950">{item.title}</h3>
              </div>
              <p className="mt-3 text-sm leading-6 text-slate-600">{item.text}</p>
            </article>
          ))}
        </div>
      </section>

      <section id="tus-datos" className="surface-card rounded-[2rem] p-6">
        <SectionTitle icon={<Database />} title="Tus datos" />
        <dl className="mt-5 grid gap-3 md:grid-cols-2">
          {dataAnswers.map((item) => (
            <div key={item.question} className="rounded-2xl border border-slate-200 bg-white/85 p-4">
              <dt className="font-black text-slate-950">{item.question}</dt>
              <dd className="mt-2 text-sm leading-6 text-slate-600">{item.answer}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section id="checklist" className="surface-card rounded-[2rem] p-6">
        <SectionTitle icon={<ClipboardCheck />} title="Checklist final" />
        <div className="mt-5 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {finalChecklist.map((item) => (
            <label key={item} className="flex min-h-16 items-center gap-3 rounded-2xl border border-slate-200 bg-white/85 p-4 text-sm font-bold text-slate-700">
              <input type="checkbox" className="h-4 w-4 rounded border-slate-300 text-emerald-600" />
              {item}
            </label>
          ))}
        </div>
      </section>
    </div>
  );
}

function SectionTitle({ icon, title }: { icon: ReactNode; title: string }) {
  return (
    <div className="flex items-center gap-3">
      <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-slate-100 text-slate-700">
        {icon}
      </div>
      <h2 className="text-xl font-black text-slate-950">{title}</h2>
    </div>
  );
}

function HelpPanel({
  id,
  icon,
  title,
  children,
  defaultOpen = false,
}: {
  id: string;
  icon: ReactNode;
  title: string;
  children: ReactNode;
  defaultOpen?: boolean;
}) {
  return (
    <details id={id} className="surface-card group rounded-[2rem] p-6" open={defaultOpen}>
      <summary className="flex cursor-pointer list-none items-center justify-between gap-4 [&::-webkit-details-marker]:hidden">
        <SectionTitle icon={icon} title={title} />
        <ChevronDown className="h-5 w-5 shrink-0 text-slate-500 transition group-open:rotate-180" />
      </summary>
      <div className="mt-5">{children}</div>
    </details>
  );
}

function NumberedList({ items }: { items: string[] }) {
  return (
    <ol className="space-y-3">
      {items.map((item, index) => (
        <li key={item} className="flex gap-3 rounded-2xl border border-slate-200 bg-white/80 p-3 text-sm leading-6 text-slate-600">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-emerald-500 text-xs font-black text-white">
            {index + 1}
          </span>
          {item}
        </li>
      ))}
    </ol>
  );
}

function NavCard({ to, icon, title, text }: { to: string; icon: ReactNode; title: string; text: string }) {
  return (
    <NavLink
      to={to}
      className="surface-card rounded-[1.75rem] p-5 transition hover:-translate-y-0.5 hover:border-emerald-200 hover:shadow-xl"
    >
      <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700">
        {icon}
      </div>
      <h2 className="mt-4 font-black text-slate-950">{title}</h2>
      <p className="mt-2 text-sm leading-6 text-slate-600">{text}</p>
    </NavLink>
  );
}

function ConnectionBlock({
  id,
  icon,
  title,
  endpoint,
  notes,
}: {
  id: string;
  icon: ReactNode;
  title: string;
  endpoint: string;
  notes: string[];
}) {
  return (
    <article id={id} className="surface-card rounded-[2rem] p-6">
      <SectionTitle icon={icon} title={title} />
      <div className="mt-5 rounded-2xl bg-slate-950 p-4">
        <div className="flex items-center gap-2 text-[10px] font-black uppercase tracking-[0.28em] text-emerald-300">
          <LinkIcon className="h-4 w-4" />
          Endpoint
        </div>
        <p className="mt-3 break-all font-mono text-sm leading-6 text-emerald-50">{endpoint}</p>
      </div>
      <ul className="mt-4 space-y-2 text-sm leading-6 text-slate-600">
        {notes.map((note) => (
          <li key={note} className="flex gap-2">
            <Wifi className="mt-1 h-4 w-4 shrink-0 text-emerald-600" />
            <span>{note}</span>
          </li>
        ))}
      </ul>
    </article>
  );
}

function ExampleBlock({ title, endpoint, payload }: { title: string; endpoint: string; payload: string }) {
  return (
    <article className="rounded-2xl border border-slate-200 bg-white/85 p-4">
      <h3 className="font-black text-slate-950">{title}</h3>
      <p className="mt-3 break-all rounded-xl bg-slate-950 px-3 py-2 font-mono text-xs leading-5 text-emerald-200">
        {endpoint}
      </p>
      <pre className="mt-3 max-h-80 overflow-auto rounded-xl bg-slate-950 p-3 font-mono text-xs leading-5 text-emerald-50">
        {payload}
      </pre>
    </article>
  );
}
