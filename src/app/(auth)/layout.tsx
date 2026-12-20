import Link from "next/link";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="wrap" style={{ minHeight: "100dvh", display: "grid", placeItems: "center", padding: "32px 16px" }}>
      <div style={{ width: "min(100%, 420px)" }}>
        <Link href="/" style={{ display: "inline-flex", gap: 10, alignItems: "center", fontWeight: 600, fontSize: 20, color: "var(--ink)", textDecoration: "none", marginBottom: 24 }}>
          <span style={{ width: 22, height: 22, borderRadius: "50%", background: "var(--acc)" }} /> Selo
        </Link>
        <div className="card">{children}</div>
      </div>
    </main>
  );
}
