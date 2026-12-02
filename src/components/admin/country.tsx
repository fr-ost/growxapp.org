import { countryFlag, countryName } from "@/lib/geo/country";

/** A user's country for the admin console: flag and English name, or a muted note until one is recorded. */
export function Country({ code, className = "" }: { code: string | null | undefined; className?: string }) {
  const name = countryName(code);
  if (!name || !code) {
    return (
      <span className={`text-muted ${className}`} title="Recorded at the user's next signed-in visit or extension check-in">
        Not recorded
      </span>
    );
  }
  return (
    <span className={`whitespace-nowrap ${className}`} title={code} data-testid="user-country">
      <span aria-hidden="true">{countryFlag(code)}</span> {name}
    </span>
  );
}
