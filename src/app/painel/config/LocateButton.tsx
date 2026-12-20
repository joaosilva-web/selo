"use client";

import { useState } from "react";

// Preenche latitude/longitude com a posição atual (útil quando o lojista está na loja).
export function LocateButton({ latId, lngId }: { latId: string; lngId: string }) {
  const [msg, setMsg] = useState<string | null>(null);
  return (
    <>
      <button
        type="button"
        className="btn ghost"
        onClick={() => {
          if (!navigator.geolocation) return setMsg("Seu navegador não informa a localização.");
          setMsg("Localizando…");
          navigator.geolocation.getCurrentPosition(
            (p) => {
              (document.getElementById(latId) as HTMLInputElement).value = p.coords.latitude.toFixed(6);
              (document.getElementById(lngId) as HTMLInputElement).value = p.coords.longitude.toFixed(6);
              setMsg(`Precisão de ~${Math.round(p.coords.accuracy)} m`);
            },
            () => setMsg("Não consegui pegar a localização."),
            { enableHighAccuracy: true, timeout: 15000 },
          );
        }}
      >
        Usar minha localização atual
      </button>
      {msg && <span className="mute small">{msg}</span>}
    </>
  );
}
