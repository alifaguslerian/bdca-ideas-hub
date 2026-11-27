import { IDEA_CATEGORIES } from "@/lib/constants";
import type { ClusterZone, SimLink, SimNode } from "./physics";

export interface CameraState {
  x: number;
  y: number;
  scale: number;
}

export interface RenderOptions {
  width: number;
  height: number;
  camera: CameraState;
  nodes: SimNode[];
  links: SimLink[];
  clusters: ClusterZone[];
  showClusterLabels: boolean;
  hoveredId: string | null;
  selectedId: string | null;
  matchedIds: Set<string>;
  hasActiveFilter: boolean;
  connectedToActive: Set<string> | null;
}

interface TextCacheEntry {
  key: string;
  lines: string[];
}

const textLayoutCache = new WeakMap<SimNode, TextCacheEntry>();

function easeOutBack(t: number): number {
  const c1 = 1.45;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
}

function getCachedWrappedLines(
  ctx: CanvasRenderingContext2D,
  node: SimNode,
  fontSize: number,
  maxWidth: number
): string[] {
  const bucketWidth = Math.round(maxWidth / 4) * 4;
  const cacheKey = `${node.idea.title}|${fontSize}|${bucketWidth}`;
  const cached = textLayoutCache.get(node);
  if (cached && cached.key === cacheKey) {
    return cached.lines;
  }

  const words = node.idea.title.split(/\s+/);
  const lines: string[] = [];
  let current = "";
  const maxLines = 3;

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      if (current) {
        lines.push(current);
        current = word;
      } else {
        let clipped = word;
        while (clipped.length > 3 && ctx.measureText(`${clipped}…`).width > maxWidth) {
          clipped = clipped.slice(0, -1);
        }
        lines.push(`${clipped}…`);
        current = "";
      }

      if (lines.length === maxLines) {
        const lastIdx = maxLines - 1;
        let last = lines[lastIdx];
        while (last.length > 3 && ctx.measureText(`${last}…`).width > maxWidth) {
          last = last.slice(0, -1);
        }
        lines[lastIdx] = last.endsWith("…") ? last : `${last}…`;
        textLayoutCache.set(node, { key: cacheKey, lines });
        return lines;
      }
    }
  }

  if (current && lines.length < maxLines) {
    lines.push(current);
  } else if (current && lines.length === maxLines) {
    const lastIdx = maxLines - 1;
    let last = lines[lastIdx];
    while (last.length > 3 && ctx.measureText(`${last}…`).width > maxWidth) {
      last = last.slice(0, -1);
    }
    lines[lastIdx] = last.endsWith("…") ? last : `${last}…`;
  }

  textLayoutCache.set(node, { key: cacheKey, lines });
  return lines;
}

function drawBubbleNode(
  ctx: CanvasRenderingContext2D,
  node: SimNode,
  cameraScale: number,
  isHovered: boolean,
  isSelected: boolean,
  isMatched: boolean,
  isConnected: boolean,
  hasActiveFocus: boolean
): void {
  const palette = IDEA_CATEGORIES[node.idea.category];
  const spawnScale = node.spawnProgress < 1 ? easeOutBack(node.spawnProgress) : 1;
  const hoverScale = isHovered ? 1.05 : isSelected ? 1.035 : 1;
  const drawRadius = Math.max(8, node.radius * spawnScale * hoverScale);

  let nodeOpacity = 1;
  if (!isMatched) {
    nodeOpacity = 0.18;
  } else if (hasActiveFocus && !isConnected) {
    nodeOpacity = 0.34;
  }

  ctx.save();
  ctx.globalAlpha = nodeOpacity;

  // Fast shadow approximation without expensive ctx.shadowBlur
  ctx.beginPath();
  ctx.arc(
    node.renderX,
    node.renderY + (isHovered || isSelected ? 6 : 3.5),
    drawRadius + (isHovered || isSelected ? 5 : 2.5),
    0,
    Math.PI * 2
  );
  ctx.fillStyle =
    isHovered || isSelected
      ? "rgba(17, 81, 216, 0.08)"
      : "rgba(14, 41, 87, 0.05)";
  ctx.fill();

  // Subtle focus halo on hover/selected
  if ((isHovered || isSelected) && isMatched) {
    ctx.beginPath();
    ctx.arc(node.renderX, node.renderY, drawRadius + 6, 0, Math.PI * 2);
    ctx.fillStyle = palette.fill;
    ctx.fill();
  }

  // Crisp luminous bubble body
  const bodyGrad = ctx.createLinearGradient(
    node.renderX,
    node.renderY - drawRadius,
    node.renderX,
    node.renderY + drawRadius
  );
  bodyGrad.addColorStop(0, palette.bubbleTop);
  bodyGrad.addColorStop(1, palette.bubbleBottom);

  ctx.beginPath();
  ctx.arc(node.renderX, node.renderY, drawRadius, 0, Math.PI * 2);
  ctx.fillStyle = bodyGrad;
  ctx.fill();

  // Outer rim stroke
  ctx.strokeStyle =
    isHovered || isSelected ? palette.strokeActive : palette.stroke;
  ctx.lineWidth = isSelected ? 2.2 : isHovered ? 1.75 : 1.2;
  ctx.stroke();

  // Top category accent dot
  if (drawRadius >= 42) {
    ctx.beginPath();
    ctx.arc(node.renderX, node.renderY - drawRadius + 11, 2.8, 0, Math.PI * 2);
    ctx.fillStyle = palette.accent;
    ctx.fill();
  }

  // Cached wrapped title & upvote count
  if (drawRadius * cameraScale >= 22) {
    const fontSize = drawRadius >= 58 ? 13 : drawRadius >= 46 ? 12 : 11;
    ctx.font = `600 ${fontSize}px "DM Sans", system-ui, sans-serif`;
    ctx.fillStyle = "#0E2957";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    const lines = getCachedWrappedLines(ctx, node, fontSize, drawRadius * 1.52);
    const lineHeight = fontSize * 1.28;
    const totalTextHeight = lines.length * lineHeight;
    const startY = node.renderY - totalTextHeight / 2 + lineHeight / 2 - 6;

    for (let i = 0; i < lines.length; i += 1) {
      ctx.fillText(lines[i], node.renderX, startY + i * lineHeight);
    }

    ctx.font = '600 10.5px "DM Sans", system-ui, sans-serif';
    ctx.fillStyle = node.idea.hasVoted ? palette.accent : "#2F5588";
    ctx.fillText(
      `▲ ${node.idea.upvotesCount}`,
      node.renderX,
      node.renderY + drawRadius * 0.57
    );
  }

  ctx.restore();
}

export function renderIdeasGraph(
  ctx: CanvasRenderingContext2D,
  opts: RenderOptions
): void {
  const {
    width,
    height,
    camera,
    nodes,
    links,
    clusters,
    showClusterLabels,
    hoveredId,
    selectedId,
    matchedIds,
    hasActiveFilter,
    connectedToActive,
  } = opts;

  ctx.save();
  // Transparent canvas: static sky backdrop is GPU-composited once via CSS
  ctx.clearRect(0, 0, width, height);

  ctx.translate(width / 2 + camera.x, height / 2 + camera.y);
  ctx.scale(camera.scale, camera.scale);

  const activeFocusId = hoveredId ?? selectedId;
  const invScaleSqrt = 1 / Math.max(0.65, Math.sqrt(camera.scale));

  // 1. Curved edges
  for (let i = 0; i < links.length; i += 1) {
    const link = links[i];
    const source = link.source as SimNode;
    const target = link.target as SimNode;
    if (
      typeof source === "string" ||
      typeof target === "string" ||
      !Number.isFinite(source.renderX) ||
      !Number.isFinite(target.renderX)
    ) {
      continue;
    }

    const bothMatched =
      !hasActiveFilter || (matchedIds.has(source.id) && matchedIds.has(target.id));
    const isConnectedToFocus =
      activeFocusId !== null &&
      (source.id === activeFocusId || target.id === activeFocusId);

    const baseAlpha = link.sharedTags.length > 0 ? 0.28 : 0.13;
    let lineWidth = link.sharedTags.length > 0 ? 1.2 : 0.85;
    let strokeStyle = `rgba(86, 144, 212, ${baseAlpha})`;

    if (!bothMatched) {
      strokeStyle = "rgba(141, 179, 227, 0.06)";
    } else if (isConnectedToFocus) {
      const focusNode = source.id === activeFocusId ? source : target;
      strokeStyle = IDEA_CATEGORIES[focusNode.idea.category].strokeActive;
      lineWidth = link.sharedTags.length > 0 ? 1.9 : 1.3;
    } else if (activeFocusId !== null) {
      strokeStyle = "rgba(141, 179, 227, 0.09)";
    }

    const dx = target.renderX - source.renderX;
    const dy = target.renderY - source.renderY;
    const dist = Math.hypot(dx, dy) || 1;
    const midX = (source.renderX + target.renderX) * 0.5;
    const midY = (source.renderY + target.renderY) * 0.5;
    const ctrlX = midX + (-dy / dist) * link.curveOffset;
    const ctrlY = midY + (dx / dist) * link.curveOffset;

    ctx.beginPath();
    ctx.moveTo(source.renderX, source.renderY);
    ctx.quadraticCurveTo(ctrlX, ctrlY, target.renderX, target.renderY);
    ctx.strokeStyle = strokeStyle;
    ctx.lineWidth = lineWidth * invScaleSqrt;
    ctx.stroke();

    if (
      isConnectedToFocus &&
      link.sharedTags.length > 0 &&
      camera.scale >= 0.72 &&
      bothMatched
    ) {
      const curveMidX = 0.25 * source.renderX + 0.5 * ctrlX + 0.25 * target.renderX;
      const curveMidY = 0.25 * source.renderY + 0.5 * ctrlY + 0.25 * target.renderY;
      const tagLabel = `#${link.sharedTags[0]}`;

      ctx.save();
      ctx.font = '600 10.5px "DM Sans", system-ui, sans-serif';
      const boxW = ctx.measureText(tagLabel).width + 14;
      const boxH = 20;

      ctx.fillStyle = "#FFFFFF";
      ctx.strokeStyle = "rgba(24, 137, 244, 0.38)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(curveMidX - boxW * 0.5, curveMidY - boxH * 0.5, boxW, boxH, 10);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#104CB5";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(tagLabel, curveMidX, curveMidY + 0.5);
      ctx.restore();
    }
  }

  // 2. Two-pass zero-allocation node rendering (regular first, focused on top)
  let selectedNode: SimNode | null = null;
  let hoveredNode: SimNode | null = null;
  const hasActiveFocus = activeFocusId !== null;

  for (let i = 0; i < nodes.length; i += 1) {
    const node = nodes[i];
    if (node.id === hoveredId) {
      hoveredNode = node;
      continue;
    }
    if (node.id === selectedId) {
      selectedNode = node;
      continue;
    }
    const isMatched = !hasActiveFilter || matchedIds.has(node.id);
    const isConnected = connectedToActive ? connectedToActive.has(node.id) : true;
    drawBubbleNode(
      ctx,
      node,
      camera.scale,
      false,
      false,
      isMatched,
      isConnected,
      hasActiveFocus
    );
  }

  if (selectedNode) {
    drawBubbleNode(
      ctx,
      selectedNode,
      camera.scale,
      false,
      true,
      !hasActiveFilter || matchedIds.has(selectedNode.id),
      true,
      hasActiveFocus
    );
  }

  if (hoveredNode) {
    drawBubbleNode(
      ctx,
      hoveredNode,
      camera.scale,
      true,
      hoveredNode.id === selectedId,
      !hasActiveFilter || matchedIds.has(hoveredNode.id),
      true,
      hasActiveFocus
    );
  }

  // 3. Clean floating cluster pills
  if (showClusterLabels && camera.scale >= 0.45) {
    ctx.font = '600 11px "Outfit", "DM Sans", system-ui, sans-serif';
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";

    for (let i = 0; i < clusters.length; i += 1) {
      const cluster = clusters[i];
      ctx.save();
      ctx.globalAlpha = hasActiveFocus ? 0.3 : 0.92;
      const textW = ctx.measureText(cluster.label).width;
      const boxW = textW + 24;
      const boxH = 24;

      ctx.fillStyle = "rgba(255, 255, 255, 0.94)";
      ctx.strokeStyle = "rgba(141, 179, 227, 0.42)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(cluster.x - boxW * 0.5, cluster.topY - boxH * 0.5, boxW, boxH, 12);
      ctx.fill();
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(cluster.x - boxW * 0.5 + 10, cluster.topY, 3, 0, Math.PI * 2);
      ctx.fillStyle = cluster.accent;
      ctx.fill();

      ctx.fillStyle = "#1B3661";
      ctx.fillText(cluster.label, cluster.x - boxW * 0.5 + 17, cluster.topY + 0.5);
      ctx.restore();
    }
  }

  ctx.restore();
}
