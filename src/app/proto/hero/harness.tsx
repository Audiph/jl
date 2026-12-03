'use client';

import {
  type FormEvent,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import { createPortal } from 'react-dom';
import {
  type Control,
  ControlName,
  CONTROLS,
  configOf,
  INITIAL_VALUES,
  SPEEDS,
  Treatment,
  TREATMENTS,
  type Values,
  variablesOf,
} from './controls';
import { Hero, WorkContext } from './variants';
import './proto.css';

enum Key {
  Right = 'ArrowRight',
  Left = 'ArrowLeft',
  ReplayLower = 'r',
  ReplayUpper = 'R',
}

const VARIANT_PARAM = 'v';
const WIDE_QUERY = '(min-width: 768px)';
const TYPING_TARGET = /^(INPUT|TEXTAREA|SELECT)$/;
const COPIED_LABEL = 'Copied';
const COPY_LABEL = 'Copy config';
const COPIED_MS = 1200;
const NOT_A_NUMBER = 0;

const initialTreatment = (): number => {
  const asked =
    Number(new URLSearchParams(window.location.search).get(VARIANT_PARAM)) ||
    NOT_A_NUMBER;
  return asked >= 1 && asked <= TREATMENTS.length ? asked - 1 : 0;
};

const wrapped = (index: number): number =>
  (index + TREATMENTS.length) % TREATMENTS.length;

interface SliderProps {
  readonly control: Control;
  readonly onChange: (name: ControlName, value: number) => void;
}

const Slider = ({ control, onChange }: SliderProps) => {
  const output = useRef<HTMLOutputElement>(null);
  const id = `proto-${control.name.replace(/\W+/g, '-')}`;
  const changed = (event: FormEvent<HTMLInputElement>) => {
    const value = Number(event.currentTarget.value);
    if (output.current) output.current.textContent = `${value}${control.unit}`;
    onChange(control.name, value);
  };
  return (
    <div className="proto-control">
      <label htmlFor={id}>{control.name}</label>
      <output ref={output} htmlFor={id}>
        {`${control.initial}${control.unit}`}
      </output>
      <input
        id={id}
        type="range"
        min={control.min}
        max={control.max}
        step={control.step}
        defaultValue={control.initial}
        onInput={changed}
      />
    </div>
  );
};

const readoutOf = (stage: HTMLElement): string => {
  const headline = stage.querySelector('h1');
  const words = headline?.lastElementChild;
  if (!headline || !words) return '';
  const style = getComputedStyle(headline);
  const lines = Math.round(
    words.getBoundingClientRect().height / parseFloat(style.lineHeight),
  );
  return `viewport ${window.innerWidth}px · headline ${parseFloat(style.fontSize).toFixed(1)}px · ${lines} lines`;
};

export const Harness = () => {
  const [active, setActive] = useState(initialTreatment);
  const [mount, setMount] = useState(0);
  const [speed, setSpeed] = useState(SPEEDS[0] ?? 1);
  const stage = useRef<HTMLDivElement>(null);
  const picker = useRef<HTMLElement>(null);
  const highlight = useRef<HTMLSpanElement>(null);
  const items = useRef<ReadonlyArray<HTMLButtonElement | null>>(
    TREATMENTS.map(() => null),
  );
  const readout = useRef<HTMLParagraphElement>(null);
  const values = useRef<Values>(INITIAL_VALUES);
  const treatment = TREATMENTS[active] ?? Treatment.Container;

  const showReadout = useCallback(() => {
    if (stage.current && readout.current)
      readout.current.textContent = readoutOf(stage.current);
  }, []);

  const apply = useCallback(() => {
    const element = stage.current;
    if (!element) return;
    variablesOf(values.current, speed).forEach(([name, value]) =>
      element.style.setProperty(name, value),
    );
    showReadout();
  }, [speed, showReadout]);

  const moveHighlight = useCallback(() => {
    const item = items.current[active];
    if (!item || !highlight.current) return;
    highlight.current.style.width = `${item.offsetWidth}px`;
    highlight.current.style.transform = `translateX(${item.offsetLeft}px)`;
  }, [active]);

  const replay = useCallback(() => setMount((count) => count + 1), []);

  const select = useCallback((index: number) => {
    setActive(wrapped(index));
    setMount((count) => count + 1);
  }, []);

  useLayoutEffect(() => apply(), [apply]);

  useLayoutEffect(() => {
    moveHighlight();
    showReadout();
    const url = new URL(window.location.href);
    url.searchParams.set(VARIANT_PARAM, `${active + 1}`);
    window.history.replaceState(null, '', url);
  }, [active, mount, moveHighlight, showReadout]);

  useEffect(() => {
    const frame = requestAnimationFrame(() =>
      requestAnimationFrame(() =>
        picker.current?.setAttribute('data-ready', ''),
      ),
    );
    return () => cancelAnimationFrame(frame);
  }, []);

  useEffect(() => {
    const resized = () => {
      moveHighlight();
      showReadout();
    };
    window.addEventListener('resize', resized);
    return () => window.removeEventListener('resize', resized);
  }, [moveHighlight, showReadout]);

  useEffect(() => {
    const pressed = (event: KeyboardEvent) => {
      const target = event.target;
      if (
        target instanceof HTMLElement &&
        (TYPING_TARGET.test(target.tagName) || target.isContentEditable)
      )
        return;
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      const number = Number.parseInt(event.key, 10);
      if (number >= 1 && number <= TREATMENTS.length) select(number - 1);
      else if (event.key === Key.Right) select(active + 1);
      else if (event.key === Key.Left) select(active - 1);
      else if (event.key === Key.ReplayLower || event.key === Key.ReplayUpper)
        replay();
    };
    document.addEventListener('keydown', pressed);
    return () => document.removeEventListener('keydown', pressed);
  }, [active, select, replay]);

  const changed = (name: ControlName, value: number) => {
    values.current = { ...values.current, [name]: value };
    apply();
  };

  const copy = (event: React.MouseEvent<HTMLButtonElement>) => {
    const button = event.currentTarget;
    void navigator.clipboard
      .writeText(configOf(treatment, values.current, speed))
      .then(() => {
        button.textContent = COPIED_LABEL;
        setTimeout(() => {
          button.textContent = COPY_LABEL;
        }, COPIED_MS);
      });
  };

  return (
    <>
      <div ref={stage} className="proto-stage">
        <Hero key={`${treatment}-${mount}`} treatment={treatment} />
        <WorkContext />
      </div>
      {createPortal(
        <>
          <details
            className="proto-panel"
            open={window.matchMedia(WIDE_QUERY).matches}
          >
            <summary>Controls</summary>
            {CONTROLS.map((control) => (
              <Slider key={control.name} control={control} onChange={changed} />
            ))}
            <div className="proto-row" role="group" aria-label="Intro speed">
              {SPEEDS.map((option) => (
                <button
                  key={option}
                  type="button"
                  className="proto-button"
                  aria-pressed={option === speed}
                  onClick={() => setSpeed(option)}
                >
                  {`${option}x`}
                </button>
              ))}
            </div>
            <p ref={readout} className="proto-readout" />
            <div className="proto-row">
              <button type="button" className="proto-button" onClick={copy}>
                {COPY_LABEL}
              </button>
            </div>
          </details>
          <nav
            ref={picker}
            className="proto-picker"
            aria-label="Prototype variants"
          >
            <span
              ref={highlight}
              className="proto-picker-highlight"
              aria-hidden="true"
            />
            {TREATMENTS.map((name, index) => (
              <button
                key={name}
                ref={(element) => {
                  items.current = items.current.with(index, element);
                }}
                type="button"
                className="proto-picker-item"
                data-active={index === active ? '' : undefined}
                aria-current={index === active ? 'true' : undefined}
                onClick={() => select(index)}
              >
                {name}
              </button>
            ))}
            <span className="proto-picker-divider" aria-hidden="true" />
            <button
              type="button"
              className="proto-picker-item proto-picker-replay"
              aria-label="Replay animation (R)"
              onClick={replay}
            >
              ↻
            </button>
          </nav>
        </>,
        document.body,
      )}
    </>
  );
};
