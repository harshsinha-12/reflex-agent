/* Usage against a limit. Turns orange for the last fifth. */
export function Meter({
  label,
  value,
  max,
  unit,
}: {
  label: string;
  value: number;
  max: number;
  unit: string;
}) {
  const share = Math.min(1, Math.max(0, value / max));
  return (
    <div className="meter" data-high={share >= 0.8 || undefined}>
      <p>
        <span>{label}</span>
        <span>
          {value} of {max} {unit}
        </span>
      </p>
      <div
        className="meter-track"
        role="meter"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={max}
        aria-valuenow={value}
        aria-valuetext={`${value} of ${max} ${unit}`}
      >
        <div style={{ width: `${share * 100}%` }} />
      </div>
    </div>
  );
}
