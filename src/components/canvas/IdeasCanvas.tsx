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
  onOpenSubmitModal: () => void;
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
  onOpenSubmitModal,
}: IdeasCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<IdeaPhysicsEngine | null>(null);
  const hasAutoFittedRef = useRef(false);

  const cameraRef = useRef<CameraState>({ x: 0, y: 0, scale: 0.9 });
  const targetCameraRef = useRef<CameraState>({ x: 0, y: 0, scale: 0.9 });
  // Critically-damped spring velocity for silky, interruptible bubble-to-bubble flights
  const cameraVelRef = useRef<CameraState>({ x: 0, y: 0, scale: 0 });

  const hoveredIdRef = useRef<string | null>(null);
  const draggedIdRef = useRef<string | null>(null);
  const isPanningRef = useRef(false);
  const pointerDownPosRef = useRef<{ x: number; y: number } | null>(null);
  const lastPointerPosRef = useRef<{ x: number; y: number } | null>(null);
  const didMoveRef = useRef(false);
  const activeTouchesRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  const lastPinchDistRef = useRef<number | null>(null);

  // Cache connected node set so we don't allocate a new Set on every animation frame
  const cachedFocusIdRef = useRef<string | null>(null);
  const cachedConnectedSetRef = useRef<Set<string> | null>(null);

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

  const prevSelectedIdRef = useRef<string | null>(null);

  const focusOnNode = useCallback((nodeId: string, fromOverview = false) => {
    const engine = engineRef.current;
    const container = containerRef.current;
    if (!engine || !container) return;

    const node = engine.getNodeById(nodeId);
    if (!node) return;

    engine.triggerSelectPulse(nodeId);

    const isDesktop = container.clientWidth >= 1024;
    // Center the focused bubble in the visible area to the left of the 440px overlay drawer
    const drawerOffsetX = isDesktop ? -220 : 0;
    const targetScale = fromOverview
      ? 1.14
      : Math.max(1.08, Math.min(1.22, targetCameraRef.current.scale));

    const nextX = -node.renderX * targetScale + drawerOffsetX;
    const nextY = -node.renderY * targetScale;

    // Gentle zoom-arc breath when flying between distant bubbles (skip on initial overview zoom-in)
    if (!fromOverview) {
      const travelDist = Math.hypot(
        nextX - cameraRef.current.x,
        nextY - cameraRef.current.y
      );
      if (travelDist > 160) {
        cameraVelRef.current.scale -= Math.min(0.6, travelDist * 0.0011);
      }
    }

    targetCameraRef.current = {
      x: nextX,
      y: nextY,
      scale: targetScale,
    };
    setZoomPercent(Math.round(targetScale * 100));
  }, []);

  useEffect(() => {
    const engine = engineRef.current;
    if (!engine) return;
    const wasInitial = engine.syncIdeas(ideas, spawnIdeaId);
    // Invalidate focus cache when graph topology changes
    cachedFocusIdRef.current = null;
    cachedConnectedSetRef.current = null;

    if (wasInitial || !hasAutoFittedRef.current) {
      hasAutoFittedRef.current = true;
      requestAnimationFrame(() => fitToView(true));
    } else if (spawnIdeaId) {
      focusOnNode(spawnIdeaId);
    }
  }, [ideas, spawnIdeaId, fitToView, focusOnNode]);

  useEffect(() => {
    const prevSelected = prevSelectedIdRef.current;
    prevSelectedIdRef.current = selectedIdeaId;

    if (selectedIdeaId) {
      const fromOverview = prevSelected === null;
      focusOnNode(selectedIdeaId, fromOverview);
    } else if (prevSelected !== null) {
      // Smoothly glide back to overview fit when drawer is closed
      fitToView(false);
    }
  }, [selectedIdeaId, focusOnNode, fitToView]);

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

  // Native non-passive wheel listener for silky-smooth, zero-jitter trackpad & mouse zoom
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const handleNativeWheel = (e: WheelEvent) => {
      e.preventDefault();
      const rect = canvas.getBoundingClientRect();
      const pointerX = e.clientX - rect.left - rect.width / 2;
      const pointerY = e.clientY - rect.top - rect.height / 2;

      const prevScale = targetCameraRef.current.scale;
      // Smooth continuous zoom factor scaled gently by deltaY
      const clampedDelta = Math.max(-120, Math.min(120, e.deltaY));
      const zoomFactor = Math.exp(-clampedDelta * 0.0014);
      const nextScale = Math.min(
        MAX_SCALE,
        Math.max(MIN_SCALE, prevScale * zoomFactor)
      );
      const ratio = nextScale / prevScale;

      targetCameraRef.current = {
        x: pointerX - (pointerX - targetCameraRef.current.x) * ratio,
        y: pointerY - (pointerY - targetCameraRef.current.y) * ratio,
        scale: nextScale,
      };
      setZoomPercent(Math.round(nextScale * 100));
    };

    canvas.addEventListener("wheel", handleNativeWheel, { passive: false });
    return () => canvas.removeEventListener("wheel", handleNativeWheel);
  }, []);

  // Visibility-aware 60 FPS RAF loop
  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    const engine = engineRef.current;
    if (!canvas || !container || !engine) return;

    const ctx = canvas.getContext("2d", { alpha: true });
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
    let isHidden = document.hidden;
    let lastTime = performance.now();
    const startTime = lastTime;

    const frame = (now: number) => {
      if (isHidden) {
        rafId = 0;
        return;
      }

      const dtSec = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      const elapsedSec = (now - startTime) / 1000;
      lastTime = now;

      // Critically-damped spring camera physics (stiffness 120, damping 22)
      const cam = cameraRef.current;
      const target = targetCameraRef.current;
      const vel = cameraVelRef.current;
      if (reducedMotion) {
        cam.x = target.x;
        cam.y = target.y;
        cam.scale = target.scale;
        vel.x = 0;
        vel.y = 0;
        vel.scale = 0;
      } else {
        const stiffness = 120;
        const damping = 22;
        const ax = (target.x - cam.x) * stiffness - vel.x * damping;
        const ay = (target.y - cam.y) * stiffness - vel.y * damping;
        const as = (target.scale - cam.scale) * stiffness - vel.scale * damping;

        vel.x += ax * dtSec;
        vel.y += ay * dtSec;
        vel.scale += as * dtSec;

        cam.x += vel.x * dtSec;
        cam.y += vel.y * dtSec;
        cam.scale = Math.max(
          MIN_SCALE * 0.85,
          Math.min(MAX_SCALE * 1.05, cam.scale + vel.scale * dtSec)
        );
      }

      const {
        matchedIds: currentMatched,
        hasActiveFilter: filterActive,
        selectedIdeaId: currentSelected,
        showClusterLabels: labelsEnabled,
      } = propsRef.current;

      const activeFocusId = hoveredIdRef.current ?? currentSelected;
      if (activeFocusId !== cachedFocusIdRef.current) {
        cachedFocusIdRef.current = activeFocusId;
        cachedConnectedSetRef.current = activeFocusId
          ? engine.getConnectedNodeIds(activeFocusId)
          : null;
      }

      engine.step(
        dtSec,
        elapsedSec,
        hoveredIdRef.current,
        currentSelected,
        draggedIdRef.current,
        currentMatched,
        filterActive,
        cachedConnectedSetRef.current,
        reducedMotion
      );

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
      });

      rafId = window.requestAnimationFrame(frame);
    };

    const handleVisibility = () => {
      isHidden = document.hidden;
      if (!isHidden && rafId === 0) {
        lastTime = performance.now();
        rafId = window.requestAnimationFrame(frame);
      }
    };
    document.addEventListener("visibilitychange", handleVisibility);

    rafId = window.requestAnimationFrame(frame);

    return () => {
      window.cancelAnimationFrame(rafId);
      observer.disconnect();
      document.removeEventListener("visibilitychange", handleVisibility);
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
      cameraVelRef.current.x = 0;
      cameraVelRef.current.y = 0;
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
    <div
      ref={containerRef}
      className="relative h-full w-full overflow-hidden contain-strict"
    >
      <canvas
        ref={canvasRef}
        aria-label="Kanvas interaktif BDCA Ideas Hub"
        role="img"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onPointerLeave={handlePointerLeave}
        className="block h-full w-full touch-none select-none"
        style={{ cursor: cursorStyle }}
      />

      {/* Clean empty state when no ideas exist yet */}
      {ideas.length === 0 && (
        <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center p-6">
          <div className="surface-card pointer-events-auto w-full max-w-sm rounded-2xl p-6 text-center">
            <h2 className="font-display text-lg font-semibold text-[#0E2957]">
              Kanvas Ide Masih Kosong
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed text-[#4B6487]">
              Jadilah anggota BDCA pertama yang membagikan ide program kerja,
              riset, atau inovasi internal di sini.
            </p>
            <button
              type="button"
              onClick={onOpenSubmitModal}
              className="bdca-primary-btn mt-5 inline-flex h-10 items-center gap-2 rounded-xl px-5 text-sm font-semibold"
            >
              <Plus className="h-4 w-4" strokeWidth={2.4} />
              Kirim Ide Pertama
            </button>
          </div>
        </div>
      )}

      {/* Compact hover preview tooltip */}
      {hoveredIdeaPreview && hoveredIdeaPreview.id !== selectedIdeaId && (
        <div className="surface-dock pointer-events-none absolute bottom-18 left-5 z-20 hidden w-[300px] rounded-2xl p-4 backdrop-blur-md md:block">
          <div className="flex items-center justify-between gap-2">
            <CategoryBadge category={hoveredIdeaPreview.category} compact />
            <span className="text-xs font-medium text-[#2F5588]">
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

      {/* Minimal bottom-left zoom dock */}
      <div className="surface-dock pointer-events-auto absolute bottom-5 left-5 z-20 flex items-center gap-1 rounded-xl p-1.5 backdrop-blur-md">
        <button
          type="button"
          onClick={() => adjustZoom(0.84)}
          title="Perkecil"
          aria-label="Perkecil"
          className="flex h-8 w-8 items-center justify-center rounded-lg text-[#2F5588] transition-colors hover:bg-[#EAF3FD] hover:text-[#0E2957]"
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
          className="flex h-8 w-8 items-center justify-center rounded-lg text-[#2F5588] transition-colors hover:bg-[#EAF3FD] hover:text-[#0E2957]"
        >
          <Plus className="h-4 w-4" strokeWidth={2} />
        </button>
        <div className="mx-1 h-4 w-px bg-[#8DB3E3]/40" />
        <button
          type="button"
          onClick={() => fitToView(false)}
          title="Tengahkan semua ide"
          aria-label="Tengahkan semua ide"
          className="flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium text-[#2F5588] transition-colors hover:bg-[#EAF3FD] hover:text-[#0E2957]"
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
              : "text-[#4B6487] hover:bg-[#F2F6FD] hover:text-[#0E2957]"
          }`}
        >
          <Tags className="h-3.5 w-3.5" strokeWidth={2} />
          <span className="hidden sm:inline">Label</span>
        </button>
      </div>
    </div>
  );
}
