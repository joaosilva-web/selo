"use client";

export function PrintButton() {
  return (
    <button className="btn acc" onClick={() => window.print()}>
      Imprimir
    </button>
  );
}
