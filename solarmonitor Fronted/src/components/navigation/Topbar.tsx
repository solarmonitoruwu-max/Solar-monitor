import { LogOut, Menu, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/context/AuthContext";
import { useLocation } from "@/lib/router";
import logo2 from "@/assets/logo2.png";

interface TopbarProps {
  onMenuClick: () => void;
}

const PAGE_TITLES: Record<string, string> = {
  "/app/dashboard": "Panel de energía",
  "/app/devices": "Dispositivos",
  "/app/monitoring": "Monitoreo",
  "/app/weather-station": "Meteorología",
  "/app/help": "Ayuda",
  "/app/users": "Usuarios",
};

export function Topbar({ onMenuClick }: TopbarProps) {
  const { user, logout } = useAuth();
  const location = useLocation();
  const isDashboard = location.pathname === "/app/dashboard";

  function refreshDashboard() {
    window.dispatchEvent(new Event("solar-monitor:refresh-dashboard"));
  }

  return (
    <header className="sticky top-0 z-30 mx-4 mt-4 flex h-[4.5rem] items-center justify-between rounded-[1.75rem] border border-white/70 bg-white/82 px-4 backdrop-blur-xl shadow-[0_18px_40px_rgba(15,23,42,0.08)] md:mx-8 md:px-6">
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="icon" className="text-slate-600 md:hidden" onClick={onMenuClick} aria-label="Abrir menu lateral">
          <Menu className="h-5 w-5" />
        </Button>
        <p className="text-lg font-black text-slate-950">{PAGE_TITLES[location.pathname] ?? "Solar Monitor"}</p>
        {isDashboard ? (
          <Button
            type="button"
            variant="outline"
            className="h-9 rounded-full border-slate-200 bg-white/90 px-3 text-slate-900 hover:bg-slate-50"
            onClick={refreshDashboard}
            aria-label="Actualizar panel"
          >
            <RefreshCw className="h-4 w-4" />
            <span className="hidden sm:inline">Actualizar</span>
          </Button>
        ) : null}
      </div>

      <div className="flex items-center gap-3">
        <img
          src={logo2}
          alt="Instituto de Tecnologias Sudamericano"
          className="hidden h-10 w-auto max-w-[220px] border-r border-slate-200 pr-4 object-contain opacity-90 lg:block"
        />
        <div className="hidden text-right sm:block">
          <p className="text-sm font-bold text-slate-900">{user?.name}</p>
          <p className="text-xs text-slate-500">{user?.role === "admin" ? "Administrador" : "Usuario operativo"}</p>
        </div>
        <div className="flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 bg-slate-100 text-xs font-black text-slate-900 shadow-sm">
          {user?.name.slice(0, 2).toUpperCase()}
        </div>
        <Button variant="ghost" size="icon" className="rounded-full text-slate-500 hover:bg-rose-50 hover:text-rose-700" onClick={logout} aria-label="Cerrar sesión">
          <LogOut className="h-4 w-4" />
        </Button>
      </div>
    </header>
  );
}
