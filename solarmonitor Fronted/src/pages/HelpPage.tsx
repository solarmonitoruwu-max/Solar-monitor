import { CloudSun, Cpu, Download, HelpCircle, KeyRound, LayoutDashboard, LogIn, ShieldCheck, SunMedium, WifiOff } from "lucide-react";

const quickStartSteps = [
  "Inicia sesión con tu cuenta de usuario operativo.",
  "Entra a Dispositivos y registra tu ESP32 o Raspberry Pi.",
  "Guarda el DEVICE_ID y DEVICE_KEY al crear el dispositivo.",
  "Elige Panel solar o Estación meteorológica para ver el endpoint correcto.",
  "Carga esos datos en tu equipo IoT y revisa el Dashboard.",
];

const solarFields = [
  ["timestamp", "Fecha y hora de la lectura."],
  ["generation.power", "Potencia generada en kW."],
  ["generation.voltage", "Voltaje medido en generación."],
  ["generation.current", "Corriente medida en generación."],
  ["consumption.power", "Potencia consumida en kW."],
  ["consumption.voltage", "Voltaje medido en consumo."],
  ["consumption.current", "Corriente medida en consumo."],
];

const weatherFields = [
  ["timestamp", "Fecha y hora de la lectura."],
  ["temperature", "Temperatura ambiente."],
  ["humidity", "Humedad relativa."],
  ["irradiance", "Irradiancia solar."],
  ["windSpeed", "Velocidad del viento."],
];

const troubleshooting = [
  {
    title: "No puedo iniciar sesión",
    text: "Revisa correo, contraseña, conexión de red y que el servidor esté encendido. Si el error menciona servidor, espera unos segundos y vuelve a intentar.",
  },
  {
    title: "Entré con una cuenta nueva y no veo datos",
    text: "Es normal. Cada usuario tiene sus propios dispositivos y lecturas. Registra un dispositivo nuevo y conecta tu ESP32 o Raspberry Pi.",
  },
  {
    title: "No veo una opción en el menú",
    text: "El administrador solo gestiona usuarios. El usuario operativo ve dashboard, dispositivos, monitoreo, meteorología y ayuda.",
  },
  {
    title: "El dispositivo aparece sin conexión",
    text: "Revisa que el equipo esté encendido, con WiFi, usando la IP correcta del backend, el DEVICE_ID correcto y el DEVICE_KEY generado por la app.",
  },
  {
    title: "El ESP32 muestra Status: -1",
    text: "Normalmente significa que no pudo conectarse al backend. Revisa IP, puerto, backend encendido, misma red y que no exista un espacio accidental en la URL.",
  },
  {
    title: "El ESP32 muestra 401 o 403",
    text: "El backend recibió la solicitud, pero rechazó la clave. Revisa el header x-device-key, DEVICE_KEY y que pertenezca al mismo DEVICE_ID.",
  },
  {
    title: "El ESP32 muestra 404",
    text: "El endpoint está mal escrito. Solar usa /readings y meteorología usa /weather-readings.",
  },
  {
    title: "El ESP32 muestra 400",
    text: "El JSON no cumple el formato esperado. Revisa nombres de campos, números válidos y que el payload corresponda al endpoint elegido.",
  },
  {
    title: "Perdí el DEVICE_KEY",
    text: "Por seguridad solo se muestra al crear el dispositivo. Registra un dispositivo nuevo y guarda la nueva clave.",
  },
  {
    title: "No aparecen puntos en el gráfico",
    text: "Cambia el rango o la granularidad. Puede que existan datos históricos, pero no dentro del rango seleccionado.",
  },
  {
    title: "Los datos aparecen antiguos",
    text: "La app conserva la última lectura, pero no la presenta como actual si dejó de recibir datos. Revisa conexión y tiempo de envío del dispositivo.",
  },
  {
    title: "El balance no aparece",
    text: "El balance solo se muestra cuando generación y consumo pertenecen al mismo periodo temporal.",
  },
  {
    title: "Meteorología no muestra datos",
    text: "Selecciona Estación meteorológica en Dispositivos, usa /weather-readings y envía temperatura, humedad, irradiancia o viento.",
  },
  {
    title: "El reporte sale vacío",
    text: "Revisa que el dashboard tenga datos en el rango y granularidad seleccionados antes de descargar.",
  },
];

const connectionChecklist = [
  "PC servidor encendida.",
  "Backend y base de datos activos.",
  "ESP32 o Raspberry Pi encendido.",
  "WiFi conectado.",
  "BACKEND_IP correcto.",
  "DEVICE_ID correcto.",
  "DEVICE_KEY correcto.",
  "Endpoint correcto para solar o meteorología.",
  "Payload JSON válido.",
];

export function HelpPage() {
  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <section className="surface-card rounded-[2rem] p-7">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-xs font-black uppercase tracking-[0.35em] text-emerald-700">Centro de ayuda</p>
            <h1 className="mt-3 font-display text-4xl text-slate-950 md:text-5xl">Manual rápido de Solar Monitor</h1>
            <p className="mt-3 max-w-3xl text-base leading-7 text-slate-600">
              Guía práctica para usar la aplicación, registrar dispositivos y conectar un panel solar o una estación meteorológica.
            </p>
          </div>
          <div className="rounded-3xl border border-emerald-100 bg-emerald-50/80 p-4 text-sm text-emerald-900">
            <p className="font-black">Idea clave</p>
            <p className="mt-1 leading-6">Un ESP32 o Raspberry Pi puede enviar datos solares, meteorológicos o ambos según cómo esté configurado.</p>
          </div>
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <HelpMetric icon={<LogIn />} title="Inicio" text="Accede con tu correo y contraseña. La app abre la vista correspondiente según tu rol." />
        <HelpMetric icon={<LayoutDashboard />} title="Dashboard" text="Consulta generación, consumo, balance, última lectura, gráficos y reportes." />
        <HelpMetric icon={<Cpu />} title="Dispositivos" text="Registra el monitor IoT y copia sus credenciales de conexión." />
        <HelpMetric icon={<CloudSun />} title="Meteorología" text="Revisa temperatura, humedad, irradiancia solar y viento." />
      </section>

      <section className="grid gap-5 lg:grid-cols-[0.9fr_1.1fr]">
        <article className="surface-card rounded-[2rem] p-6">
          <SectionTitle icon={<HelpCircle />} title="Primeros pasos" />
          <ol className="mt-5 space-y-3">
            {quickStartSteps.map((step, index) => (
              <li key={step} className="flex gap-3 rounded-2xl border border-slate-200 bg-white/80 p-3 text-sm leading-6 text-slate-600">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-emerald-500 text-xs font-black text-white">
                  {index + 1}
                </span>
                {step}
              </li>
            ))}
          </ol>
        </article>

        <article className="surface-card rounded-[2rem] p-6">
          <SectionTitle icon={<KeyRound />} title="Credenciales de conexión" />
          <p className="mt-3 text-sm leading-6 text-slate-600">
            Todo equipo IoT necesita dos valores generados por SolarMonitor. El DEVICE_ID identifica al dispositivo y el DEVICE_KEY autoriza que el backend acepte sus lecturas.
          </p>
          <div className="mt-5 grid gap-3 md:grid-cols-2">
            <CodeBlock label="DEVICE_ID" value="Se muestra siempre en Dispositivos" />
            <CodeBlock label="DEVICE_KEY" value="Solo aparece al crear el dispositivo" />
          </div>
          <div className="mt-4 rounded-2xl border border-amber-100 bg-amber-50/80 p-4 text-sm leading-6 text-amber-900">
            Si pierdes el DEVICE_KEY, registra un nuevo dispositivo y guarda la clave generada.
          </div>
        </article>
      </section>

      <section className="grid gap-5 lg:grid-cols-2">
        <ConnectionCard
          icon={<SunMedium />}
          title="Conectar panel solar"
          endpoint="POST /api/ingestion/devices/:deviceId/readings"
          description="Usa esta conexión para enviar generación, consumo o ambos desde un ESP32 o Raspberry Pi."
          fields={solarFields}
        />
        <ConnectionCard
          icon={<CloudSun />}
          title="Conectar estación meteorológica"
          endpoint="POST /api/ingestion/devices/:deviceId/weather-readings"
          description="Usa esta conexión para enviar temperatura, humedad, irradiancia solar y velocidad del viento."
          fields={weatherFields}
        />
      </section>

      <section className="grid gap-5 lg:grid-cols-3">
        <InfoCard
          icon={<ShieldCheck />}
          title="Cuentas separadas"
          text="Cada usuario operativo ve sus propios dispositivos, lecturas solares, lecturas meteorológicas y configuración de monitoreo."
        />
        <InfoCard
          icon={<Download />}
          title="Reportes"
          text="El reporte descargado respeta el rango y la granularidad que estás viendo en el dashboard."
        />
        <InfoCard
          icon={<WifiOff />}
          title="Datos antiguos"
          text="Si no llegan lecturas recientes, la app muestra la última lectura disponible sin presentarla como dato actual."
        />
      </section>

      <section className="surface-card rounded-[2rem] p-6">
        <SectionTitle icon={<WifiOff />} title="Problemas frecuentes" />
        <div className="mt-5 grid gap-3 md:grid-cols-2">
          {troubleshooting.map((item) => (
            <article key={item.title} className="rounded-2xl border border-slate-200 bg-white/85 p-4">
              <h3 className="font-black text-slate-950">{item.title}</h3>
              <p className="mt-2 text-sm leading-6 text-slate-600">{item.text}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="surface-card rounded-[2rem] p-6">
        <SectionTitle icon={<ShieldCheck />} title="Checklist rápido de conexión" />
        <div className="mt-5 grid gap-3 md:grid-cols-3">
          {connectionChecklist.map((item, index) => (
            <div key={item} className="flex gap-3 rounded-2xl border border-slate-200 bg-white/85 p-3 text-sm text-slate-600">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-xs font-black text-emerald-700">
                {index + 1}
              </span>
              <span className="leading-6">{item}</span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

function HelpMetric({ icon, title, text }: { icon: React.ReactNode; title: string; text: string }) {
  return (
    <article className="surface-card rounded-[1.75rem] p-5">
      <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700">
        {icon}
      </div>
      <h2 className="mt-4 font-black text-slate-950">{title}</h2>
      <p className="mt-2 text-sm leading-6 text-slate-600">{text}</p>
    </article>
  );
}

function SectionTitle({ icon, title }: { icon: React.ReactNode; title: string }) {
  return (
    <div className="flex items-center gap-3">
      <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-slate-100 text-slate-700">
        {icon}
      </div>
      <h2 className="text-xl font-black text-slate-950">{title}</h2>
    </div>
  );
}

function CodeBlock({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl bg-slate-950 p-4">
      <p className="text-[10px] font-black uppercase tracking-[0.28em] text-emerald-300">{label}</p>
      <p className="mt-2 text-sm text-emerald-50">{value}</p>
    </div>
  );
}

function ConnectionCard({
  icon,
  title,
  endpoint,
  description,
  fields,
}: {
  icon: React.ReactNode;
  title: string;
  endpoint: string;
  description: string;
  fields: string[][];
}) {
  return (
    <article className="surface-card rounded-[2rem] p-6">
      <SectionTitle icon={icon} title={title} />
      <p className="mt-3 text-sm leading-6 text-slate-600">{description}</p>
      <p className="mt-5 break-all rounded-2xl bg-slate-950 px-4 py-3 font-mono text-sm leading-6 text-emerald-200">
        {endpoint}
      </p>
      <div className="mt-5 overflow-hidden rounded-2xl border border-slate-200 bg-white/85">
        {fields.map(([field, meaning]) => (
          <div key={field} className="grid gap-2 border-b border-slate-100 px-4 py-3 text-sm last:border-b-0 md:grid-cols-[170px_1fr]">
            <span className="font-mono text-xs font-bold text-slate-900">{field}</span>
            <span className="text-slate-600">{meaning}</span>
          </div>
        ))}
      </div>
    </article>
  );
}

function InfoCard({ icon, title, text }: { icon: React.ReactNode; title: string; text: string }) {
  return (
    <article className="surface-card rounded-[1.75rem] p-5">
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700">
          {icon}
        </div>
        <h2 className="font-black text-slate-950">{title}</h2>
      </div>
      <p className="mt-3 text-sm leading-6 text-slate-600">{text}</p>
    </article>
  );
}
