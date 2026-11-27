import {
  forceCollide,
  forceLink,
  forceManyBody,
  forceSimulation,
  forceX,
  forceY,
  type Simulation,
  type SimulationLinkDatum,
  type SimulationNodeDatum,
} from "d3-force";
import { IDEA_CATEGORIES } from "@/lib/constants";
import type { IdeaCategory, IdeaItem } from "@/lib/types";

export interface SimNode extends SimulationNodeDatum {
  id: string;
  idea: IdeaItem;
  radius: number;
  targetRadius: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  renderX: number;
  renderY: number;
  wavePhaseX: number;
  wavePhaseY: number;
  waveSpeedX: number;
  waveSpeedY: number;
  waveAmp: number;
  hoverDamp: number;
  spawnProgress: number;
  visualOpacity: number;
  visualScale: number;
  pulseProgress: number;
  isNew: boolean;
}

export interface SimLink extends SimulationLinkDatum<SimNode> {
  source: string | SimNode;
  target: string | SimNode;
  weight: number;
  sharedTags: string[];
  sameCategory: boolean;
  curveOffset: number;
}

export interface ClusterZone {
  category: IdeaCategory;
  label: string;
  accent: string;
  clusterGlow: string;
  x: number;
  y: number;
  radius: number;
  topY: number;
  count: number;
}

function hashString(input: string): number {
  let hash = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return Math.abs(hash);
}

export function computeNodeRadius(upvotesCount: number, isPinned: boolean): number {
  const base = 40;
  const scaled = Math.sqrt(Math.max(0, upvotesCount)) * 4.8;
  const pinBonus = isPinned ? 4 : 0;
  return Math.min(72, Math.max(base, base + scaled + pinBonus));
}

export function buildGraphLinks(ideas: IdeaItem[]): SimLink[] {
  const links: SimLink[] = [];
  const categoryNeighborCount = new Map<string, number>();
  const MAX_CATEGORY_ONLY_LINKS = 2;

  for (let i = 0; i < ideas.length; i += 1) {
    const a = ideas[i];
    const aTags = new Set(a.tags);

    for (let j = i + 1; j < ideas.length; j += 1) {
      const b = ideas[j];
      const sharedTags: string[] = [];
      for (const tag of b.tags) {
        if (aTags.has(tag)) sharedTags.push(tag);
      }

      const sameCategory = a.category === b.category;
      const seed = hashString(`${a.id}:${b.id}`);
      const curveDirection = seed % 2 === 0 ? 1 : -1;
      const curveMagnitude = 16 + (seed % 20);

      if (sharedTags.length > 0) {
        links.push({
          source: a.id,
          target: b.id,
          weight: 1.6 + sharedTags.length * 0.9 + (sameCategory ? 0.4 : 0),
          sharedTags,
          sameCategory,
          curveOffset: curveDirection * curveMagnitude,
        });
      } else if (sameCategory) {
        const countA = categoryNeighborCount.get(a.id) ?? 0;
        const countB = categoryNeighborCount.get(b.id) ?? 0;
        if (countA < MAX_CATEGORY_ONLY_LINKS && countB < MAX_CATEGORY_ONLY_LINKS) {
          categoryNeighborCount.set(a.id, countA + 1);
          categoryNeighborCount.set(b.id, countB + 1);
          links.push({
            source: a.id,
            target: b.id,
            weight: 0.65,
            sharedTags: [],
            sameCategory: true,
            curveOffset: curveDirection * (curveMagnitude * 0.65),
          });
        }
      }
    }
  }

  return links;
}

export class IdeaPhysicsEngine {
  public nodes: SimNode[] = [];
  public links: SimLink[] = [];
  private simulation: Simulation<SimNode, SimLink>;

  constructor() {
    this.simulation = forceSimulation<SimNode, SimLink>([])
      .alphaDecay(0.025)
      .velocityDecay(0.4)
      .force(
        "link",
        forceLink<SimNode, SimLink>([])
          .id((d) => d.id)
          .distance((link) => (link.sharedTags.length > 0 ? 195 : 175))
          .strength((link) => (link.sharedTags.length > 0 ? 0.065 : 0.08))
      )
      .force("charge", forceManyBody<SimNode>().strength(-340).distanceMax(620))
      // Clear 4-quadrant topical neighborhoods (InfraNodus-inspired)
      .force(
        "x",
        forceX<SimNode>((d) => IDEA_CATEGORIES[d.idea.category].clusterAnchor.x).strength(
          0.115
        )
      )
      .force(
        "y",
        forceY<SimNode>((d) => IDEA_CATEGORIES[d.idea.category].clusterAnchor.y).strength(
          0.115
        )
      )
      .force(
        "collide",
        forceCollide<SimNode>()
          .radius((d) => d.radius + 26)
          .strength(0.92)
          .iterations(4)
      )
      .stop();
  }

  public syncIdeas(ideas: IdeaItem[], spawnIdeaId?: string | null): boolean {
    const existingMap = new Map(this.nodes.map((n) => [n.id, n]));
    const nextNodes: SimNode[] = [];

    ideas.forEach((idea, index) => {
      const existing = existingMap.get(idea.id);
      const targetRadius = computeNodeRadius(idea.upvotesCount, idea.isPinned);

      if (existing) {
        existing.idea = idea;
        existing.targetRadius = targetRadius;
        nextNodes.push(existing);
        return;
      }

      const seed = hashString(idea.id);
      const anchor = IDEA_CATEGORIES[idea.category].clusterAnchor;
      const angle = ((index * 137.508) % 360) * (Math.PI / 180);
      const spread = 70 + (index % 3) * 38;
      const isSpawn = spawnIdeaId === idea.id;

      const x = isSpawn
        ? anchor.x * 0.55 + (Math.random() - 0.5) * 40
        : anchor.x + Math.cos(angle) * spread;
      const y = isSpawn
        ? anchor.y * 0.55 + (Math.random() - 0.5) * 40
        : anchor.y + Math.sin(angle) * spread;

      nextNodes.push({
        id: idea.id,
        idea,
        radius: targetRadius,
        targetRadius,
        x,
        y,
        vx: 0,
        vy: 0,
        renderX: x,
        renderY: y,
        wavePhaseX: (seed % 628) / 100,
        wavePhaseY: ((seed >> 4) % 628) / 100,
        waveSpeedX: 0.4 + ((seed % 100) / 100) * 0.3,
        waveSpeedY: 0.35 + (((seed >> 3) % 100) / 100) * 0.28,
        waveAmp: 3.8 + ((seed % 50) / 50) * 3.8,
        hoverDamp: 0,
        spawnProgress: isSpawn ? 0.05 : 1,
        visualOpacity: 1,
        visualScale: 1,
        pulseProgress: 1,
        isNew: isSpawn,
      });
    });

    const nextLinks = buildGraphLinks(ideas);
    this.nodes = nextNodes;
    this.links = nextLinks;

    this.simulation.nodes(this.nodes);
    const linkForce = this.simulation.force("link") as
      | ReturnType<typeof forceLink<SimNode, SimLink>>
      | undefined;
    if (linkForce) {
      linkForce.links(this.links);
    }

    const isInitialLoad = existingMap.size === 0 && nextNodes.length > 0;
    this.simulation.alpha(isInitialLoad ? 0.9 : 0.4);
    if (isInitialLoad) {
      for (let i = 0; i < 95; i += 1) {
        this.simulation.tick();
      }
      for (const n of this.nodes) {
        n.renderX = n.x;
        n.renderY = n.y;
      }
    }

    return isInitialLoad;
  }

  public reheat(alpha = 0.22): void {
    if (this.simulation.alpha() < alpha) {
      this.simulation.alpha(alpha);
    }
  }

  public pinNode(id: string, x: number, y: number): void {
    const node = this.nodes.find((n) => n.id === id);
    if (!node) return;
    node.fx = x;
    node.fy = y;
    this.reheat(0.28);
  }

  public unpinNode(id: string): void {
    const node = this.nodes.find((n) => n.id === id);
    if (!node) return;
    node.fx = null;
    node.fy = null;
    this.reheat(0.16);
  }

  public triggerSelectPulse(id: string): void {
    const node = this.nodes.find((n) => n.id === id);
    if (node) {
      node.pulseProgress = 0;
    }
  }

  public step(
    dtSec: number,
    elapsedSec: number,
    hoveredId: string | null,
    selectedId: string | null,
    draggedId: string | null,
    matchedIds: Set<string>,
    hasActiveFilter: boolean,
    connectedToActive: Set<string> | null,
    reducedMotion: boolean
  ): void {
    const hasActiveFocus = hoveredId !== null || selectedId !== null;
    const opacitySmooth = reducedMotion ? 1 : 1 - Math.exp(-13 * dtSec);
    const scaleSmooth = reducedMotion ? 1 : 1 - Math.exp(-15 * dtSec);

    let radiusChanged = false;
    for (const node of this.nodes) {
      const diff = node.targetRadius - node.radius;
      if (Math.abs(diff) > 0.15) {
        node.radius += diff * Math.min(1, dtSec * 8);
        radiusChanged = true;
      } else {
        node.radius = node.targetRadius;
      }

      if (node.spawnProgress < 1) {
        node.spawnProgress = Math.min(1, node.spawnProgress + dtSec * 2.6);
      }

      if (node.pulseProgress < 1) {
        node.pulseProgress = reducedMotion
          ? 1
          : Math.min(1, node.pulseProgress + dtSec * 2.65);
      }

      const isDamped = node.id === hoveredId || node.id === draggedId;
      const targetDamp = isDamped ? 1 : 0;
      node.hoverDamp += (targetDamp - node.hoverDamp) * Math.min(1, dtSec * 7.5);

      const isMatched = !hasActiveFilter || matchedIds.has(node.id);
      const isConnected = connectedToActive ? connectedToActive.has(node.id) : true;
      const targetOpacity = !isMatched
        ? 0.18
        : hasActiveFocus && !isConnected
          ? 0.34
          : 1;
      node.visualOpacity += (targetOpacity - node.visualOpacity) * opacitySmooth;

      const targetScale =
        node.id === hoveredId ? 1.055 : node.id === selectedId ? 1.04 : 1;
      node.visualScale += (targetScale - node.visualScale) * scaleSmooth;
    }

    if (radiusChanged) {
      const collide = this.simulation.force("collide") as
        | ReturnType<typeof forceCollide<SimNode>>
        | undefined;
      collide?.radius((d) => d.radius + 26);
      this.reheat(0.12);
    }

    if (this.simulation.alpha() > 0.004) {
      this.simulation.tick();
    }

    for (const node of this.nodes) {
      if (reducedMotion || node.id === draggedId) {
        node.renderX = node.x;
        node.renderY = node.y;
        continue;
      }

      const dampFactor = 1 - node.hoverDamp * 0.92;
      const waveX =
        Math.sin(elapsedSec * node.waveSpeedX + node.wavePhaseX) *
        node.waveAmp *
        dampFactor;
      const waveY =
        Math.cos(elapsedSec * node.waveSpeedY + node.wavePhaseY) *
        node.waveAmp *
        dampFactor;

      node.renderX = node.x + waveX;
      node.renderY = node.y + waveY;
    }
  }

  public getNodeById(id: string): SimNode | undefined {
    return this.nodes.find((n) => n.id === id);
  }

  public hitTest(worldX: number, worldY: number): SimNode | null {
    for (let i = this.nodes.length - 1; i >= 0; i -= 1) {
      const node = this.nodes[i];
      const dx = worldX - node.renderX;
      const dy = worldY - node.renderY;
      if (dx * dx + dy * dy <= node.radius * node.radius) {
        return node;
      }
    }
    return null;
  }

  public getConnectedNodeIds(targetId: string): Set<string> {
    const connected = new Set<string>([targetId]);
    for (const link of this.links) {
      const sourceId = typeof link.source === "string" ? link.source : link.source.id;
      const destId = typeof link.target === "string" ? link.target : link.target.id;
      if (sourceId === targetId) connected.add(destId);
      if (destId === targetId) connected.add(sourceId);
    }
    return connected;
  }

  public getConnectionCount(targetId: string): number {
    let count = 0;
    for (const link of this.links) {
      const sourceId = typeof link.source === "string" ? link.source : link.source.id;
      const destId = typeof link.target === "string" ? link.target : link.target.id;
      if (sourceId === targetId || destId === targetId) count += 1;
    }
    return count;
  }

  public getClusterZones(
    matchedIds?: Set<string>,
    hasActiveFilter?: boolean
  ): ClusterZone[] {
    const grouped = new Map<IdeaCategory, SimNode[]>();

    for (const node of this.nodes) {
      if (hasActiveFilter && matchedIds && !matchedIds.has(node.id)) continue;
      const list = grouped.get(node.idea.category) ?? [];
      list.push(node);
      grouped.set(node.idea.category, list);
    }

    const result: ClusterZone[] = [];
    for (const [cat, list] of grouped.entries()) {
      const meta = IDEA_CATEGORIES[cat];
      let sumX = 0;
      let sumY = 0;
      let minY = Infinity;
      for (const n of list) {
        sumX += n.renderX;
        sumY += n.renderY;
        minY = Math.min(minY, n.renderY - n.radius);
      }
      const cx = sumX / list.length;
      const cy = sumY / list.length;

      let maxDist = 90;
      for (const n of list) {
        const d = Math.hypot(n.renderX - cx, n.renderY - cy) + n.radius + 32;
        if (d > maxDist) maxDist = d;
      }

      result.push({
        category: cat,
        label: meta.label,
        accent: meta.accent,
        clusterGlow: meta.clusterGlow,
        x: cx,
        y: cy,
        radius: maxDist,
        topY: minY - 26,
        count: list.length,
      });
    }

    return result;
  }

  public getBoundingBox(): {
    minX: number;
    maxX: number;
    minY: number;
    maxY: number;
  } | null {
    if (this.nodes.length === 0) return null;
    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;

    for (const node of this.nodes) {
      minX = Math.min(minX, node.renderX - node.radius);
      maxX = Math.max(maxX, node.renderX + node.radius);
      minY = Math.min(minY, node.renderY - node.radius - 34);
      maxY = Math.max(maxY, node.renderY + node.radius);
    }

    return { minX, maxX, minY, maxY };
  }
}
