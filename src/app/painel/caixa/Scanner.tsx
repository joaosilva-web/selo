"use client";

import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import type { Html5Qrcode } from "html5-qrcode";
import { addStamp, lookupCustomer, redeemReward, type CaixaResult } from "@/app/actions/painel";
import styles from "./caixa.module.css";

export function Scanner() {
  const [result, setResult] = useState<CaixaResult | null>(null);
  const [camError, setCamError] = useState<string | null>(null);
  const [code, setCode] = useState("");
  const [pending, start] = useTransition();
  const qr = useRef<Html5Qrcode | null>(null);
  const busy = useRef(false);

  const stopCamera = useCallback(async () => {
    const q = qr.current;
    if (q?.isScanning) await q.stop().catch(() => {});
  }, []);

  const lookup = useCallback(
    (text: string) => {
      start(async () => {
        setResult(await lookupCustomer(text));
      });
    },
    [],
  );

  const startCamera = useCallback(async () => {
    setCamError(null);
    busy.current = false;
    try {
      const { Html5Qrcode } = await import("html5-qrcode");
      qr.current ??= new Html5Qrcode("leitor", { verbose: false });
      if (qr.current.isScanning) return;
      await qr.current.start(
        { facingMode: "environment" },
        { fps: 10, qrbox: { width: 240, height: 240 } },
        async (text) => {
          if (busy.current) return;
          busy.current = true;
          await stopCamera();
          lookup(text);
        },
        () => {},
      );
    } catch {
      setCamError("Não consegui abrir a câmera. Libere o acesso no navegador ou digite o código do cartão.");
    }
  }, [lookup, stopCamera]);

  useEffect(() => {
    startCamera();
    return () => {
      stopCamera();
    };
  }, [startCamera, stopCamera]);

  function next() {
    setResult(null);
    setCode("");
    startCamera();
  }

  const c = result?.customer;
  const ready = c ? c.stamps >= c.stampsRequired : false;

  return (
    <div className={styles.grid}>
      <div className="card">
        <div id="leitor" className={styles.reader} hidden={Boolean(result)} />
        {camError && !result && <p className="alert err">{camError}</p>}
        <form
          className={styles.manual}
          onSubmit={(e) => {
            e.preventDefault();
            if (code.trim()) {
              stopCamera();
              lookup(code);
            }
          }}
        >
          <label style={{ flex: 1 }}>
            Ou digite o código do cartão
            <input
              id="codigo"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="Ex.: 3F9A12BC"
              autoCapitalize="characters"
              autoComplete="off"
            />
          </label>
          <button className="btn" disabled={pending}>Buscar</button>
        </form>
      </div>

      <div className="card" aria-live="polite">
        {!result && <p className="mute">Aguardando um cartão…</p>}
        {result?.error && (
          <>
            <p className="alert err">{result.error}</p>
            <button className="btn block" style={{ marginTop: 14 }} onClick={next}>Tentar de novo</button>
          </>
        )}
        {c && (
          <div className={styles.customer}>
            <div>
              <h2 style={{ marginBottom: 4 }}>{c.name}</h2>
              <p className="mute" style={{ margin: 0 }}>{c.rewardsRedeemed} prêmio(s) já resgatado(s)</p>
            </div>
            <div className={styles.count}>
              <b>{c.stamps}</b>
              <span>de {c.stampsRequired} selos</span>
            </div>
            <div className="stamps" style={{ color: "var(--acc)" }}>
              {Array.from({ length: c.stampsRequired }, (_, i) => (
                <span key={i} className={`stamp ${i < c.stamps ? "on" : ""}`} />
              ))}
            </div>
            {result?.message && <p className="alert ok">{result.message}</p>}
            <button
              className="btn acc big block"
              disabled={pending}
              onClick={() => start(async () => setResult(await addStamp(c.id)))}
            >
              +1 selo
            </button>
            {ready && (
              <button
                className="btn big block"
                disabled={pending}
                onClick={() => start(async () => setResult(await redeemReward(c.id)))}
              >
                Resgatar: {c.rewardText}
              </button>
            )}
            <button className="btn ghost block" onClick={next}>Próximo cliente</button>
          </div>
        )}
      </div>
    </div>
  );
}
