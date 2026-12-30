import Link from "next/link";

export default function Home() {
  return (
    <div className="flex flex-1 flex-col items-center justify-center px-6 py-16">
      <main className="w-full max-w-xl rounded-2xl bg-white p-8 shadow-sm border border-black/5">
        <p className="text-sm font-semibold tracking-wide text-brand uppercase">Bingo familiar</p>
        <h1 className="mt-2 text-4xl font-bold tracking-tight text-foreground">
          Bingo 75 bolas
        </h1>
        <p className="mt-4 text-lg text-muted leading-8">
          Cartón completo. Opcional línea y 4 esquinas. Sigue las bolas en vivo desde tu celular.
        </p>

        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <Link
            href="/admin"
            className="tap inline-flex items-center justify-center rounded-full bg-brand px-6 py-3 text-white font-semibold hover:bg-brand-dark transition-colors"
          >
            Panel administrador
          </Link>
        </div>

        <div className="mt-8 rounded-xl bg-background p-4 text-sm text-muted">
          <p className="font-medium text-foreground">¿Eres jugador?</p>
          <p className="mt-1">
            Usa el enlace que te compartió el administrador (termina en <span className="font-mono">/jugar/...</span>).
          </p>
        </div>
      </main>
      <p className="mt-6 text-xs text-muted">Hecho para jugar en familia, en cualquier país.</p>
    </div>
  );
}
