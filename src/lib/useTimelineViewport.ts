import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
  type RefObject,
} from 'react';

const MIN_ZOOM = 1;
const MAX_ZOOM = 16;
const LABELS_COLLAPSED_KEY = 'kochcraft.timeline.labelsCollapsed';

interface PointerPosition {
  x: number;
  y: number;
}

interface PanState {
  pointerId: number;
  startX: number;
  startY: number;
  scrollLeft: number;
  moved: boolean;
}

interface PinchState {
  startDistance: number;
  startZoom: number;
}

interface ZoomAnchor {
  fraction: number;
  anchorX: number;
}

export interface TimelineViewport {
  zoom: number;
  viewportRef: RefObject<HTMLDivElement | null>;
  scrollRef: RefObject<HTMLDivElement | null>;
  viewportWidth: number;
  isPanning: boolean;
  labelsCollapsed: boolean;
  toggleLabels: () => void;
  changeZoom: (delta: number) => void;
  scrollHandlers: {
    onPointerDown: (event: ReactPointerEvent<HTMLDivElement>) => void;
    onPointerMove: (event: ReactPointerEvent<HTMLDivElement>) => void;
    onPointerUp: (event: ReactPointerEvent<HTMLDivElement>) => void;
    onPointerCancel: (event: ReactPointerEvent<HTMLDivElement>) => void;
  };
}

const clampZoom = (value: number) =>
  Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, Math.round(value * 10) / 10));

const INTERACTIVE_SELECTOR = '[draggable="true"], button, a, input, select, textarea, summary, [role="button"]';

export function useTimelineViewport(): TimelineViewport {
  const [zoom, setZoom] = useState(MIN_ZOOM);
  const [viewportWidth, setViewportWidth] = useState(0);
  const [isPanning, setIsPanning] = useState(false);
  const [labelsCollapsed, setLabelsCollapsed] = useState(() => {
    if (typeof window === 'undefined') return false;
    try {
      const stored = window.localStorage.getItem(LABELS_COLLAPSED_KEY);
      if (stored === '1') return true;
      if (stored === '0') return false;
    } catch {
      // Storage can be unavailable in private modes.
    }
    return window.matchMedia?.('(max-width: 640px)').matches ?? false;
  });
  const zoomRef = useRef(MIN_ZOOM);
  const viewportRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const pendingAnchorRef = useRef<ZoomAnchor | null>(null);
  const pointersRef = useRef(new Map<number, PointerPosition>());
  const panRef = useRef<PanState | null>(null);
  const pinchRef = useRef<PinchState | null>(null);

  const applyZoom = useCallback((targetZoom: number, anchorX: number) => {
    const nextZoom = clampZoom(targetZoom);
    const currentZoom = zoomRef.current;
    if (Math.abs(nextZoom - currentZoom) < 0.0001) return;
    const scroll = scrollRef.current;
    if (scroll) {
      const width = scroll.scrollWidth;
      if (width > 0) {
        pendingAnchorRef.current = {
          fraction: (scroll.scrollLeft + anchorX) / width,
          anchorX,
        };
      }
    }
    zoomRef.current = nextZoom;
    setZoom(nextZoom);
  }, []);

  useLayoutEffect(() => {
    const scroll = scrollRef.current;
    const pending = pendingAnchorRef.current;
    if (!scroll || !pending) return;
    pendingAnchorRef.current = null;
    const width = scroll.scrollWidth;
    if (width <= 0) return;
    const maxLeft = Math.max(0, scroll.scrollWidth - scroll.clientWidth);
    scroll.scrollLeft = Math.max(0, Math.min(maxLeft, pending.fraction * width - pending.anchorX));
  }, [zoom]);

  const changeZoom = useCallback(
    (delta: number) => {
      const scroll = scrollRef.current;
      const anchorX = scroll ? scroll.clientWidth / 2 : 0;
      applyZoom(zoomRef.current + delta, anchorX);
    },
    [applyZoom],
  );

  const toggleLabels = useCallback(() => {
    setLabelsCollapsed((current) => {
      const next = !current;
      try {
        window.localStorage.setItem(LABELS_COLLAPSED_KEY, next ? '1' : '0');
      } catch {
        // Storage can be unavailable in private modes.
      }
      return next;
    });
  }, []);

  useEffect(() => {
    const scroll = scrollRef.current;
    if (!scroll) return;
    const update = () => setViewportWidth(scroll.clientWidth);
    update();
    if (typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', update);
      return () => window.removeEventListener('resize', update);
    }
    const observer = new ResizeObserver(update);
    observer.observe(scroll);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const viewport = viewportRef.current;
    if (!viewport) return;
    const handleWheel = (event: WheelEvent) => {
      const scroll = scrollRef.current;
      if (!scroll) return;
      event.preventDefault();
      const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? scroll.clientWidth : 1;
      const deltaX = event.deltaX * unit;
      const deltaY = event.deltaY * unit;
      if (Math.abs(deltaX) > Math.abs(deltaY) && !event.ctrlKey) {
        scroll.scrollLeft += deltaX;
        return;
      }
      const rect = scroll.getBoundingClientRect();
      const anchorX = Math.max(0, Math.min(rect.width, event.clientX - rect.left));
      const sensitivity = event.ctrlKey ? 0.01 : 0.0025;
      const factor = Math.exp(-deltaY * sensitivity);
      applyZoom(zoomRef.current * factor, anchorX);
    };
    viewport.addEventListener('wheel', handleWheel, { passive: false });
    return () => viewport.removeEventListener('wheel', handleWheel);
  }, [applyZoom]);

  const capturePointers = (scroll: HTMLDivElement) => {
    for (const pointerId of pointersRef.current.keys()) {
      try {
        scroll.setPointerCapture(pointerId);
      } catch {
        // Pointer capture can fail when the pointer already ended.
      }
    }
  };

  const onPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    const scroll = scrollRef.current;
    if (!scroll) return;
    if (event.pointerType !== 'touch' && event.button !== 0) return;
    const target = event.target instanceof Element ? event.target : null;
    const interactive = Boolean(target?.closest(INTERACTIVE_SELECTOR));
    pointersRef.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (pointersRef.current.size === 2) {
      panRef.current = null;
      setIsPanning(false);
      const [first, second] = [...pointersRef.current.values()];
      const distance = Math.hypot(first.x - second.x, first.y - second.y) || 1;
      pinchRef.current = { startDistance: distance, startZoom: zoomRef.current };
      capturePointers(scroll);
      return;
    }
    if (interactive || pointersRef.current.size !== 1) return;
    panRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      scrollLeft: scroll.scrollLeft,
      moved: false,
    };
    try {
      scroll.setPointerCapture(event.pointerId);
    } catch {
      // Pointer capture can fail when the pointer already ended.
    }
  };

  const onPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const scroll = scrollRef.current;
    if (!scroll) return;
    const pointer = pointersRef.current.get(event.pointerId);
    if (pointer) {
      pointer.x = event.clientX;
      pointer.y = event.clientY;
    }
    const pinch = pinchRef.current;
    if (pinch && pointersRef.current.size >= 2) {
      const [first, second] = [...pointersRef.current.values()];
      const distance = Math.hypot(first.x - second.x, first.y - second.y) || 1;
      const rect = scroll.getBoundingClientRect();
      const anchorX = Math.max(0, Math.min(rect.width, (first.x + second.x) / 2 - rect.left));
      applyZoom(pinch.startZoom * (distance / pinch.startDistance), anchorX);
      return;
    }
    const pan = panRef.current;
    if (!pan || pan.pointerId !== event.pointerId) return;
    const deltaX = event.clientX - pan.startX;
    const deltaY = event.clientY - pan.startY;
    if (!pan.moved && Math.hypot(deltaX, deltaY) < 4) return;
    if (!pan.moved) {
      pan.moved = true;
      setIsPanning(true);
    }
    scroll.scrollLeft = pan.scrollLeft - deltaX;
  };

  const endPointer = (event: ReactPointerEvent<HTMLDivElement>) => {
    const scroll = scrollRef.current;
    pointersRef.current.delete(event.pointerId);
    if (pinchRef.current && pointersRef.current.size < 2) {
      pinchRef.current = null;
    }
    if (panRef.current?.pointerId === event.pointerId) {
      panRef.current = null;
      setIsPanning(false);
    }
    if (scroll?.hasPointerCapture(event.pointerId)) {
      try {
        scroll.releasePointerCapture(event.pointerId);
      } catch {
        // Pointer capture can already be released.
      }
    }
  };

  return {
    zoom,
    viewportRef,
    scrollRef,
    viewportWidth,
    isPanning,
    labelsCollapsed,
    toggleLabels,
    changeZoom,
    scrollHandlers: {
      onPointerDown,
      onPointerMove,
      onPointerUp: endPointer,
      onPointerCancel: endPointer,
    },
  };
}
