import { useEffect, useId, useRef, useState } from 'react';
import { Icon } from './ui';

const MIN_YEAR = 1900;
const MONTHS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août',
  'septembre', 'octobre', 'novembre', 'décembre'];
const WEEKDAYS = ['lun', 'mar', 'mer', 'jeu', 'ven', 'sam', 'dim'];

const pad = number => String(number).padStart(2, '0');
const asISO = (year, month, day) => `${year}-${pad(month)}-${pad(day)}`;

function parseDate(value) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value ?? '');
  return match ? { year: +match[1], month: +match[2], day: +match[3] } : null;
}

const daysInMonth = (year, month) => new Date(year, month, 0).getDate();
const formatDate = date =>
  `${date.day === 1 ? '1er' : date.day} ${MONTHS[date.month - 1]} ${date.year}`;

export default function BirthdayField({ value, max, onChange }) {
  const [open, setOpen] = useState(false);
  const [view, setView] = useState(null);
  const [cursor, setCursor] = useState(null);
  const active = useRef(null);
  const pending = useRef(null);
  const wrap = useRef(null);
  const trigger = useRef(null);
  const grid = useRef(null);
  const id = useId();

  const now = new Date();
  const limit = parseDate(max) ?? { year: now.getFullYear(), month: now.getMonth() + 1,
    day: now.getDate() };
  const selected = parseDate(value);
  const fallback = { year: Math.max(MIN_YEAR, limit.year - 30), month: limit.month };
  const shown = view ?? selected ?? fallback;
  const years = Array.from({ length: limit.year - MIN_YEAR + 1 }, (_, i) => limit.year - i);

  const place = iso => {
    active.current = iso;
    setCursor(iso);
  };

  const focusDay = iso => {
    const target = grid.current?.querySelector(`[data-date="${iso}"]`);
    if (target) {
      pending.current = null;
      target.focus();
      return;
    }
    pending.current = iso;
  };

  const close = focusTrigger => {
    setOpen(false);
    if (focusTrigger) trigger.current?.focus();
  };

  useEffect(() => {
    if (!open) return;
    const anchor = selected ?? {
      year: view?.year ?? fallback.year,
      month: view?.month ?? fallback.month,
      day: view ? Number(active.current?.slice(8)) || 1 : 1,
    };
    const beyondLimit = anchor.year > limit.year
      || (anchor.year === limit.year && anchor.month > limit.month);
    const year = beyondLimit ? limit.year : Math.max(anchor.year, MIN_YEAR);
    const month = beyondLimit ? limit.month : anchor.month;
    const day = Math.min(anchor.day, daysInMonth(year, month),
      year === limit.year && month === limit.month ? limit.day : 31);
    const iso = asISO(year, month, day);
    setView({ year, month });
    place(iso);
    focusDay(iso);
  }, [open]);

  useEffect(() => {
    const iso = pending.current;
    if (!open || !iso) return;
    const target = grid.current?.querySelector(`[data-date="${iso}"]`);
    if (!target) return;
    pending.current = null;
    target.focus();
  }, [open, cursor, view]);

  useEffect(() => {
    if (!open) return;
    const dismiss = event => {
      if (!wrap.current?.contains(event.target)) close(false);
    };
    document.addEventListener('pointerdown', dismiss);
    return () => document.removeEventListener('pointerdown', dismiss);
  }, [open]);

  const moveTo = (year, month) => {
    if (year < MIN_YEAR || year > limit.year || (year === limit.year && month > limit.month))
      return;
    setView({ year, month });
    const day = Math.min(Number(active.current?.slice(8)) || 1, daysInMonth(year, month));
    place(asISO(year, month, day));
  };

  const shift = delta => {
    const date = new Date(shown.year, shown.month - 1 + delta, 1);
    moveTo(date.getFullYear(), date.getMonth() + 1);
  };

  const onGridKeyDown = event => {
    const button = event.target.closest('button[data-date]');
    const delta = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[event.key];
    if (!button || !delta) return;
    event.preventDefault();
    const date = parseDate(active.current) ?? parseDate(button.dataset.date);
    const moved = new Date(date.year, date.month - 1, date.day + delta);
    const iso = asISO(moved.getFullYear(), moved.getMonth() + 1, moved.getDate());
    if (iso > asISO(limit.year, limit.month, limit.day)) return;
    moveTo(moved.getFullYear(), moved.getMonth() + 1);
    place(iso);
    focusDay(iso);
  };

  const choose = iso => {
    onChange(iso);
    close(true);
  };

  const leading = (new Date(shown.year, shown.month - 1, 1).getDay() + 6) % 7;
  const total = daysInMonth(shown.year, shown.month);
  const picking = asISO(limit.year, limit.month, limit.day);
  const atStart = shown.year === MIN_YEAR && shown.month === 1;
  const atEnd = shown.year === limit.year && shown.month === limit.month;

  return (
    <div className="birthday-field" ref={wrap}>
      <label htmlFor={`${id}-trigger`} id={id}>Date de naissance</label>
      <button ref={trigger} id={`${id}-trigger`} type="button" className="birthday-trigger"
        aria-haspopup="dialog" aria-expanded={open} aria-labelledby={`${id} ${id}-value`}
        onClick={() => open ? close(false) : setOpen(true)}
        onKeyDown={event => {
          if (event.key !== 'Backspace' && event.key !== 'Delete') return;
          event.preventDefault();
          onChange('');
        }}>
        <span id={`${id}-value`} className={selected ? undefined : 'birthday-placeholder'}>
          {selected ? formatDate(selected) : 'jj/mm/aaaa'}
        </span>
        <Icon name="calendar" size={19} />
      </button>

      {open && <div className="birthday-popover" role="dialog" aria-modal="false"
        aria-label="Choisir une date de naissance"
        onKeyDown={event => {
          if (event.key !== 'Escape') return;
          event.stopPropagation();
          close(true);
        }}>
        <div className="birthday-nav">
          <button type="button" aria-label="Mois précédent" disabled={atStart} onClick={() => shift(-1)}>
            <Icon name="chevron-left" size={18} />
          </button>
          <div className="birthday-selectors">
            <select aria-label="Mois" value={shown.month}
              onChange={event => moveTo(shown.year, Number(event.target.value))}>
              {MONTHS.map((month, index) => <option key={month} value={index + 1}>{month}</option>)}
            </select>
            <select aria-label="Année" value={shown.year}
              onChange={event => moveTo(Number(event.target.value), shown.month)}>
              {years.map(year => <option key={year} value={year}>{year}</option>)}
            </select>
          </div>
          <button type="button" aria-label="Mois suivant" disabled={atEnd} onClick={() => shift(1)}>
            <Icon name="chevron-right" size={18} />
          </button>
        </div>

        <div className="birthday-weekdays" aria-hidden="true">
          {WEEKDAYS.map(day => <span key={day}>{day[0]}</span>)}
        </div>

        <div className="birthday-grid" ref={grid} role="group"
          aria-label={`${MONTHS[shown.month - 1]} ${shown.year}`} onKeyDown={onGridKeyDown}>
          {Array.from({ length: leading }, (_, index) => <span key={`gap-${index}`} />)}
          {Array.from({ length: total }, (_, index) => {
            const day = index + 1;
            const iso = asISO(shown.year, shown.month, day);
            return <button key={iso} type="button" data-date={iso} disabled={iso > picking}
              aria-pressed={iso === value} aria-label={formatDate({ year: shown.year,
                month: shown.month, day })} tabIndex={iso === cursor ? 0 : -1}
              onClick={() => choose(iso)}>{day}</button>;
          })}
        </div>

        {selected && <div className="birthday-foot">
          <span>{formatDate(selected)}</span>
          <button type="button" onClick={() => { onChange(''); close(true); }}>Effacer</button>
        </div>}
      </div>}
    </div>
  );
}
