import type { DiagramNode, PortPosition, Position, Size, Viewport } from '../types';

export function snapToGrid(value: number, gridSize: number): number {
    return Math.round(value / gridSize) * gridSize;
}

export function screenToCanvas(
    screenX: number,
    screenY: number,
    viewport: Viewport,
    containerRect: DOMRect
): Position {
    return {
        x: (screenX - containerRect.left - viewport.x) / viewport.zoom,
        y: (screenY - containerRect.top - viewport.y) / viewport.zoom,
    };
}

export function getBezierPath(
    source: Position,
    target: Position,
    sourcePos: PortPosition = 'right',
    targetPos: PortPosition = 'left'
): string {
    const dx = Math.abs(target.x - source.x);
    const dy = Math.abs(target.y - source.y);
    const curvature = Math.max(60, Math.min(240, Math.max(dx, dy) * 0.45));

    let sx = source.x, sy = source.y, tx = target.x, ty = target.y;
    let c1x = sx, c1y = sy, c2x = tx, c2y = ty;

    switch (sourcePos) {
        case 'right': c1x = sx + curvature; break;
        case 'left': c1x = sx - curvature; break;
        case 'bottom': c1y = sy + curvature; break;
        case 'top': c1y = sy - curvature; break;
    }
    switch (targetPos) {
        case 'left': c2x = tx - curvature; break;
        case 'right': c2x = tx + curvature; break;
        case 'top': c2y = ty - curvature; break;
        case 'bottom': c2y = ty + curvature; break;
    }

    return `M ${sx} ${sy} C ${c1x} ${c1y}, ${c2x} ${c2y}, ${tx} ${ty}`;
}

export function getStraightPath(source: Position, target: Position): string {
    return `M ${source.x} ${source.y} L ${target.x} ${target.y}`;
}

export function getSmoothStepPath(
    source: Position,
    target: Position,
    _sourcePos: PortPosition = 'right',
    _targetPos: PortPosition = 'left',
    r = 14
): string {
    const dx = target.x - source.x;
    const dy = target.y - source.y;
    const mx = source.x + dx / 2;
    if (Math.abs(dy) < 2) return getStraightPath(source, target);
    const br = Math.min(r, Math.abs(dx) / 2, Math.abs(dy) / 2);
    const yd = dy > 0 ? 1 : -1;
    return `M ${source.x} ${source.y}
    L ${mx - br} ${source.y}
    Q ${mx} ${source.y} ${mx} ${source.y + br * yd}
    L ${mx} ${target.y - br * yd}
    Q ${mx} ${target.y} ${mx + br} ${target.y}
    L ${target.x} ${target.y}`;
}

export function getOrthogonalPath(
    source: Position,
    target: Position,
    sourcePos: PortPosition = 'right'
): string {
    const offset = 50;
    if (sourcePos === 'right' || sourcePos === 'left') {
        const midX = source.x + (sourcePos === 'right' ? offset : -offset);
        return `M ${source.x} ${source.y} L ${midX} ${source.y} L ${midX} ${target.y} L ${target.x} ${target.y}`;
    }
    const midY = source.y + (sourcePos === 'bottom' ? offset : -offset);
    return `M ${source.x} ${source.y} L ${source.x} ${midY} L ${target.x} ${midY} L ${target.x} ${target.y}`;
}

export function getEdgePath(
    routing: string,
    source: Position & { portPos?: PortPosition },
    target: Position & { portPos?: PortPosition },
    sourcePos: PortPosition = 'right',
    targetPos: PortPosition = 'left'
): string {
    const sp = source.portPos ?? sourcePos;
    const tp = target.portPos ?? targetPos;
    switch (routing) {
        case 'straight': return getStraightPath(source, target);
        case 'orthogonal': return getOrthogonalPath(source, target, sp);
        case 'smoothstep': return getSmoothStepPath(source, target, sp, tp);
        default: return getBezierPath(source, target, sp, tp);
    }
}

export function getNodeBounds(nodes: DiagramNode[]): { minX: number; minY: number; maxX: number; maxY: number } {
    if (!nodes.length) return { minX: 0, minY: 0, maxX: 800, maxY: 600 };
    return nodes.reduce(
        (acc, n) => ({
            minX: Math.min(acc.minX, n.position.x),
            minY: Math.min(acc.minY, n.position.y),
            maxX: Math.max(acc.maxX, n.position.x + n.size.width),
            maxY: Math.max(acc.maxY, n.position.y + n.size.height),
        }),
        { minX: Infinity, minY: Infinity, maxX: -Infinity, maxY: -Infinity }
    );
}

export function fitViewport(nodes: DiagramNode[], containerSize: Size, padding = 80): Viewport {
    if (!nodes.length) return { x: 0, y: 0, zoom: 1 };
    const bounds = getNodeBounds(nodes);
    const contentW = bounds.maxX - bounds.minX + padding * 2;
    const contentH = bounds.maxY - bounds.minY + padding * 2;
    const zoom = Math.min(containerSize.width / contentW, containerSize.height / contentH, 1.5);
    const x = (containerSize.width - (bounds.maxX + bounds.minX) * zoom) / 2;
    const y = (containerSize.height - (bounds.maxY + bounds.minY) * zoom) / 2;
    return { x, y, zoom };
}

export function generateId(): string {
    return Math.random().toString(36).slice(2, 10);
}

export function clamp(value: number, min: number, max: number): number {
    return Math.max(min, Math.min(max, value));
}

import type { Port } from '../types';

export function getPortOffset(port: Port, size: { width: number; height: number }): { x: number; y: number } {
    switch (port.position) {
        case 'top': return { x: size.width / 2, y: 0 };
        case 'right': return { x: size.width, y: size.height / 2 };
        case 'bottom': return { x: size.width / 2, y: size.height };
        case 'left': return { x: 0, y: size.height / 2 };
    }
}
