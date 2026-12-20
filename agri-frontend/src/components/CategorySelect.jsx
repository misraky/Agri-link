import { useEffect, useMemo, useRef, useState } from 'react';
import { getCategoryMeta, sortCategoriesForDisplay } from '../utils/categoryMeta';

function CategoryIcon({ kind }) {
  switch (kind) {
    case 'all':
      return (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <rect x="3" y="3" width="7" height="7" rx="1.5" />
          <rect x="14" y="3" width="7" height="7" rx="1.5" />
          <rect x="3" y="14" width="7" height="7" rx="1.5" />
          <rect x="14" y="14" width="7" height="7" rx="1.5" />
        </svg>
      );
    case 'cereals':
      return (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M12 22V6" />
          <path d="M12 8c-3 0-5-2-5-5 3 0 5 2 5 5Z" />
          <path d="M12 8c3 0 5-2 5-5-3 0-5 2-5 5Z" />
          <path d="M12 14c-3 0-5-2-5-5 3 0 5 2 5 5Z" />
          <path d="M12 14c3 0 5-2 5-5-3 0-5 2-5 5Z" />
        </svg>
      );
    case 'vegetables':
      return (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M6 19c2.5-6.5 6.5-10.5 13-13-2.5 6.5-6.5 10.5-13 13Z" />
          <path d="M15 4c1-1.5 3-2 5-1-1 2-.5 4-2 5" />
          <path d="M9.5 15.5 14 11" />
        </svg>
      );
    case 'fruits':
      return (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M12 7c2.5-2.5 6-2 7.5 1 2 4-1 12-5 12-1 0-1.8-.4-2.5-.4s-1.5.4-2.5.4c-4 0-7-8-5-12 1.5-3 5-3.5 7.5-1Z" />
          <path d="M12 7c0-2.5 1.5-4 3.5-4.5" />
        </svg>
      );
    case 'pulses':
      return (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M4 20c9 0 16-7 16-16-9 0-16 7-16 16Z" />
          <circle cx="9.5" cy="14.5" r="1.5" fill="currentColor" />
          <circle cx="14.5" cy="9.5" r="1.5" fill="currentColor" />
        </svg>
      );
    case 'oilseeds':
      return (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M12 3s6 6.5 6 11a6 6 0 1 1-12 0c0-4.5 6-11 6-11Z" />
          <path d="M10 15.5a2.5 2.5 0 0 0 2.5 2" />
        </svg>
      );
    default:
      return (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M12 22c0-7-5-12-10-13 1 7 5 11 10 12Z" />
          <path d="M12 22c0-8.5 5-14 10-16-1 8-5 13-10 15Z" />
        </svg>
      );
  }
}

export function CategorySelect({
  id,
  value,
  categories = [],
  onChange,
  includeAllOption = false,
  allLabel = 'All Categories',
  placeholder = 'Select a category',
  fallbackName = '',
}) {
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const rootRef = useRef(null);
  const listboxId = `${id}-listbox`;

  const options = useMemo(() => {
    const ordered = sortCategoriesForDisplay(categories).map((cat) => {
      const meta = getCategoryMeta(cat.name, cat.description);
      return {
        value: cat.id,
        label: cat.name,
        code: meta.code,
        kind: meta.kind,
        hint: meta.hint,
      };
    });

    if (value && !ordered.some((o) => o.value === value)) {
      const fallbackLabel = fallbackName || 'Current Category';
      const meta = getCategoryMeta(fallbackLabel);
      ordered.unshift({
        value,
        label: fallbackLabel,
        code: meta.code,
        kind: meta.kind,
        hint: meta.hint,
      });
    }

    if (includeAllOption) {
      return [
        {
          value: '',
          label: allLabel,
          code: 'ALL',
          kind: 'all',
          hint: 'Browse across every agricultural category',
        },
        ...ordered,
      ];
    }

    return ordered;
  }, [categories, value, includeAllOption, allLabel, fallbackName]);

  const selectedOption = options.find((o) => o.value === value) || null;

  useEffect(() => {
    if (!open) return undefined;
    const idx = options.findIndex((o) => o.value === value);
    setActiveIndex(idx >= 0 ? idx : 0);

    const onPointerDown = (e) => {
      if (rootRef.current && !rootRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open, options, value]);

  const commitOption = (opt) => {
    if (!opt) return;
    onChange(opt.value);
    setOpen(false);
  };

  const handleTriggerKeyDown = (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (!open) {
        setOpen(true);
      } else if (options.length > 0) {
        setActiveIndex((prev) => (prev + 1) % options.length);
      }
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (!open) {
        setOpen(true);
      } else if (options.length > 0) {
        setActiveIndex((prev) => (prev <= 0 ? options.length - 1 : prev - 1));
      }
    } else if (e.key === 'Enter' || e.key === ' ') {
      if (open) {
        e.preventDefault();
        commitOption(options[activeIndex] || selectedOption || options[0]);
      }
    } else if (e.key === 'Home' && open) {
      e.preventDefault();
      setActiveIndex(0);
    } else if (e.key === 'End' && open) {
      e.preventDefault();
      setActiveIndex(Math.max(0, options.length - 1));
    }
  };

  return (
    <div ref={rootRef} className={`cat-select${open ? ' is-open' : ''}`}>
      <button
        id={id}
        type="button"
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listboxId}
        data-value={value}
        className="cat-select-trigger"
        onClick={() => setOpen((prev) => !prev)}
        onKeyDown={handleTriggerKeyDown}
      >
        <span className="cat-select-trigger-main">
          <span className="cat-select-icon-chip" aria-hidden="true">
            <CategoryIcon kind={selectedOption?.kind || 'all'} />
          </span>
          <span className={`cat-select-value${!selectedOption ? ' is-placeholder' : ''}`}>
            {selectedOption ? selectedOption.label : placeholder}
          </span>
        </span>
        <svg
          className="cat-select-chevron"
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <polyline points="6 9 12 15 18 9" />
        </svg>
      </button>

      {open ? (
        <div id={listboxId} role="listbox" aria-label="Category options" className="cat-select-menu">
          <div className="cat-select-menu-header">
            <span>Our Categories</span>
            <span className="cat-select-menu-count">
              {categories.length} {categories.length === 1 ? 'category' : 'categories'}
            </span>
          </div>
          <div className="cat-select-options">
            {options.map((opt, idx) => {
              const isSelected = opt.value === value;
              const isActive = idx === activeIndex;
              return (
                <button
                  key={opt.value === '' ? '__all__' : opt.value}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  className={`cat-select-option${isSelected ? ' is-selected' : ''}${isActive ? ' is-active' : ''}`}
                  onMouseEnter={() => setActiveIndex(idx)}
                  onClick={() => commitOption(opt)}
                >
                  <span className="cat-select-option-icon" aria-hidden="true">
                    <CategoryIcon kind={opt.kind} />
                  </span>
                  <span className="cat-select-option-copy">
                    <span className="cat-select-option-title">
                      {opt.code ? <span className="cat-select-code">{opt.code}</span> : null}
                      <span>{opt.label}</span>
                    </span>
                    <span className="cat-select-option-hint">{opt.hint}</span>
                  </span>
                  {isSelected ? (
                    <span className="cat-select-check" aria-hidden="true">
                      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
                        <polyline points="20 6 9 17 4 12" />
                      </svg>
                    </span>
                  ) : null}
                </button>
              );
            })}
          </div>
        </div>
      ) : null}
    </div>
  );
}
