import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import type { Category } from "../types";
import { CategoryIcon } from "./CategoryIcon";

interface CategorySelectorProps {
  categories: Category[];
  selectedId: number | null;
  onSelect: (categoryId: number) => void;
}

const ITEM_HEIGHT = 54; // px per wheel slot (3 visible slots = 162px borderless floating wheel)

export function getMiddleCategoryIndex(length: number): number {
  if (length <= 0) return 0;
  return Math.floor((length - 1) / 2);
}

export function CategorySelector({
  categories,
  selectedId,
  onSelect,
}: CategorySelectorProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const rafRef = useRef<number | null>(null);
  const didInitialPositionRef = useRef(false);
  const lastReportedIdRef = useRef<number | null>(selectedId);

  const resolvedIndex = (() => {
    const found = categories.findIndex((c) => c.id === selectedId);
    return found >= 0 ? found : getMiddleCategoryIndex(categories.length);
  })();

  const [scrollIndex, setScrollIndex] = useState<number>(resolvedIndex);

  const scrollToIndex = useCallback(
    (index: number, behavior: ScrollBehavior) => {
      const container = scrollRef.current;
      if (!container || categories.length === 0) return;
      const clamped = Math.max(0, Math.min(categories.length - 1, index));
      container.scrollTo({
        top: clamped * ITEM_HEIGHT,
        behavior,
      });
    },
    [categories.length],
  );

  // Position wheel synchronously on first paint at the middle category (no top flash)
  useLayoutEffect(() => {
    const container = scrollRef.current;
    if (!container || categories.length === 0) return;

    if (!didInitialPositionRef.current) {
      didInitialPositionRef.current = true;
      container.scrollTop = resolvedIndex * ITEM_HEIGHT;
      setScrollIndex(resolvedIndex);
      lastReportedIdRef.current = categories[resolvedIndex]?.id ?? null;
      return;
    }

    if (selectedId !== null && selectedId !== lastReportedIdRef.current) {
      const nextIdx = categories.findIndex((c) => c.id === selectedId);
      if (nextIdx >= 0) {
        lastReportedIdRef.current = selectedId;
        setScrollIndex(nextIdx);
        scrollToIndex(nextIdx, "smooth");
      }
    }
  }, [categories, resolvedIndex, scrollToIndex, selectedId]);

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
      }
    };
  }, []);

  function handleScroll() {
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
    }
    rafRef.current = window.requestAnimationFrame(() => {
      const container = scrollRef.current;
      if (!container || categories.length === 0) return;

      const rawIndex = container.scrollTop / ITEM_HEIGHT;
      const clampedFloat = Math.max(
        0,
        Math.min(categories.length - 1, rawIndex),
      );
      setScrollIndex(clampedFloat);

      const snappedIndex = Math.round(clampedFloat);
      const centeredCategory = categories[snappedIndex];
      if (
        centeredCategory &&
        centeredCategory.id !== lastReportedIdRef.current
      ) {
        lastReportedIdRef.current = centeredCategory.id;
        onSelect(centeredCategory.id);
      }
    });
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLDivElement>) {
    if (categories.length === 0) return;
    const current = Math.round(scrollIndex);
    if (e.key === "ArrowDown") {
      e.preventDefault();
      scrollToIndex(current + 1, "smooth");
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      scrollToIndex(current - 1, "smooth");
    }
  }

  return (
    <div
      tabIndex={0}
      role="listbox"
      aria-label="Expense categories"
      onKeyDown={handleKeyDown}
      className="relative overflow-hidden focus-visible:outline-2 focus-visible:outline-offset-2 rounded-xl"
      style={{
        height: `${ITEM_HEIGHT * 3}px`,
        outlineColor: "var(--accent-mint)",
      }}
    >
      {/* Top Canvas Fade Mask (puts previous category softly in shadow) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 z-20"
        style={{
          height: `${ITEM_HEIGHT}px`,
          background: "var(--wheel-fade-top)",
        }}
      />

      {/* Bottom Canvas Fade Mask (puts next category softly in shadow) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 z-20"
        style={{
          height: `${ITEM_HEIGHT}px`,
          background: "var(--wheel-fade-bottom)",
        }}
      />

      {/* Borderless Ordered Vertical Scroll Track */}
      <div
        ref={scrollRef}
        onScroll={handleScroll}
        className="relative z-10 h-full overflow-y-auto snap-y snap-mandatory no-scrollbar"
        style={{
          paddingTop: `${ITEM_HEIGHT}px`,
          paddingBottom: `${ITEM_HEIGHT}px`,
        }}
      >
        {categories.map((cat, index) => {
          const offset = index - scrollIndex;
          const absOffset = Math.abs(offset);
          const isCenter = absOffset < 0.45;

          const scale = Math.max(0.78, 1 - absOffset * 0.16);
          const rotateX = Math.max(-30, Math.min(30, -offset * 24));
          const opacity = Math.max(0.16, 1 - absOffset * 0.56);

          return (
            <button
              key={cat.id}
              type="button"
              role="option"
              aria-selected={isCenter}
              onClick={() => {
                lastReportedIdRef.current = cat.id;
                onSelect(cat.id);
                scrollToIndex(index, "smooth");
              }}
              style={{
                height: `${ITEM_HEIGHT}px`,
                transform: `perspective(400px) rotateX(${rotateX}deg) scale(${scale})`,
                opacity,
                color: isCenter
                  ? "var(--ink-primary)"
                  : "var(--ink-secondary)",
                textShadow: isCenter
                  ? "none"
                  : "0 2px 6px rgba(0, 0, 0, 0.08)",
              }}
              className="w-full snap-center flex items-center justify-center gap-2.5 px-4 cursor-pointer select-none"
            >
              <CategoryIcon
                name={cat.icon}
                className="w-4 h-4 shrink-0 transition-transform"
                style={{
                  color: isCenter
                    ? "var(--accent-mint)"
                    : "var(--ink-secondary)",
                }}
              />
              <span
                className={
                  isCenter
                    ? "text-lg font-semibold tracking-tight"
                    : "text-sm font-normal"
                }
              >
                {cat.name}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
