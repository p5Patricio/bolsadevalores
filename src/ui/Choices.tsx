import { useId, type CSSProperties } from 'react';

interface Props {
  legend: string;
  /** `picture` leaves room for a face next to the name; null draws an empty frame. */
  items: { value: number; name: string; picture?: string | null }[];
  chosen: number | null;
  onChoose: (value: number) => void;
  className?: string;
  hideLegend?: boolean;
  /** Radios do not fire again when the chosen one is pressed. Set this to replay it. */
  replay?: boolean;
}

/** One choice out of several. Native radios, so arrow keys and screen readers just work. */
export function Choices({ legend, items, chosen, onChoose, className = '', hideLegend, replay }: Props) {
  const name = useId();
  return (
    <fieldset className={`choices ${className}`} style={{ '--count': items.length } as CSSProperties}>
      <legend className={hideLegend ? 'hidden' : undefined}>{legend}</legend>
      {items.map((item) => (
        <label key={item.value} className="choice">
          <input type="radio" name={name} checked={chosen === item.value} onChange={() => onChoose(item.value)}
            onClick={replay && chosen === item.value ? () => onChoose(item.value) : undefined} />
          <span>
            {item.picture !== undefined && (item.picture
              ? <img className="face" src={item.picture} alt="" width="38" height="38" loading="lazy" />
              : <i className="face" aria-hidden="true" />)}
            {item.name}
          </span>
        </label>
      ))}
    </fieldset>
  );
}
