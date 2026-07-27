import { FormEvent, useEffect, useRef, useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { Eye, EyeOff, Loader2, Lock, Mail } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/context/AuthContext";
import logo1 from "@/assets/logo1.jpeg";

declare global {
  interface Window {
    google?: {
      accounts?: {
        id?: {
          initialize: (options: {
            client_id: string;
            callback: (response: { credential?: string }) => void;
          }) => void;
          renderButton: (element: HTMLElement, options: Record<string, string | number | boolean>) => void;
        };
      };
    };
  }
}

const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID?.trim();

function GoogleIcon() {
  return (
    <svg aria-hidden="true" className="h-4 w-4" viewBox="0 0 24 24">
      <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
      <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
      <path fill="#FBBC05" d="M5.84 14.1c-.22-.66-.35-1.36-.35-2.1s.13-1.44.35-2.1V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l3.66-2.84z" />
      <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06L5.84 9.9C6.71 7.3 9.14 5.38 12 5.38z" />
    </svg>
  );
}

function normalizeErrorMessage(error: unknown) {
  if (error instanceof Error) {
    if (error.message.toLowerCase().includes("credenciales")) {
      return "No pudimos iniciar sesión con esos datos. Revisa el correo y la contraseña.";
    }
    return error.message;
  }

  return "No pudimos iniciar sesión en este momento. Intenta nuevamente.";
}

export function LoginPage() {
  const { isAuthenticated, login, loginWithGoogle } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const googleButtonRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();

  useEffect(() => {
    if (!GOOGLE_CLIENT_ID || !googleButtonRef.current) return;

    let cancelled = false;

    function renderGoogleButton() {
      if (cancelled || !googleButtonRef.current || !window.google?.accounts?.id) return;

      window.google.accounts.id.initialize({
        client_id: GOOGLE_CLIENT_ID,
        callback: async ({ credential }) => {
          if (!credential) {
            const message = "Google no devolvió una credencial válida.";
            setErrorMessage(message);
            toast.error(message);
            return;
          }

          setErrorMessage("");
          setIsGoogleLoading(true);
          try {
            await loginWithGoogle(credential);
            toast.success("Sesión iniciada con Google");
            navigate("/app");
          } catch (error) {
            const friendlyMessage = normalizeErrorMessage(error);
            setErrorMessage(friendlyMessage);
            toast.error(friendlyMessage);
          } finally {
            setIsGoogleLoading(false);
          }
        },
      });

      googleButtonRef.current.innerHTML = "";
      window.google.accounts.id.renderButton(googleButtonRef.current, {
        theme: "outline",
        size: "large",
        shape: "pill",
        text: "continue_with",
        width: 336,
        locale: "es",
      });
    }

    if (window.google?.accounts?.id) {
      renderGoogleButton();
      return () => {
        cancelled = true;
      };
    }

    const script = document.createElement("script");
    script.src = "https://accounts.google.com/gsi/client";
    script.async = true;
    script.defer = true;
    script.onload = renderGoogleButton;
    script.onerror = () => {
      const message = "No se pudo cargar el inicio con Google.";
      setErrorMessage(message);
      toast.error(message);
    };
    document.head.appendChild(script);

    return () => {
      cancelled = true;
    };
  }, [loginWithGoogle, navigate]);

  if (isAuthenticated) {
    return <Navigate to="/app" replace />;
  }

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setErrorMessage("");
    setIsLoading(true);

    try {
      await login(email, password);
      toast.success("Sesión iniciada correctamente");
      navigate("/app");
    } catch (error) {
      const friendlyMessage = normalizeErrorMessage(error);
      setErrorMessage(friendlyMessage);
      toast.error(friendlyMessage);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <main className="relative min-h-screen overflow-hidden bg-[radial-gradient(circle_at_top,_rgba(16,185,129,0.14),_transparent_26%),linear-gradient(180deg,_#f6fbf8_0%,_#edf7f2_36%,_#f8fbff_100%)] text-slate-900">
      <div className="pointer-events-none absolute inset-0 opacity-50">
        <div className="absolute inset-0 bg-[linear-gradient(rgba(15,23,42,0.03)_1px,transparent_1px),linear-gradient(90deg,rgba(15,23,42,0.03)_1px,transparent_1px)] bg-[size:72px_72px]" />
        <div className="login-ambient absolute left-[-8rem] top-16 h-72 w-72 rounded-full bg-emerald-300/20 blur-3xl" />
        <div className="login-ambient absolute bottom-[-5rem] right-[-4rem] h-80 w-80 rounded-full bg-cyan-200/30 blur-3xl" />
        <div className="login-glow absolute left-[26%] top-[56%] h-72 w-72 -translate-x-1/2 rounded-full bg-emerald-400/14 blur-3xl" />
      </div>

      <div className="relative mx-auto flex min-h-screen max-w-7xl items-center justify-center px-4 py-10 sm:px-6 lg:px-8">
        <div className="grid w-full items-center gap-10 lg:grid-cols-[1.05fr_460px]">
          <section className="login-form-fade hidden space-y-8 lg:block">
            <div className="flex items-center gap-4">
              <div className="rounded-[1.75rem] border border-white/70 bg-white/80 p-2 shadow-[0_20px_45px_rgba(15,23,42,0.08)] backdrop-blur-md">
                <img
                  src={logo1}
                  alt="Logo Solar Monitor"
                  className="h-16 w-16 rounded-2xl object-cover ring-1 ring-emerald-100"
                />
              </div>
              <div>
                <p className="font-display text-3xl leading-none text-slate-950">Solar Monitor</p>
                <p className="mt-1 text-xs font-bold uppercase tracking-[0.28em] text-emerald-700">Energy Platform</p>
              </div>
            </div>

            <div className="max-w-2xl space-y-5">
              <p className="text-sm font-bold uppercase tracking-[0.3em] text-emerald-700">Monitoreo fotovoltaico</p>
              <h1 className="max-w-2xl text-5xl font-black leading-[1.02] tracking-tight text-slate-950 xl:text-6xl">
                Control visual y claro para generación, consumo e históricos solares.
              </h1>
              <p className="max-w-xl text-lg leading-8 text-slate-600">
                Una interfaz simple para supervisar dispositivos IoT, comparar comportamiento energético y revisar el estado del sistema en tiempo real.
              </p>
            </div>

            <div className="grid max-w-2xl gap-4 sm:grid-cols-3">
              <FeatureCard title="Tiempo real" description="Lecturas actualizadas desde cada monitor solar conectado." />
              <FeatureCard title="Comparativa" description="Balance visual entre generación y consumo cuando existan ambos datos." />
              <FeatureCard title="Históricos" description="Seguimiento resumido por hora, día y mes para un análisis rápido." />
            </div>
          </section>

          <section className="flex justify-center">
            <form
              className="login-panel-reveal w-full max-w-md rounded-[2rem] border border-white/70 bg-white/88 p-6 shadow-[0_30px_80px_rgba(15,23,42,0.12)] backdrop-blur-xl sm:p-8"
              onSubmit={handleSubmit}
            >
              <div className="mb-8">
                <div className="mb-5 flex items-center gap-4">
                  <div className="rounded-[1.4rem] border border-emerald-100 bg-white p-2 shadow-[0_18px_35px_rgba(16,185,129,0.12)]">
                    <img
                      src={logo1}
                      alt="Logo Solar Monitor"
                      className="h-14 w-14 rounded-[1rem] object-cover"
                    />
                  </div>
                  <div>
                    <p className="font-display text-2xl leading-none text-slate-950">Solar Monitor</p>
                    <p className="mt-1 text-[11px] font-bold uppercase tracking-[0.28em] text-emerald-700">Acceso seguro</p>
                  </div>
                </div>

                <h2 className="text-3xl font-black tracking-tight text-slate-950">Iniciar sesión</h2>
                <p className="mt-2 max-w-sm text-sm leading-6 text-slate-500">
                  Accede al dashboard para revisar generación, consumo y estado del monitoreo solar.
                </p>
              </div>

              <div className="space-y-5">
                <div className="space-y-2">
                  <Label htmlFor="email" className="text-slate-700">
                    Correo
                  </Label>
                  <div className="group relative">
                    <Mail className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400 transition-colors group-focus-within:text-emerald-700" />
                    <Input
                      id="email"
                      type="email"
                      value={email}
                      onChange={(event) => {
                        setEmail(event.target.value);
                        if (errorMessage) setErrorMessage("");
                      }}
                      className="h-12 rounded-2xl border-slate-200 bg-white pl-11 text-slate-900 shadow-sm"
                      placeholder="usuario@solarmonitor.local"
                      autoComplete="email"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-3">
                    <Label htmlFor="password" className="text-slate-700">
                      Contraseña
                    </Label>
                    <button
                      type="button"
                      className="text-xs font-bold text-slate-500 transition hover:text-slate-900"
                      onClick={() => setShowPassword((current) => !current)}
                      aria-label={showPassword ? "Ocultar contraseña" : "Mostrar contraseña"}
                    >
                      {showPassword ? "Ocultar" : "Mostrar"}
                    </button>
                  </div>
                  <div className="group relative">
                    <Lock className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400 transition-colors group-focus-within:text-emerald-700" />
                    <Input
                      id="password"
                      type={showPassword ? "text" : "password"}
                      value={password}
                      onChange={(event) => {
                        setPassword(event.target.value);
                        if (errorMessage) setErrorMessage("");
                      }}
                      className="h-12 rounded-2xl border-slate-200 bg-white pl-11 pr-12 text-slate-900 shadow-sm"
                      autoComplete="current-password"
                    />
                    <button
                      type="button"
                      className="absolute right-3 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
                      onClick={() => setShowPassword((current) => !current)}
                      aria-label={showPassword ? "Ocultar contraseña" : "Mostrar contraseña"}
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                {errorMessage ? (
                  <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm leading-6 text-rose-700">
                    {errorMessage}
                  </div>
                ) : null}

                <div className="space-y-3">
                  <div className="flex items-center gap-3 text-xs font-bold uppercase tracking-[0.22em] text-slate-400">
                    <span className="h-px flex-1 bg-slate-200" />
                    o
                    <span className="h-px flex-1 bg-slate-200" />
                  </div>
                  {GOOGLE_CLIENT_ID ? (
                    <div className={`flex justify-center ${isGoogleLoading ? "pointer-events-none opacity-60" : ""}`} ref={googleButtonRef} />
                  ) : (
                    <Button
                      type="button"
                      variant="outline"
                      className="h-11 w-full rounded-2xl border-slate-200 bg-white text-sm font-black text-slate-800 shadow-sm hover:bg-slate-50"
                      disabled={isLoading || isGoogleLoading}
                      onClick={() => {
                        const message = "El inicio con Google aún no está configurado.";
                        setErrorMessage(message);
                        toast.info(message);
                      }}
                    >
                      <GoogleIcon />
                      Iniciar sesión con Google
                    </Button>
                  )}
                  <p className="text-center text-xs leading-5 text-slate-500">
                    Solo para correos autorizados previamente por el administrador.
                  </p>
                </div>

                <Button
                  type="submit"
                  className="login-submit h-12 w-full overflow-hidden rounded-2xl bg-emerald-500 text-base font-black text-slate-950 shadow-[0_16px_35px_rgba(16,185,129,0.24)] hover:bg-emerald-400"
                  disabled={isLoading || isGoogleLoading}
                >
                  {isLoading ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Ingresando...
                    </>
                  ) : (
                    "Entrar al dashboard"
                  )}
                </Button>
              </div>

            </form>
          </section>
        </div>
      </div>
    </main>
  );
}

function FeatureCard({ title, description }: { title: string; description: string }) {
  return (
    <article className="rounded-3xl border border-white/60 bg-white/60 p-5 shadow-[0_18px_45px_rgba(15,23,42,0.07)] backdrop-blur-md transition duration-300 hover:-translate-y-1 hover:shadow-[0_22px_50px_rgba(15,23,42,0.1)]">
      <p className="text-sm font-black uppercase tracking-[0.22em] text-emerald-700">{title}</p>
      <p className="mt-3 text-sm leading-6 text-slate-600">{description}</p>
    </article>
  );
}
