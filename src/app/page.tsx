import Link from "next/link";

export default function Home() {
  return (
    <div className="min-h-screen flex flex-col bg-dark-surface">
      <div className="w-full h-1.5 bg-dark-tertiary" />
      <div className="flex flex-col gap-gutter-sm bg-dark-surface-container-low border-b border-dark-tertiary px-gutter-md py-gutter-sm">
        <div className="flex items-center justify-between max-w-3xl w-full mx-auto">
          <span className="font-label text-label-sm text-dark-on-surface uppercase">Nochevieja en Familia</span>
          <span className="font-label text-label-sm text-dark-tertiary uppercase">Brindis 2026</span>
        </div>
      </div>

      <main className="flex flex-1 flex-col items-center justify-center px-gutter-lg py-gutter-xl">
        <div className="relative w-full max-w-xl overflow-hidden rounded-xl border border-dark-tertiary shadow-sm festive-banner">
          <div className="p-gutter-lg bg-dark-surface-container-lowest/90 flex flex-col gap-gutter-md">
            <div className="flex items-center gap-gutter-sm">
              <span className="material-symbols-outlined text-headline-md text-dark-tertiary" style={{ fontVariationSettings: "'FILL' 1" }} aria-hidden="true">
                auto_awesome
              </span>
              <span className="font-label text-label-sm text-dark-tertiary uppercase">BINGO 75 · EDICIÓN NOCHEVIEJA NOCTURNA</span>
            </div>

            <h1 className="font-headline text-display-lg text-dark-on-surface">Bingo 75 bolas</h1>
            <p className="font-body text-body-md leading-relaxed text-dark-on-surface-variant">
              Cartón completo. Opcional línea y 4 esquinas. Sigue las bolas en vivo desde tu celular.
            </p>

            <div className="flex flex-col gap-gutter-sm sm:flex-row">
              <Link
                href="/admin"
                className="tap inline-flex items-center justify-center gap-gutter-sm rounded-full bg-dark-primary px-gutter-lg py-3 text-dark-on-primary font-label text-label-lg shadow-sm hover:bg-dark-primary-container hover:text-dark-on-primary-container transition-colors"
              >
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">dashboard</span>
                <span>Panel administrador</span>
              </Link>
            </div>

            <div className="rounded-lg bg-dark-surface-container border border-dark-outline-variant p-gutter-md font-body text-body-sm text-dark-on-surface-variant">
              <p className="font-label text-label-lg text-dark-on-surface">¿Eres jugador?</p>
              <p className="mt-1">
                Usa el enlace que te compartió el administrador (termina en <span className="font-mono text-dark-tertiary">/jugar/...</span>).
              </p>
            </div>
          </div>
        </div>
        <p className="mt-gutter-lg font-body text-body-sm text-dark-on-surface-variant">
          Hecho para jugar en familia, en cualquier país.
        </p>
      </main>
    </div>
  );
}
