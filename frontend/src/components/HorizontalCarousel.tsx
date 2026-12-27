"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

interface HorizontalCarouselProps {
  ariaLabel: string;
  headerLeft: ReactNode;
  headerRight?: ReactNode;
  /** Hide headerRight when all items already fit without horizontal scrolling */
  hideHeaderRightWhenFits?: boolean;
  children: ReactNode;
  /** Visual surface tone for prev/next buttons */
  tone?: "default" | "warm";
  /** Optional extra classes on the horizontal scroll track */
  trackClassName?: string;
}

export function HorizontalCarousel({
  ariaLabel,
  headerLeft,
  headerRight,
  hideHeaderRightWhenFits = false,
  children,
  tone = "default",
  trackClassName = "gap-4",
}: HorizontalCarouselProps) {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const [canPrev, setCanPrev] = useState(false);
  const [canNext, setCanNext] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  const dragStateRef = useRef({
    active: false,
    startX: 0,
    startScrollLeft: 0,
    moved: false,
  });
  const suppressClickRef = useRef(false);

  const updateScrollState = useCallback(() => {
    const el = trackRef.current;
    if (!el) return;
    const maxScroll = el.scrollWidth - el.clientWidth;
    setCanPrev(el.scrollLeft > 4);
    setCanNext(maxScroll > 4 && el.scrollLeft < maxScroll - 4);
  }, []);

  useEffect(() => {
    const el = trackRef.current;
    if (!el) return;
    updateScrollState();
    const ro = new ResizeObserver(updateScrollState);
    ro.observe(el);
    return () => ro.disconnect();
  }, [updateScrollState, children]);

  useEffect(() => {
    const handlePointerMove = (e: PointerEvent) => {
      const state = dragStateRef.current;
      const el = trackRef.current;
      if (!state.active || !el) return;
      const dx = e.clientX - state.startX;
      if (!state.moved && Math.abs(dx) > 6) {
        state.moved = true;
        setIsDragging(true);
      }
      if (state.moved) {
        el.scrollLeft = state.startScrollLeft - dx;
      }
    };

    const handlePointerUp = () => {
      const state = dragStateRef.current;
      if (!state.active) return;
      state.active = false;
      if (state.moved) {
        suppressClickRef.current = true;
        window.setTimeout(() => {
          suppressClickRef.current = false;
        }, 120);
      }
      state.moved = false;
      setIsDragging(false);
    };

    window.addEventListener("pointermove", handlePointerMove);
    window.addEventListener("pointerup", handlePointerUp);
    window.addEventListener("pointercancel", handlePointerUp);
    return () => {
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerup", handlePointerUp);
      window.removeEventListener("pointercancel", handlePointerUp);
    };
  }, []);

  const scrollByStep = (direction: -1 | 1) => {
    const el = trackRef.current;
    if (!el) return;
    const step = Math.max(el.clientWidth * 0.8, 280);
    el.scrollBy({ left: direction * step, behavior: "smooth" });
  };

  const btnBase =
    tone === "warm"
      ? "border-[#D4C5B1] bg-white text-[var(--ink)] hover:border-[#B43E2B]/40 hover:text-[#9A3423]"
      : "border-[var(--border)] bg-[var(--surface)] text-[var(--ink)] hover:border-[var(--copper-soft)] hover:text-[var(--copper)]";

  const showArrows = canPrev || canNext;
  const showHeaderRight = headerRight && (!hideHeaderRightWhenFits || showArrows);

  const handlePointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!showArrows || e.pointerType !== "mouse" || e.button !== 0) return;
    const el = trackRef.current;
    if (!el) return;
    dragStateRef.current = {
      active: true,
      startX: e.clientX,
      startScrollLeft: el.scrollLeft,
      moved: false,
    };
  };

  const handleClickCapture = (e: ReactMouseEvent<HTMLDivElement>) => {
    if (suppressClickRef.current) {
      e.preventDefault();
      e.stopPropagation();
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">{headerLeft}</div>

        {(showArrows || showHeaderRight) && (
          <div className="flex shrink-0 items-center gap-2">
            {showArrows && (
              <div className="hidden items-center gap-1.5 sm:flex">
                <button
                  type="button"
                  onClick={() => scrollByStep(-1)}
                  disabled={!canPrev}
                  aria-label={`${ariaLabel}: oldingi`}
                  className={`inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border shadow-sm transition-all active:scale-95 disabled:cursor-default disabled:opacity-35 ${btnBase}`}
                >
                  <ChevronLeft className="h-4 w-4" strokeWidth={2} />
                </button>
                <button
                  type="button"
                  onClick={() => scrollByStep(1)}
                  disabled={!canNext}
                  aria-label={`${ariaLabel}: keyingi`}
                  className={`inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border shadow-sm transition-all active:scale-95 disabled:cursor-default disabled:opacity-35 ${btnBase}`}
                >
                  <ChevronRight className="h-4 w-4" strokeWidth={2} />
                </button>
              </div>
            )}
            {showHeaderRight}
          </div>
        )}
      </div>

      <div
        ref={trackRef}
        onScroll={updateScrollState}
        onPointerDown={handlePointerDown}
        onClickCapture={handleClickCapture}
        onDragStart={(e) => {
          if (showArrows) e.preventDefault();
        }}
        role="region"
        aria-label={ariaLabel}
        className={`no-scrollbar -mx-1 flex overflow-x-auto px-1 pb-2 pt-1 touch-pan-x ${
          isDragging
            ? "cursor-grabbing select-none"
            : showArrows
            ? "cursor-grab snap-x snap-mandatory scroll-smooth"
            : "snap-x snap-mandatory scroll-smooth"
        } ${trackClassName}`}
      >
        {children}
      </div>
    </div>
  );
}
