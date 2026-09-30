export function connectionErrorMessage(offline: boolean): string {
  return offline
    ? "No tienes conexión a Internet. Revisa tu conexión y vuelve a intentarlo."
    : "No pudimos conectar con Solar Monitor. Vuelve a intentarlo en unos momentos.";
}

export function responseErrorMessage(status: number, message?: string, signingIn = false): string {
  if (status >= 500) return "Solar Monitor no está disponible en este momento. Vuelve a intentarlo en unos minutos.";
  if (status === 401) return signingIn
    ? "No pudimos iniciar sesión. Revisa tus datos de acceso e inténtalo de nuevo."
    : "Tu sesión terminó. Inicia sesión nuevamente para continuar.";
  if (status === 403) return "Tu cuenta no tiene acceso a esta acción. Contacta al administrador si necesitas ayuda.";
  if (status === 404) return "No encontramos lo que buscas. Actualiza la página e inténtalo de nuevo.";
  if (status === 429) return "Has realizado varios intentos seguidos. Espera unos minutos y vuelve a intentarlo.";
  return message || "No pudimos completar la acción. Revisa los datos e inténtalo de nuevo.";
}
