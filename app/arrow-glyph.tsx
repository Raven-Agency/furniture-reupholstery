export function ArrowGlyph({ up = false }: { up?: boolean }) {
  return <svg className="arrow-glyph" width="1em" height="1em" viewBox="0 0 16 16"
    fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"
    aria-hidden="true" focusable="false">
    <path d={up ? "M8 13V3M4 7l4-4 4 4" : "M4 12l8-8M6 4h6v6"} />
  </svg>;
}
