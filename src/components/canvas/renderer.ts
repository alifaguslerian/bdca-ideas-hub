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

function easeOutBack(t: number): number {
  const c1 = 1.45;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
}

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number
): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let current = "";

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

  return lines;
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
  ctx.clearRect(0, 0, width, height);

  // Calm BDCA luminous sky-white canvas
  const bgGrad = ctx.createLinearGradient(0, 0, width * 0.4, height);
  bgGrad.addColorStop(0, "#F8FAFF");
  bgGrad.addColorStop(0.55, "#F3F8FE");
  bgGrad.addColorStop(1, "#ECF4FD");
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, width, height);

  // Soft corner washes matching bidarcyberarmy.org
  const topLeftWash = ctx.createRadialGradient(
    width * 0.08,
    height * 0.06,
    10,
    width * 0.08,
    height * 0.06,
    Math.max(width, height) * 0.42
  );
  topLeftWash.addColorStop(0, "rgba(215, 232, 255, 0.55)");
  topLeftWash.addColorStop(1, "rgba(215, 232, 255, 0)");
  ctx.fillStyle = topLeftWash;
  ctx.fillRect(0, 0, width, height);

  const topRightWash = ctx.createRadialGradient(
    width * 0.92,
    height * 0.14,
    10,
    width * 0.92,
    height * 0.14,
    Math.max(width, height) * 0.4
  );
  topRightWash.addColorStop(0, "rgba(209, 244, 252, 0.52)");
  topRightWash.addColorStop(1, "rgba(209, 244, 252, 0)");
  ctx.fillStyle = topRightWash;
  ctx.fillRect(0, 0, width, height);

  // World-space transform
  ctx.translate(width / 2 + camera.x, height / 2 + camera.y);
  ctx.scale(camera.scale, camera.scale);

  const activeFocusId = hoveredId ?? selectedId;

  // 1. Clean curved edges (Obsidian + InfraNodus inspired)
  for (const link of links) {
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
      const palette = IDEA_CATEGORIES[focusNode.idea.category];
      strokeStyle = palette.strokeActive;
      lineWidth = link.sharedTags.length > 0 ? 1.9 : 1.3;
    } else if (activeFocusId !== null) {
      strokeStyle = "rgba(141, 179, 227, 0.09)";
    }

    const dx = target.renderX - source.renderX;
    const dy = target.renderY - source.renderY;
    const dist = Math.hypot(dx, dy) || 1;
    const midX = (source.renderX + target.renderX) / 2;
    const midY = (source.renderY + target.renderY) / 2;
    const nx = -dy / dist;
    const ny = dx / dist;
    const ctrlX = midX + nx * link.curveOffset;
    const ctrlY = midY + ny * link.curveOffset;

    ctx.beginPath();
    ctx.moveTo(source.renderX, source.renderY);
    ctx.quadraticCurveTo(ctrlX, ctrlY, target.renderX, target.renderY);
    ctx.strokeStyle = strokeStyle;
    ctx.lineWidth = lineWidth / Math.max(0.65, Math.sqrt(camera.scale));
    ctx.stroke();

    // Shared tag pill at curve midpoint when highlighted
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
      const textWidth = ctx.measureText(tagLabel).width;
      const boxW = textWidth + 14;
      const boxH = 20;

      ctx.fillStyle = "#FFFFFF";
      ctx.strokeStyle = "rgba(24, 137, 244, 0.38)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(curveMidX - boxW / 2, curveMidY - boxH / 2, boxW, boxH, 10);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#104CB5";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(tagLabel, curveMidX, curveMidY + 0.5);
      ctx.restore();
    }
  }

  // 2. Clean, readable frosted-white bubble nodes
  const orderedNodes = [...nodes].sort((a, b) => {
    const score = (n: SimNode) =>
      n.id === hoveredId ? 3 : n.id === selectedId ? 2 : n.idea.isPinned ? 1 : 0;
    return score(a) - score(b);
  });

  for (const node of orderedNodes) {
    const palette = IDEA_CATEGORIES[node.idea.category];
    const isHovered = node.id === hoveredId;
    const isSelected = node.id === selectedId;
    const isMatched = !hasActiveFilter || matchedIds.has(node.id);
    const isConnected = connectedToActive ? connectedToActive.has(node.id) : true;

    const spawnScale =
      node.spawnProgress < 1 ? easeOutBack(node.spawnProgress) : 1;
    const hoverScale = isHovered ? 1.05 : isSelected ? 1.035 : 1;
    const drawRadius = Math.max(8, node.radius * spawnScale * hoverScale);

    let nodeOpacity = 1;
    if (!isMatched) {
      nodeOpacity = 0.18;
    } else if (activeFocusId !== null && !isConnected) {
      nodeOpacity = 0.34;
    }

    ctx.save();
    ctx.globalAlpha = nodeOpacity;

    // Subtle focus halo on hover/selected
    if ((isHovered || isSelected) && isMatched) {
      ctx.beginPath();
      ctx.arc(node.renderX, node.renderY, drawRadius + 6, 0, Math.PI * 2);
      ctx.fillStyle = palette.fill;
      ctx.fill();
    }

    // Soft airy elevation shadow
    ctx.save();
    ctx.shadowColor =
      isHovered || isSelected
        ? "rgba(17, 81, 216, 0.18)"
        : "rgba(14, 41, 87, 0.08)";
    ctx.shadowBlur = isHovered || isSelected ? 22 : 14;
    ctx.shadowOffsetY = isHovered || isSelected ? 8 : 4;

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
    ctx.restore();

    // Crisp rim border
    ctx.beginPath();
    ctx.arc(node.renderX, node.renderY, drawRadius, 0, Math.PI * 2);
    ctx.strokeStyle =
      isHovered || isSelected ? palette.strokeActive : palette.stroke;
    ctx.lineWidth = isSelected ? 2.2 : isHovered ? 1.75 : 1.2;
    ctx.stroke();

    // Subtle top category dot
    if (drawRadius >= 42) {
      ctx.beginPath();
      ctx.arc(node.renderX, node.renderY - drawRadius + 11, 2.8, 0, Math.PI * 2);
      ctx.fillStyle = palette.accent;
      ctx.fill();
    }

    // Clean, generous typography inside bubble
    if (drawRadius * camera.scale >= 22) {
      const fontSize = drawRadius >= 58 ? 13 : drawRadius >= 46 ? 12 : 11;
      ctx.font = `600 ${fontSize}px "DM Sans", system-ui, sans-serif`;
      ctx.fillStyle = "#0E2957";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";

      const maxTextWidth = drawRadius * 1.52;
      const lines = wrapTextLines(ctx, node.idea.title, maxTextWidth, 3);
      const lineHeight = fontSize * 1.28;
      const totalTextHeight = lines.length * lineHeight;
      const startY = node.renderY - totalTextHeight / 2 + lineHeight / 2 - 6;

      lines.forEach((line, idx) => {
        ctx.fillText(line, node.renderX, startY + idx * lineHeight);
      });

      // Simple, clean upvote counter at bottom
      ctx.font = '600 10.5px "DM Sans", system-ui, sans-serif';
      ctx.fillStyle = node.idea.hasVoted ? palette.accent : "#4671AA";
      ctx.fillText(
        `▲ ${node.idea.upvotesCount}`,
        node.renderX,
        node.renderY + drawRadius * 0.57
      );
    }

    ctx.restore();
  }

  // 3. Clean floating cluster titles above each group
  if (showClusterLabels && camera.scale >= 0.45) {
    for (const cluster of clusters) {
      ctx.save();
      ctx.globalAlpha = activeFocusId ? 0.3 : 0.92;
      ctx.font = '600 11px "Outfit", "DM Sans", system-ui, sans-serif';
      const text = cluster.label;
      const textW = ctx.measureText(text).width;
      const boxW = textW + 24;
      const boxH = 24;

      ctx.fillStyle = "rgba(255, 255, 255, 0.92)";
      ctx.strokeStyle = "rgba(141, 179, 227, 0.42)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(cluster.x - boxW / 2, cluster.topY - boxH / 2, boxW, boxH, 12);
      ctx.fill();
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(cluster.x - boxW / 2 + 10, cluster.topY, 3, 0, Math.PI * 2);
      ctx.fillStyle = cluster.accent;
      ctx.fill();

      ctx.fillStyle = "#1B3661";
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.fillText(text, cluster.x - boxW / 2 + 17, cluster.topY + 0.5);
      ctx.restore();
    }
  }

  ctx.restore();
}
