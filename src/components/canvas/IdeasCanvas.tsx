"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { LocateFixed, Minus, Plus, Tags } from "lucide-react";
import { CategoryBadge } from "@/components/ui/Badges";
import type { IdeaItem } from "@/lib/types";
import { IdeaPhysicsEngine } from "./physics";
import { renderIdeasGraph, type CameraState } from "./renderer";

interface IdeasCanvasProps {
  ideas: IdeaItem[];
  matchedIds: Set<string>;
  hasActiveFilter: boolean;
  selectedIdeaId: string | null;
  spawnIdeaId: string | null;
  onSelectIdea: (idea: IdeaItem) => void;
  onClearSelection: () => void;
}

const MIN_SCALE = 0.42;
const MAX_SCALE = 2.3;

export function IdeasCanvas({
  ideas,
  matchedIds,
  hasActiveFilter,
  selectedIdeaId,
  spawnIdeaId,
  onSelectIdea,
  onClearSelection,
}: IdeasCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<IdeaPhysicsEngine | null>(null);
  const hasAutoFittedRef = useRef(false);

  const cameraRef = useRef<CameraState>({ x: 0, y: 0, scale: 0.9 });
  const targetCameraRef = useRef<CameraState>({ x: 0, y: 0, scale: 0.9 });

  const hoveredIdRef = useRef<string | null>(null);
  const draggedIdRef = useRef<string | null>(null);
  const isPanningRef = useRef(false);
  const pointerDownPosRef = useRef<{ x: number; y: number } | null>(null);
  const lastPointerPosRef = useRef<{ x: number; y: number } | null>(null);
  const didMoveRef = useRef(false);
  const activeTouchesRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  const lastPinchDistRef = useRef<number | null>(null);

  const [cursorStyle, setCursorStyle] = useState<"grab" | "grabbing" | "pointer">("grab");
  const [zoomPercent, setZoomPercent] = useState(90);
  const [showClusterLabels, setShowClusterLabels] = useState(true);
  const [hoveredIdeaPreview, setHoveredIdeaPreview] = useState<IdeaItem | null>(
    null
  );

  const propsRef = useRef({
    matchedIds,
    hasActiveFilter,
    selectedIdeaId,
    showClusterLabels,
    onSelectIdea,
    onClearSelection,
  });
  propsRef.current = {
    matchedIds,
    hasActiveFilter,
    selectedIdeaId,
    showClusterLabels,
    onSelectIdea,
    onClearSelection,
  };

  if (!engineRef.current) {
    engineRef.current = new IdeaPhysicsEngine();
  }

  const fitToView = useCallback((instant = false) => {
    const engine = engineRef.current;
    const container = containerRef.current;
    if (!engine || !container) return;

    const box = engine.getBoundingBox();
    if (!box) {
      targetCameraRef.current = { x: 0, y: 0, scale: 1 };
      if (instant) cameraRef.current = { x: 0, y: 0, scale: 1 };
      setZoomPercent(100);
      return;
    }

    const graphW = Math.max(260, box.maxX - box.minX + 120);
    const graphH = Math.max(260, box.maxY - box.minY + 130);
    const availW = Math.max(300, container.clientWidth);
    const availH = Math.max(300, container.clientHeight);

    const fitScale = Math.min(
      1.05,
      Math.max(MIN_SCALE, Math.min(availW / graphW, availH / graphH))
    );
    const centerX = (box.minX + box.maxX) / 2;
    const centerY = (box.minY + box.maxY) / 2;

    const nextCam = {
      x: -centerX * fitScale,
      y: -centerY * fitScale,
      scale: fitScale,
    };

    targetCameraRef.current = nextCam;
    if (instant) {
      cameraRef.current = { ...nextCam };
    }
    setZoomPercent(Math.round(fitScale * 100));
  }, []);

  const focusOnNode = useCallback((nodeId: string) => {
    const engine = engineRef.current;
    const container = containerRef.current;
    if (!engine || !container) return;

    const node = engine.getNodeById(nodeId);
    if (!node) return;

    const targetScale = Math.max(1.05, Math.min(1.24, targetCameraRef.current.scale));
    targetCameraRef.current = {
      x: -node.renderX * targetScale,
      y: -node.renderY * targetScale,
      scale: targetScale,
    };
    setZoomPercent(Math.round(targetScale * 100));
  }, []);

  useEffect(() => {
    const engine = engineRef.current;
    if (!engine) return;
    const wasInitial = engine.syncIdeas(ideas, spawnIdeaId);

    if (wasInitial || !hasAutoFittedRef.current) {
      hasAutoFittedRef.current = true;
      requestAnimationFrame(() => fitToView(true));
    } else if (spawnIdeaId) {
      focusOnNode(spawnIdeaId);
    }
  }, [ideas, spawnIdeaId, fitToView, focusOnNode]);

  useEffect(() => {
    if (selectedIdeaId) {
      focusOnNode(selectedIdeaId);
    }
  }, [selectedIdeaId, focusOnNode]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable);
      if (!isTyping && (e.key === "r" || e.key === "R") && !e.metaKey && !e.ctrlKey) {
        fitToView(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [fitToView]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    const engine = engineRef.current;
    if (!canvas || !container || !engine) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let width = container.clientWidth;
    let height = container.clientHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      width = container.clientWidth;
      height = container.clientHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(container);

    const reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    let reducedMotion = reducedMotionQuery.matches;
    const handleMotionPref = (e: MediaQueryListEvent) => {
      reducedMotion = e.matches;
    };
    reducedMotionQuery.addEventListener("change", handleMotionPref);

    let rafId = 0;
    let lastTime = performance.now();
    const startTime = lastTime;

    const frame = (now: number) => {
      const dtSec = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      const elapsedSec = (now - startTime) / 1000;
      lastTime = now;

      const cam = cameraRef.current;
      const target = targetCameraRef.current;
      const lerpFactor = Math.min(1, dtSec * 8.5);
      cam.x += (target.x - cam.x) * lerpFactor;
      cam.y += (target.y - cam.y) * lerpFactor;
      cam.scale += (target.scale - cam.scale) * lerpFactor;

      engine.step(
        dtSec,
        elapsedSec,
        hoveredIdRef.current,
        draggedIdRef.current,
        reducedMotion
      );

      const {
        matchedIds: currentMatched,
        hasActiveFilter: filterActive,
        selectedIdeaId: currentSelected,
        showClusterLabels: labelsEnabled,
      } = propsRef.current;

      const activeFocusId = hoveredIdRef.current ?? currentSelected;
      const connectedToActive = activeFocusId
        ? engine.getConnectedNodeIds(activeFocusId)
        : null;

      const clusters = labelsEnabled
        ? engine.getClusterZones(currentMatched, filterActive)
        : [];

      renderIdeasGraph(ctx, {
        width,
        height,
        camera: cam,
        nodes: engine.nodes,
        links: engine.links,
        clusters,
        showClusterLabels: labelsEnabled,
        hoveredId: hoveredIdRef.current,
        selectedId: currentSelected,
        matchedIds: currentMatched,
        hasActiveFilter: filterActive,
        connectedToActive,
      });

      rafId = window.requestAnimationFrame(frame);
    };

    rafId = window.requestAnimationFrame(frame);

    return () => {
      window.cancelAnimationFrame(rafId);
      observer.disconnect();
      reducedMotionQuery.removeEventListener("change", handleMotionPref);
    };
  }, []);

  const screenToWorld = useCallback((clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    const sx = clientX - rect.left;
    const sy = clientY - rect.top;
    const cam = cameraRef.current;
    return {
      x: (sx - rect.width / 2 - cam.x) / cam.scale,
      y: (sy - rect.height / 2 - cam.y) / cam.scale,
    };
  }, []);

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    activeTouchesRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (activeTouchesRef.current.size === 2) {
      draggedIdRef.current = null;
      isPanningRef.current = false;
      const pts = Array.from(activeTouchesRef.current.values());
      lastPinchDistRef.current = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      return;
    }

    pointerDownPosRef.current = { x: e.clientX, y: e.clientY };
    lastPointerPosRef.current = { x: e.clientX, y: e.clientY };
    didMoveRef.current = false;

    const world = screenToWorld(e.clientX, e.clientY);
    const hit = engineRef.current?.hitTest(world.x, world.y) ?? null;

    if (hit) {
      draggedIdRef.current = hit.id;
      engineRef.current?.pinNode(hit.id, world.x, world.y);
      setCursorStyle("grabbing");
    } else {
      isPanningRef.current = true;
      setCursorStyle("grabbing");
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (activeTouchesRef.current.has(e.pointerId)) {
      activeTouchesRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    }

    if (activeTouchesRef.current.size === 2) {
      const pts = Array.from(activeTouchesRef.current.values());
      const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      if (lastPinchDistRef.current && dist > 0) {
        const factor = dist / lastPinchDistRef.current;
        const nextScale = Math.min(
          MAX_SCALE,
          Math.max(MIN_SCALE, targetCameraRef.current.scale * factor)
        );
        targetCameraRef.current.scale = nextScale;
        setZoomPercent(Math.round(nextScale * 100));
      }
      lastPinchDistRef.current = dist;
      return;
    }

    if (pointerDownPosRef.current) {
      const distMoved = Math.hypot(
        e.clientX - pointerDownPosRef.current.x,
        e.clientY - pointerDownPosRef.current.y
      );
      if (distMoved > 5) {
        didMoveRef.current = true;
      }
    }

    if (draggedIdRef.current) {
      const world = screenToWorld(e.clientX, e.clientY);
      engineRef.current?.pinNode(draggedIdRef.current, world.x, world.y);
      return;
    }

    if (isPanningRef.current && lastPointerPosRef.current) {
      const dx = e.clientX - lastPointerPosRef.current.x;
      const dy = e.clientY - lastPointerPosRef.current.y;
      targetCameraRef.current.x += dx;
      targetCameraRef.current.y += dy;
      cameraRef.current.x += dx;
      cameraRef.current.y += dy;
      lastPointerPosRef.current = { x: e.clientX, y: e.clientY };
      return;
    }

    const world = screenToWorld(e.clientX, e.clientY);
    const hit = engineRef.current?.hitTest(world.x, world.y) ?? null;
    const nextHoverId = hit ? hit.id : null;

    if (hoveredIdRef.current !== nextHoverId) {
      hoveredIdRef.current = nextHoverId;
      setHoveredIdeaPreview(hit ? hit.idea : null);
    }

    setCursorStyle(hit ? "pointer" : "grab");
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    activeTouchesRef.current.delete(e.pointerId);
    if (activeTouchesRef.current.size < 2) {
      lastPinchDistRef.current = null;
    }

    const draggedId = draggedIdRef.current;
    if (draggedId) {
      engineRef.current?.unpinNode(draggedId);
      draggedIdRef.current = null;
    }

    if (!didMoveRef.current) {
      const world = screenToWorld(e.clientX, e.clientY);
      const hit = engineRef.current?.hitTest(world.x, world.y) ?? null;
      if (hit) {
        propsRef.current.onSelectIdea(hit.idea);
      } else if (propsRef.current.selectedIdeaId) {
        propsRef.current.onClearSelection();
      }
    }

    isPanningRef.current = false;
    pointerDownPosRef.current = null;
    lastPointerPosRef.current = null;
    setCursorStyle(hoveredIdRef.current ? "pointer" : "grab");
  };

  const handlePointerLeave = () => {
    if (!draggedIdRef.current && !isPanningRef.current) {
      hoveredIdRef.current = null;
      setHoveredIdeaPreview(null);
      setCursorStyle("grab");
    }
  };

  const handleWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const pointerX = e.clientX - rect.left - rect.width / 2;
    const pointerY = e.clientY - rect.top - rect.height / 2;

    const prevScale = targetCameraRef.current.scale;
    const zoomFactor = e.deltaY < 0 ? 1.12 : 0.89;
    const nextScale = Math.min(MAX_SCALE, Math.max(MIN_SCALE, prevScale * zoomFactor));
    const ratio = nextScale / prevScale;

    targetCameraRef.current = {
      x: pointerX - (pointerX - targetCameraRef.current.x) * ratio,
      y: pointerY - (pointerY - targetCameraRef.current.y) * ratio,
      scale: nextScale,
    };
    setZoomPercent(Math.round(nextScale * 100));
  };

  const adjustZoom = (factor: number) => {
    const nextScale = Math.min(
      MAX_SCALE,
      Math.max(MIN_SCALE, targetCameraRef.current.scale * factor)
    );
    targetCameraRef.current = {
      ...targetCameraRef.current,
      scale: nextScale,
    };
    setZoomPercent(Math.round(nextScale * 100));
  };

  return (
    <div ref={containerRef} className="relative h-full w-full overflow-hidden">
      <canvas
        ref={canvasRef}
        aria-label="Kanvas interaktif BDCA Ideas Hub"
        role="img"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onPointerLeave={handlePointerLeave}
        onWheel={handleWheel}
        className="block h-full w-full touch-none select-none"
        style={{ cursor: cursorStyle }}
      />

      {/* Compact hover preview tooltip */}
      {hoveredIdeaPreview && hoveredIdeaPreview.id !== selectedIdeaId && (
        <div className="surface-dock pointer-events-none absolute bottom-18 left-5 z-20 hidden w-[300px] rounded-2xl p-4 backdrop-blur-md md:block">
          <div className="flex items-center justify-between gap-2">
            <CategoryBadge category={hoveredIdeaPreview.category} compact />
            <span className="text-xs font-medium text-[#4671AA]">
              ▲ {hoveredIdeaPreview.upvotesCount} dukungan
            </span>
          </div>
          <p className="font-display mt-2 text-sm font-semibold text-[#0E2957]">
            {hoveredIdeaPreview.title}
          </p>
          <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-[#385886]">
            {hoveredIdeaPreview.description}
          </p>
        </div>
      )}

      {/* Minimal, spacious bottom-left zoom dock */}
      <div className="surface-dock pointer-events-auto absolute bottom-5 left-5 z-20 flex items-center gap-1 rounded-xl p-1.5 backdrop-blur-md">
        <button
          type="button"
          onClick={() => adjustZoom(0.84)}
          title="Perkecil"
          aria-label="Perkecil"
          className="flex h-8 w-8 items-center justify-center rounded-lg text-[#385886] transition-colors hover:bg-[#EAF3FD] hover:text-[#0E2957]"
        >
          <Minus className="h-4 w-4" strokeWidth={2} />
        </button>
        <span className="min-w-[46px] text-center text-xs font-semibold text-[#214880] tabular-nums">
          {zoomPercent}%
        </span>
        <button
          type="button"
          onClick={() => adjustZoom(1.18)}
          title="Perbesar"
          aria-label="Perbesar"
          className="flex h-8 w-8 items-center justify-center rounded-lg text-[#385886] transition-colors hover:bg-[#EAF3FD] hover:text-[#0E2957]"
        >
          <Plus className="h-4 w-4" strokeWidth={2} />
        </button>
        <div className="mx-1 h-4 w-px bg-[#8DB3E3]/40" />
        <button
          type="button"
          onClick={() => fitToView(false)}
          title="Tengahkan semua ide"
          aria-label="Tengahkan semua ide"
          className="flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium text-[#385886] transition-colors hover:bg-[#EAF3FD] hover:text-[#0E2957]"
        >
          <LocateFixed className="h-3.5 w-3.5" strokeWidth={2} />
          <span className="hidden sm:inline">Fit</span>
        </button>
        <button
          type="button"
          onClick={() => setShowClusterLabels((prev) => !prev)}
          title="Tampilkan/sembunyikan label kategori"
          aria-pressed={showClusterLabels}
          className={`flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium transition-colors ${
            showClusterLabels
              ? "bg-[#E8F3FE] text-[#104CB5]"
              : "text-[#6C83A3] hover:bg-[#F2F6FD] hover:text-[#0E2957]"
          }`}
        >
          <Tags className="h-3.5 w-3.5" strokeWidth={2} />
          <span className="hidden sm:inline">Label</span>
        </button>
      </div>
    </div>
  );
}
