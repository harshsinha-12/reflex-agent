import { useId, type KeyboardEvent } from 'react';

type Props = {
  said: string;
  hint: string;
  listening: boolean;
  held: boolean;
  running: boolean;
  onPress: () => void;
  onRelease: () => void;
  /* Screen readers send a bare click with nothing to hold. */
  onBareClick: () => void;
  onStop: () => void;
  /* Ids are unique by default. Pass a prefix to get fixed ones. */
  idPrefix?: string;
};

const isPressKey = (e: KeyboardEvent) => e.key === ' ' || e.key === 'Enter';

/* Hold to talk, let go to run. Stop sits beside the mic while something is running. */
export function TalkBar({
  said,
  hint,
  listening,
  held,
  running,
  onPress,
  onRelease,
  onBareClick,
  onStop,
  idPrefix,
}: Props) {
  const generated = useId();
  const id = (name: string) => `${idPrefix ?? generated}${name}`;
  return (
    <div className="talk" role="group" aria-label="Talk to Reflex">
      <button
        type="button"
        className={held ? 'mic down' : 'mic'}
        id={id('mic')}
        aria-labelledby={id('micLabel')}
        onPointerDown={(e) => {
          if (e.button) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          onPress();
        }}
        onPointerUp={onRelease}
        onPointerCancel={onRelease}
        onLostPointerCapture={onRelease}
        onBlur={onRelease}
        onKeyDown={(e) => {
          if (!isPressKey(e)) return;
          e.preventDefault();
          if (!e.repeat) onPress();
        }}
        onKeyUp={(e) => {
          if (!isPressKey(e)) return;
          e.preventDefault();
          onRelease();
        }}
        onContextMenu={(e) => e.preventDefault()}
        onClick={(e) => {
          if (e.detail === 0) onBareClick();
        }}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <rect x="9" y="2.5" width="6" height="12" rx="3" />
          <path d="M5 11a7 7 0 0 0 14 0M12 18v3.5" />
        </svg>
      </button>
      <p id={id('said')}>{said}</p>
      <div className="hearing">
        <span className={listening ? 'wave on' : 'wave'} id={id('wave')} aria-hidden="true">
          {Array.from({ length: 9 }, (_, i) => (
            <i key={i} />
          ))}
        </span>
        <span id={id('micLabel')}>{hint}</span>
      </div>
      <button type="button" className="stop" id={id('stop')} disabled={!running} onClick={onStop}>
        Stop <kbd>esc</kbd>
      </button>
    </div>
  );
}
