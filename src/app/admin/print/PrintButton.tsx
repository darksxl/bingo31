"use client";

export function PrintButton() {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="tap inline-flex items-center justify-center gap-gutter-sm rounded-full bg-dark-primary px-gutter-lg py-2.5 text-dark-on-primary font-label text-label-lg shadow-sm hover:bg-dark-primary-container hover:text-dark-on-primary-container transition-colors"
    >
      <span className="material-symbols-outlined text-title-md" aria-hidden="true">print</span>
      <span>Imprimir / guardar PDF</span>
    </button>
  );
}
