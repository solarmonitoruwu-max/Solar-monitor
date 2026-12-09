import { Copy, Link as LinkIcon } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { api } from "@/services/api";

export function publicServerUrl() {
  return api.config.baseUrl.replace(/\/api\/?$/, "") || window.location.origin;
}

export function ServerAddressCard() {
  const url = publicServerUrl();

  const copyUrl = async () => {
    try {
      await navigator.clipboard.writeText(url);
      toast.success("Dirección copiada");
    } catch {
      toast.error("No se pudo copiar. Selecciona la dirección y cópiala manualmente.");
    }
  };

  return (
    <section className="surface-card rounded-[1.75rem] border-emerald-200/80 p-5">
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div className="min-w-0">
          <p className="flex items-center gap-2 text-sm font-black text-slate-950">
            <LinkIcon className="h-4 w-4 text-emerald-700" />
            Dirección del servidor para tu ESP32 o Raspberry Pi
          </p>
          <p className="mt-2 break-all font-mono text-sm font-bold text-emerald-800">{url}</p>
        </div>
        <Button type="button" variant="outline" className="shrink-0 rounded-2xl" onClick={copyUrl}>
          <Copy className="h-4 w-4" />
          Copiar dirección
        </Button>
      </div>
      <p className="mt-3 rounded-2xl border border-amber-100 bg-amber-50/85 p-3 text-sm leading-6 text-amber-950">
        ¿Ya tenías un equipo instalado? Si usa otra dirección (por ejemplo, una que termina en trycloudflare.com),
        cámbiala por esta y vuelve a cargar el código. El DEVICE_ID y el DEVICE_KEY no cambian.
      </p>
    </section>
  );
}
