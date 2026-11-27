import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  geoOrthographic,
  geoNaturalEarth1,
  geoPath,
  geoGraticule10,
  geoDistance,
} from 'd3-geo';
import { ZoomIn, ZoomOut, Maximize2, Flag, Globe2, Map as MapIcon, Swords } from 'lucide-react';
import { Empire, WorldGeoJSON } from '../types';
import { HistoricBattle } from '../data/battles';

interface Props {
  world: WorldGeoJSON | null;
  empire: Empire | null;
  compareEmpire?: Empire | null;
  conqueredEmpires?: Empire[];
  showModernOverlay?: boolean;
  onToggleModernOverlay?: () => void;
  battles?: HistoricBattle[];
  showBattles?: boolean;
  onToggleBattles?: () => void;
  activeBattle?: HistoricBattle | null;
  onSelectBattle?: (battle: HistoricBattle | null) => void;
  showCapitalPin?: boolean;
  mysteryMode?: boolean;
  compact?: boolean;
  pinDropMode?: boolean;
  droppedPin?: [number, number] | null;
  targetPin?: [number, number] | null;
  onDropPin?: (coords: [number, number]) => void;
}

const WIDTH = 800;
const HEIGHT = 560;
const MIN_GLOBE_ZOOM = 0.72;
const MAX_GLOBE_ZOOM = 6.5;

export const WorldMap: React.FC<Props> = ({
  world,
  empire,
  compareEmpire = null,
  conqueredEmpires,
  showModernOverlay = false,
  onToggleModernOverlay,
  battles = [],
  showBattles = false,
  onToggleBattles,
  activeBattle = null,
  onSelectBattle,
  showCapitalPin = true,
  mysteryMode = false,
  compact = false,
  pinDropMode = false,
  droppedPin = null,
  targetPin = null,
  onDropPin,
}) => {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [isGlobe, setIsGlobe] = useState(true);

  const [rotation, setRotation] = useState<[number, number]>([-28, -36]);
  const [globeZoom, setGlobeZoom] = useState(1.08);
  const [flatTransform, setFlatTransform] = useState({ x: 0, y: 0, k: 1 });

  const [dragging, setDragging] = useState(false);
  const movedRef = useRef(false);
  const wasMultiTouchRef = useRef(false);
  const lastTapTimeRef = useRef(0);

  // Active pointers map for true 2-finger pinch-to-zoom + 1-finger spin/pan
  const pointersRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  const dragStart = useRef({ x: 0, y: 0, r0: 0, r1: 0, tx: 0, ty: 0 });
  const pinchStart = useRef({
    dist: 1,
    midX: 0,
    midY: 0,
    globeZoom: 1,
    r0: 0,
    r1: 0,
    flatK: 1,
    flatX: 0,
    flatY: 0,
  });

  const animRef = useRef<number | null>(null);

  const focusEmpire = () => {
    if (!empire) return;
    const targetLon = empire.capitalCoords?.[0] ?? (empire.bbox[0] + empire.bbox[2]) / 2;
    const targetLat = empire.capitalCoords?.[1] ?? (empire.bbox[1] + empire.bbox[3]) / 2;
    const goalYaw = -targetLon;
    const goalPitch = -Math.max(-55, Math.min(55, targetLat * 0.85));

    const spanLon = Math.abs(empire.bbox[2] - empire.bbox[0]);
    const goalZoom = compareEmpire
      ? 0.95
      : spanLon > 140
      ? 0.95
      : spanLon > 75
      ? 1.08
      : spanLon > 35
      ? 1.32
      : 1.65;

    if (animRef.current) cancelAnimationFrame(animRef.current);
    const startYaw = rotation[0];
    const startPitch = rotation[1];
    const startZoom = globeZoom;

    const dYaw = ((goalYaw - startYaw + 540) % 360) - 180;
    const dPitch = goalPitch - startPitch;
    const startTime = performance.now();
    const duration = 500;

    const tick = (now: number) => {
      const t = Math.min(1, (now - startTime) / duration);
      const ease = 1 - Math.pow(1 - t, 3);
      setRotation([startYaw + dYaw * ease, startPitch + dPitch * ease]);
      setGlobeZoom(startZoom + (goalZoom - startZoom) * ease);
      if (t < 1) {
        animRef.current = requestAnimationFrame(tick);
      }
    };
    animRef.current = requestAnimationFrame(tick);
    setFlatTransform({ x: 0, y: 0, k: 1 });
  };

  useEffect(() => {
    if (!pinDropMode && empire) {
      focusEmpire();
    }
    return () => {
      if (animRef.current) cancelAnimationFrame(animRef.current);
    };
  }, [empire?.id, compareEmpire?.id]);

  useEffect(() => {
    if (!activeBattle) return;
    const [bLon, bLat] = activeBattle.coords;
    const goalYaw = -bLon;
    const goalPitch = -Math.max(-65, Math.min(65, bLat * 0.9));
    const goalZoom = Math.max(globeZoom, 1.75);
    if (animRef.current) cancelAnimationFrame(animRef.current);
    const startYaw = rotation[0];
    const startPitch = rotation[1];
    const startZoom = globeZoom;
    const dYaw = ((goalYaw - startYaw + 540) % 360) - 180;
    const dPitch = goalPitch - startPitch;
    const startTime = performance.now();
    const duration = 460;
    const tick = (now: number) => {
      const t = Math.min(1, (now - startTime) / duration);
      const ease = 1 - Math.pow(1 - t, 3);
      setRotation([startYaw + dYaw * ease, startPitch + dPitch * ease]);
      setGlobeZoom(startZoom + (goalZoom - startZoom) * ease);
      if (t < 1) animRef.current = requestAnimationFrame(tick);
    };
    animRef.current = requestAnimationFrame(tick);
  }, [activeBattle?.name]);

  const graticuleGeo = useMemo(() => geoGraticule10(), []);

  const projection = useMemo(() => {
    if (isGlobe) {
      return geoOrthographic()
        .scale(246 * globeZoom)
        .translate([WIDTH / 2, HEIGHT / 2])
        .rotate([rotation[0], rotation[1], 0])
        .clipAngle(90);
    }
    return geoNaturalEarth1()
      .scale(148)
      .translate([WIDTH / 2, HEIGHT / 2 + 10]);
  }, [isGlobe, globeZoom, rotation]);

  const pathGen = useMemo(() => geoPath(projection), [projection]);
  const spherePath = useMemo(() => pathGen({ type: 'Sphere' } as any) || '', [pathGen]);
  const graticulePath = useMemo(() => pathGen(graticuleGeo as any) || '', [pathGen, graticuleGeo]);

  const modernCodes = useMemo(
    () => new Set((empire?.modernCountries || []).map((c) => c.code)),
    [empire]
  );

  const isVisibleOnGlobe = (coords: [number, number]): boolean => {
    if (!isGlobe) return true;
    const center: [number, number] = [-rotation[0], -rotation[1]];
    return geoDistance(coords, center) < Math.PI / 2 - 0.04;
  };

  const capitalScreen = useMemo(() => {
    if (!showCapitalPin || mysteryMode || pinDropMode || !empire?.capitalCoords) return null;
    if (!isVisibleOnGlobe(empire.capitalCoords)) return null;
    const pt = projection(empire.capitalCoords);
    return pt ? { x: pt[0], y: pt[1], name: empire.capital } : null;
  }, [empire, projection, showCapitalPin, mysteryMode, pinDropMode, isGlobe, rotation]);

  const droppedScreen = useMemo(() => {
    if (!droppedPin || !isVisibleOnGlobe(droppedPin)) return null;
    const pt = projection(droppedPin);
    return pt ? { x: pt[0], y: pt[1] } : null;
  }, [droppedPin, projection, isGlobe, rotation]);

  const targetScreen = useMemo(() => {
    if (!targetPin || !isVisibleOnGlobe(targetPin)) return null;
    const pt = projection(targetPin);
    return pt ? { x: pt[0], y: pt[1] } : null;
  }, [targetPin, projection, isGlobe, rotation]);

  const battleScreens = useMemo(() => {
    if (!showBattles || mysteryMode || pinDropMode || !battles.length) return [];
    return battles
      .map((b) => {
        if (!isVisibleOnGlobe(b.coords)) return null;
        const pt = projection(b.coords);
        return pt ? { battle: b, x: pt[0], y: pt[1] } : null;
      })
      .filter(Boolean) as { battle: HistoricBattle; x: number; y: number }[];
  }, [showBattles, mysteryMode, pinDropMode, battles, projection, isGlobe, rotation]);

  const pinLinePath = useMemo(() => {
    if (!droppedPin || !targetPin) return '';
    return (
      pathGen({
        type: 'LineString',
        coordinates: [droppedPin, targetPin],
      } as any) || ''
    );
  }, [droppedPin, targetPin, pathGen]);

  const zoomBy = (factor: number) => {
    if (isGlobe) {
      setGlobeZoom((z) => Math.min(MAX_GLOBE_ZOOM, Math.max(MIN_GLOBE_ZOOM, z * factor)));
    } else {
      setFlatTransform((prev) => {
        const nextK = Math.min(8, Math.max(1, prev.k * factor));
        const ratio = nextK / prev.k;
        return {
          k: nextK,
          x: WIDTH / 2 - (WIDTH / 2 - prev.x) * ratio,
          y: HEIGHT / 2 - (HEIGHT / 2 - prev.y) * ratio,
        };
      });
    }
  };

  const handleWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    zoomBy(e.deltaY < 0 ? 1.15 : 0.87);
  };

  const initSingleDrag = (clientX: number, clientY: number) => {
    dragStart.current = {
      x: clientX,
      y: clientY,
      r0: rotation[0],
      r1: rotation[1],
      tx: flatTransform.x,
      ty: flatTransform.y,
    };
  };

  const initPinch = () => {
    const pts = Array.from(pointersRef.current.values());
    if (pts.length < 2) return;
    const dist = Math.max(12, Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y));
    const midX = (pts[0].x + pts[1].x) / 2;
    const midY = (pts[0].y + pts[1].y) / 2;
    pinchStart.current = {
      dist,
      midX,
      midY,
      globeZoom,
      r0: rotation[0],
      r1: rotation[1],
      flatK: flatTransform.k,
      flatX: flatTransform.x,
      flatY: flatTransform.y,
    };
  };

  const handlePointerDown = (e: React.PointerEvent) => {
    if (animRef.current) cancelAnimationFrame(animRef.current);
    try {
      (e.currentTarget as Element).setPointerCapture(e.pointerId);
    } catch {}

    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    setDragging(true);

    if (pointersRef.current.size === 1) {
      movedRef.current = false;
      wasMultiTouchRef.current = false;
      initSingleDrag(e.clientX, e.clientY);
    } else if (pointersRef.current.size >= 2) {
      movedRef.current = true;
      wasMultiTouchRef.current = true;
      initPinch();
    }
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!pointersRef.current.has(e.pointerId) || !svgRef.current) return;
    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    // TWO-FINGER PINCH TO ZOOM + SIMULTANEOUS ROTATION/PAN
    if (pointersRef.current.size >= 2) {
      const pts = Array.from(pointersRef.current.values());
      const newDist = Math.max(12, Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y));
      const newMidX = (pts[0].x + pts[1].x) / 2;
      const newMidY = (pts[0].y + pts[1].y) / 2;
      const scaleFactor = newDist / pinchStart.current.dist;
      const dMidX = newMidX - pinchStart.current.midX;
      const dMidY = newMidY - pinchStart.current.midY;

      if (isGlobe) {
        const nextZoom = Math.min(
          MAX_GLOBE_ZOOM,
          Math.max(MIN_GLOBE_ZOOM, pinchStart.current.globeZoom * scaleFactor)
        );
        setGlobeZoom(nextZoom);
        const sens = 0.34 / nextZoom;
        const nextYaw = pinchStart.current.r0 + dMidX * sens;
        const nextPitch = Math.max(-80, Math.min(80, pinchStart.current.r1 - dMidY * sens));
        setRotation([nextYaw, nextPitch]);
      } else {
        const rect = svgRef.current.getBoundingClientRect();
        const svgMidX = ((pinchStart.current.midX - rect.left) / rect.width) * WIDTH;
        const svgMidY = ((pinchStart.current.midY - rect.top) / rect.height) * HEIGHT;
        const sx = WIDTH / rect.width;
        const sy = HEIGHT / rect.height;

        const nextK = Math.min(8, Math.max(1, pinchStart.current.flatK * scaleFactor));
        const ratio = nextK / pinchStart.current.flatK;
        setFlatTransform({
          k: nextK,
          x: svgMidX - (svgMidX - pinchStart.current.flatX) * ratio + dMidX * sx,
          y: svgMidY - (svgMidY - pinchStart.current.flatY) * ratio + dMidY * sy,
        });
      }
      return;
    }

    // ONE-FINGER SPIN / PAN
    if (pointersRef.current.size === 1) {
      const dx = e.clientX - dragStart.current.x;
      const dy = e.clientY - dragStart.current.y;
      if (Math.hypot(dx, dy) > 5) movedRef.current = true;

      if (isGlobe) {
        // Slower, finer angular rotation when zoomed in close!
        const sens = 0.38 / Math.pow(globeZoom, 0.85);
        const nextYaw = dragStart.current.r0 + dx * sens;
        const nextPitch = Math.max(-80, Math.min(80, dragStart.current.r1 - dy * sens));
        setRotation([nextYaw, nextPitch]);
      } else {
        const rect = svgRef.current.getBoundingClientRect();
        const sx = WIDTH / rect.width;
        const sy = HEIGHT / rect.height;
        setFlatTransform((prev) => ({
          ...prev,
          x: dragStart.current.tx + dx * sx,
          y: dragStart.current.ty + dy * sy,
        }));
      }
    }
  };

  const handlePointerEnd = (e: React.PointerEvent) => {
    try {
      (e.currentTarget as Element).releasePointerCapture(e.pointerId);
    } catch {}

    const hadPointer = pointersRef.current.has(e.pointerId);
    pointersRef.current.delete(e.pointerId);

    // If lifting 2nd finger down to 1 finger, seamlessly reset 1-finger drag anchor so globe doesn't jump!
    if (pointersRef.current.size === 1) {
      const remaining = Array.from(pointersRef.current.values())[0];
      initSingleDrag(remaining.x, remaining.y);
      return;
    }

    if (pointersRef.current.size === 0) {
      setDragging(false);
    }

    if (!hadPointer || wasMultiTouchRef.current || movedRef.current) {
      return;
    }

    // Clean single tap (not drag, not pinch)
    if (pinDropMode && onDropPin && svgRef.current && projection.invert) {
      const rect = svgRef.current.getBoundingClientRect();
      let sx = ((e.clientX - rect.left) / rect.width) * WIDTH;
      let sy = ((e.clientY - rect.top) / rect.height) * HEIGHT;
      if (!isGlobe) {
        sx = (sx - flatTransform.x) / flatTransform.k;
        sy = (sy - flatTransform.y) / flatTransform.k;
      }
      const coords = projection.invert([sx, sy]);
      if (coords && !Number.isNaN(coords[0]) && !Number.isNaN(coords[1])) {
        if (!isGlobe || isVisibleOnGlobe([coords[0], coords[1]])) {
          onDropPin([Number(coords[0].toFixed(2)), Number(coords[1].toFixed(2))]);
        }
      }
      return;
    }

    // Double-tap to zoom in smoothly!
    const now = performance.now();
    if (now - lastTapTimeRef.current < 320) {
      zoomBy(1.45);
      lastTapTimeRef.current = 0;
    } else {
      lastTapTimeRef.current = now;
    }
  };

  const fillColor = mysteryMode ? '#F7C418' : empire?.color || '#F7C418';
  const isConquestFog = Boolean(conqueredEmpires);

  let barPill = '';
  let barTitle = '';
  if (mysteryMode) {
    barPill = 'MYSTERY';
    barTitle = 'Spin or Pinch 3D Earth & Guess!';
  } else if (pinDropMode) {
    barPill = '📍 PIN DROP';
    barTitle = 'Pinch to Zoom & Tap Capital!';
  } else if (isConquestFog) {
    barPill = 'CONQUEST';
    barTitle = `${conqueredEmpires?.length || 0} / 60 Illuminated`;
  } else if (empire) {
    barPill = empire.peakYearLabel;
    barTitle = compareEmpire ? `${empire.name} vs. ${compareEmpire.name}` : empire.name;
  }

  // Scale stroke width inversely when zoomed in so borders stay razor-sharp!
  const invZoom = isGlobe ? 1 / Math.sqrt(globeZoom) : 1 / Math.sqrt(flatTransform.k);

  return (
    <div className="map-card-shell">
      <div className="map-dock-bar">
        <div className="map-dock-title">
          {barPill && <span className="map-year-pill">{barPill}</span>}
          <span className="map-empire-label">{barTitle}</span>
        </div>

        <div className="map-dock-btns">
          <button
            type="button"
            className="map-ctrl-btn mode-switch"
            onClick={() => setIsGlobe((g) => !g)}
            title="Switch between 3D Globe and 2D Flat Map"
          >
            {isGlobe ? <MapIcon size={13} /> : <Globe2 size={13} />}
            <span>{isGlobe ? '2D' : '3D'}</span>
          </button>

          {onToggleModernOverlay && !mysteryMode && !pinDropMode && !isConquestFog && (
            <button
              type="button"
              className={`map-ctrl-btn today-btn ${showModernOverlay ? 'active' : ''}`}
              onClick={onToggleModernOverlay}
            >
              <Flag size={13} />
              <span>{showModernOverlay ? 'Hide' : `Today (${empire?.modernCountries.length || 0})`}</span>
            </button>
          )}

          {onToggleBattles && battles.length > 0 && !mysteryMode && !pinDropMode && !isConquestFog && (
            <button
              type="button"
              className={`map-ctrl-btn battle-btn ${showBattles ? 'active' : ''}`}
              onClick={onToggleBattles}
              title="Toggle Historic Battle Markers"
            >
              <Swords size={13} />
              <span>{showBattles ? 'Hide' : `Battles (${battles.length})`}</span>
            </button>
          )}

          <button type="button" className="map-ctrl-btn" onClick={() => zoomBy(1.3)} title="Zoom in">
            <ZoomIn size={14} />
          </button>
          <button type="button" className="map-ctrl-btn" onClick={() => zoomBy(0.76)} title="Zoom out">
            <ZoomOut size={14} />
          </button>
          {!pinDropMode && (
            <button type="button" className="map-ctrl-btn" onClick={focusEmpire} title="Center">
              <Maximize2 size={13} />
            </button>
          )}
        </div>
      </div>

      <div className={`map-wrapper ${compact ? 'map-compact' : ''} ${pinDropMode ? 'pin-cursor' : ''}`}>
        <svg
          ref={svgRef}
          viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
          className={`map-svg ${dragging ? 'is-dragging' : ''}`}
          onWheel={handleWheel}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerEnd}
          onPointerCancel={handlePointerEnd}
        >
          <defs>
            <radialGradient id="spaceBg" cx="50%" cy="50%" r="70%">
              <stop offset="0%" stopColor="#0E1B3B" />
              <stop offset="100%" stopColor="#040812" />
            </radialGradient>
            <radialGradient id="globeOcean" cx="38%" cy="35%" r="68%">
              <stop offset="0%" stopColor="#16427B" />
              <stop offset="65%" stopColor="#0B254B" />
              <stop offset="100%" stopColor="#051329" />
            </radialGradient>
            <filter id="empireGlow" x="-25%" y="-25%" width="150%" height="150%">
              <feGaussianBlur stdDeviation="2.6" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
            <filter id="atmoGlow" x="-20%" y="-20%" width="140%" height="140%">
              <feGaussianBlur stdDeviation="8" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          <rect width={WIDTH} height={HEIGHT} fill="url(#spaceBg)" />

          <g transform={isGlobe ? undefined : `translate(${flatTransform.x},${flatTransform.y}) scale(${flatTransform.k})`}>
            {isGlobe && spherePath && (
              <>
                <path
                  d={spherePath}
                  fill="none"
                  stroke="rgba(56, 189, 248, 0.42)"
                  strokeWidth={5}
                  filter="url(#atmoGlow)"
                />
                <path d={spherePath} fill="url(#globeOcean)" stroke="#38BDF8" strokeOpacity={0.55} strokeWidth={1.3} />
              </>
            )}

            {graticulePath && (
              <path
                d={graticulePath}
                fill="none"
                stroke="rgba(186, 230, 253, 0.14)"
                strokeWidth={0.6 * invZoom}
                pointerEvents="none"
              />
            )}

            {world?.features.map((f, idx) => {
              const d = pathGen(f as any);
              if (!d) return null;
              const code = f.properties.code;
              const isInsideModern = showModernOverlay && code && modernCodes.has(code);
              return (
                <path
                  key={`${code || 'c'}-${idx}`}
                  d={d}
                  fill={
                    isConquestFog
                      ? '#1F3966'
                      : isInsideModern
                      ? 'rgba(247, 196, 24, 0.52)'
                      : '#3A64A3'
                  }
                  stroke={isInsideModern ? '#F7C418' : isConquestFog ? '#527BB8' : '#89B4EE'}
                  strokeWidth={(isInsideModern ? 1.2 : 0.7) * invZoom}
                />
              );
            })}

            {conqueredEmpires?.map((ce) => {
              const d = pathGen(ce.geometry as any);
              if (!d) return null;
              return (
                <path
                  key={ce.id}
                  d={d}
                  fill={ce.color}
                  fillOpacity={0.62}
                  stroke="#FFF3B0"
                  strokeWidth={0.95 * invZoom}
                  filter="url(#empireGlow)"
                  pointerEvents="none"
                />
              );
            })}

            {!isConquestFog && empire?.geometry && (
              <path
                d={pathGen(empire.geometry as any) || ''}
                fill={fillColor}
                fillOpacity={showModernOverlay ? 0.36 : 0.72}
                stroke="#FFF7CC"
                strokeWidth={1.5 * invZoom}
                filter="url(#empireGlow)"
                pointerEvents="none"
              />
            )}

            {!isConquestFog && compareEmpire?.geometry && (
              <path
                d={pathGen(compareEmpire.geometry as any) || ''}
                fill="#06B6D4"
                fillOpacity={0.58}
                stroke="#A5F3FC"
                strokeWidth={1.5 * invZoom}
                strokeDasharray="4 2"
                filter="url(#empireGlow)"
                pointerEvents="none"
              />
            )}

            {pinLinePath && (
              <path
                d={pinLinePath}
                fill="none"
                stroke="#F7C418"
                strokeWidth={2.4 * invZoom}
                strokeDasharray="5 4"
                pointerEvents="none"
              />
            )}

            {capitalScreen && (
              <g transform={`translate(${capitalScreen.x},${capitalScreen.y})`} pointerEvents="none">
                <circle r={8} fill="rgba(247, 196, 24, 0.3)" />
                <circle r={4} fill="#F7C418" stroke="#080D1A" strokeWidth={1.4} />
                {!compact && (
                  <text
                    x={7}
                    y={4}
                    fill="#FFFBEB"
                    fontSize={11}
                    fontWeight={700}
                    style={{ paintOrder: 'stroke', stroke: '#070B16', strokeWidth: 3 }}
                  >
                    ★ {capitalScreen.name}
                  </text>
                )}
              </g>
            )}

            {droppedScreen && (
              <g transform={`translate(${droppedScreen.x},${droppedScreen.y})`} pointerEvents="none">
                <circle r={10} fill="rgba(56, 189, 248, 0.35)" />
                <circle r={5} fill="#38BDF8" stroke="#FFFFFF" strokeWidth={1.8} />
              </g>
            )}

            {targetScreen && (
              <g transform={`translate(${targetScreen.x},${targetScreen.y})`} pointerEvents="none">
                <circle r={11} fill="rgba(61, 214, 140, 0.35)" />
                <circle r={5.5} fill="#3DD68C" stroke="#FFFFFF" strokeWidth={1.8} />
              </g>
            )}

            {battleScreens.map(({ battle, x, y }) => {
              const isSelected = activeBattle?.name === battle.name;
              return (
                <g
                  key={battle.name}
                  transform={`translate(${x},${y})`}
                  style={{ cursor: 'pointer' }}
                  onPointerDown={(ev) => ev.stopPropagation()}
                  onClick={(ev) => {
                    ev.stopPropagation();
                    onSelectBattle?.(battle);
                  }}
                >
                  <circle
                    r={isSelected ? 15 : 11}
                    fill={isSelected ? 'rgba(239, 68, 68, 0.45)' : 'rgba(239, 68, 68, 0.28)'}
                  />
                  <circle
                    r={isSelected ? 6.5 : 5}
                    fill="#EF4444"
                    stroke="#FDE047"
                    strokeWidth={1.8}
                  />
                </g>
              );
            })}
          </g>
        </svg>
      </div>

      {showBattles && activeBattle && (
        <div className="battle-dock-callout">
          <div className="battle-dock-text">
            <strong>
              ⚔️ {activeBattle.name} <span>({activeBattle.year})</span>
            </strong>
            <p>{activeBattle.summary}</p>
          </div>
          {onSelectBattle && (
            <button
              type="button"
              className="battle-dock-close"
              onClick={() => onSelectBattle(null)}
              title="Close battle note"
            >
              ✕
            </button>
          )}
        </div>
      )}
    </div>
  );
};
