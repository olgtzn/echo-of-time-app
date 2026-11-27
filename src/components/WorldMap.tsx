import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  geoOrthographic,
  geoNaturalEarth1,
  geoPath,
  geoGraticule10,
  geoDistance,
} from 'd3-geo';
import { ZoomIn, ZoomOut, Maximize2, Flag, Globe2, Map as MapIcon } from 'lucide-react';
import { Empire, WorldGeoJSON } from '../types';

interface Props {
  world: WorldGeoJSON | null;
  empire: Empire | null;
  compareEmpire?: Empire | null;
  conqueredEmpires?: Empire[]; // For Fog-of-War Conquest Globe!
  showModernOverlay?: boolean;
  onToggleModernOverlay?: () => void;
  showCapitalPin?: boolean;
  mysteryMode?: boolean;
  compact?: boolean;
  pinDropMode?: boolean;
  droppedPin?: [number, number] | null;
  targetPin?: [number, number] | null;
  onDropPin?: (coords: [number, number]) => void;
}

const WIDTH = 960;
const HEIGHT = 500;

export const WorldMap: React.FC<Props> = ({
  world,
  empire,
  compareEmpire = null,
  conqueredEmpires,
  showModernOverlay = false,
  onToggleModernOverlay,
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

  // 3D Globe rotation [yaw, pitch] & zoom factor
  const [rotation, setRotation] = useState<[number, number]>([-28, -36]);
  const [globeZoom, setGlobeZoom] = useState(1.12);

  // 2D flat map pan/zoom
  const [flatTransform, setFlatTransform] = useState({ x: 0, y: 0, k: 1 });

  const [dragging, setDragging] = useState(false);
  const movedRef = useRef(false);
  const dragStart = useRef({ x: 0, y: 0, r0: 0, r1: 0, tx: 0, ty: 0 });
  const animRef = useRef<number | null>(null);
  const [hoveredCountry, setHoveredCountry] = useState<string | null>(null);

  // Smoothly spin 3D globe toward active empire
  const focusEmpire = () => {
    if (!empire) return;
    const targetLon = empire.capitalCoords?.[0] ?? (empire.bbox[0] + empire.bbox[2]) / 2;
    const targetLat = empire.capitalCoords?.[1] ?? (empire.bbox[1] + empire.bbox[3]) / 2;
    const goalYaw = -targetLon;
    const goalPitch = -Math.max(-55, Math.min(55, targetLat * 0.85));

    const spanLon = Math.abs(empire.bbox[2] - empire.bbox[0]);
    const goalZoom = compareEmpire
      ? 0.96
      : spanLon > 140
      ? 0.96
      : spanLon > 75
      ? 1.12
      : spanLon > 35
      ? 1.38
      : 1.72;

    if (animRef.current) cancelAnimationFrame(animRef.current);
    const startYaw = rotation[0];
    const startPitch = rotation[1];
    const startZoom = globeZoom;

    // Shortest angular delta for yaw
    let dYaw = ((goalYaw - startYaw + 540) % 360) - 180;
    const dPitch = goalPitch - startPitch;
    const startTime = performance.now();
    const duration = 520;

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

  const graticuleGeo = useMemo(() => geoGraticule10(), []);

  const projection = useMemo(() => {
    if (isGlobe) {
      return geoOrthographic()
        .scale(215 * globeZoom)
        .translate([WIDTH / 2, HEIGHT / 2])
        .rotate([rotation[0], rotation[1], 0])
        .clipAngle(90);
    }
    return geoNaturalEarth1()
      .scale(172)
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
      setGlobeZoom((z) => Math.min(4.2, Math.max(0.75, z * factor)));
    } else {
      setFlatTransform((prev) => {
        const nextK = Math.min(7, Math.max(1, prev.k * factor));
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

  const handlePointerDown = (e: React.PointerEvent) => {
    if (animRef.current) cancelAnimationFrame(animRef.current);
    setDragging(true);
    movedRef.current = false;
    dragStart.current = {
      x: e.clientX,
      y: e.clientY,
      r0: rotation[0],
      r1: rotation[1],
      tx: flatTransform.x,
      ty: flatTransform.y,
    };
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!dragging || !svgRef.current) return;
    const dx = e.clientX - dragStart.current.x;
    const dy = e.clientY - dragStart.current.y;
    if (Math.hypot(dx, dy) > 4) movedRef.current = true;

    if (isGlobe) {
      const sens = 0.36 / Math.sqrt(globeZoom);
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
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    const wasTap = !movedRef.current;
    setDragging(false);

    if (wasTap && pinDropMode && onDropPin && svgRef.current && projection.invert) {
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
    }
  };

  const fillColor = mysteryMode ? '#F7C418' : empire?.color || '#F7C418';
  const isConquestFog = Boolean(conqueredEmpires);

  return (
    <div className={`map-wrapper ${compact ? 'map-compact' : ''} ${pinDropMode ? 'pin-cursor' : ''}`}>
      <svg
        ref={svgRef}
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        className={`map-svg ${dragging ? 'is-dragging' : ''}`}
        onWheel={handleWheel}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={() => setDragging(false)}
      >
        <defs>
          <radialGradient id="spaceBg" cx="50%" cy="50%" r="70%">
            <stop offset="0%" stopColor="#0D1834" />
            <stop offset="100%" stopColor="#040711" />
          </radialGradient>
          <radialGradient id="globeOcean" cx="38%" cy="35%" r="68%">
            <stop offset="0%" stopColor="#1B3B6F" />
            <stop offset="65%" stopColor="#0E2248" />
            <stop offset="100%" stopColor="#07132B" />
          </radialGradient>
          <filter id="empireGlow" x="-25%" y="-25%" width="150%" height="150%">
            <feGaussianBlur stdDeviation="3.2" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
          <filter id="atmoGlow" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="9" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* Space backdrop */}
        <rect width={WIDTH} height={HEIGHT} fill="url(#spaceBg)" />

        <g transform={isGlobe ? undefined : `translate(${flatTransform.x},${flatTransform.y}) scale(${flatTransform.k})`}>
          {/* Globe Ocean Sphere + Atmospheric Rim */}
          {isGlobe && spherePath && (
            <>
              <path
                d={spherePath}
                fill="none"
                stroke="rgba(56, 189, 248, 0.35)"
                strokeWidth={5}
                filter="url(#atmoGlow)"
              />
              <path d={spherePath} fill="url(#globeOcean)" stroke="#38BDF8" strokeOpacity={0.45} strokeWidth={1.2} />
            </>
          )}

          {/* Graticule Lat/Lon Lines */}
          {graticulePath && (
            <path
              d={graticulePath}
              fill="none"
              stroke="rgba(148, 163, 184, 0.13)"
              strokeWidth={0.6}
              pointerEvents="none"
            />
          )}

          {/* World Countries Base Layer */}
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
                    ? '#131B2E'
                    : isInsideModern
                    ? 'rgba(247, 196, 24, 0.38)'
                    : '#223357'
                }
                stroke={isInsideModern ? '#F7C418' : '#364F80'}
                strokeWidth={isInsideModern ? 1.05 : 0.55}
                onMouseEnter={() => !mysteryMode && !pinDropMode && setHoveredCountry(f.properties.name)}
                onMouseLeave={() => setHoveredCountry(null)}
              />
            );
          })}

          {/* Conquest Fog-of-War: Render all conquered empires */}
          {conqueredEmpires?.map((ce) => {
            const d = pathGen(ce.geometry as any);
            if (!d) return null;
            return (
              <path
                key={ce.id}
                d={d}
                fill={ce.color}
                fillOpacity={0.55}
                stroke="#FFF3B0"
                strokeWidth={0.9}
                filter="url(#empireGlow)"
                pointerEvents="none"
              />
            );
          })}

          {/* Primary Selected Empire */}
          {!isConquestFog && empire?.geometry && (
            <path
              d={pathGen(empire.geometry as any) || ''}
              fill={fillColor}
              fillOpacity={showModernOverlay ? 0.34 : 0.68}
              stroke="#FFF7CC"
              strokeWidth={1.45}
              filter="url(#empireGlow)"
              pointerEvents="none"
            />
          )}

          {/* Secondary Comparison Empire */}
          {!isConquestFog && compareEmpire?.geometry && (
            <path
              d={pathGen(compareEmpire.geometry as any) || ''}
              fill="#06B6D4"
              fillOpacity={0.55}
              stroke="#A5F3FC"
              strokeWidth={1.45}
              strokeDasharray="4 2"
              filter="url(#empireGlow)"
              pointerEvents="none"
            />
          )}

          {/* Geodesic Distance Line in Pin Drop Game */}
          {pinLinePath && (
            <path
              d={pinLinePath}
              fill="none"
              stroke="#F7C418"
              strokeWidth={2.2}
              strokeDasharray="5 4"
              pointerEvents="none"
            />
          )}

          {/* Capital Gold Star Pin */}
          {capitalScreen && (
            <g transform={`translate(${capitalScreen.x},${capitalScreen.y})`} pointerEvents="none">
              <circle r={9} fill="rgba(247, 196, 24, 0.28)" />
              <circle r={4.2} fill="#F7C418" stroke="#080D1A" strokeWidth={1.4} />
              <text
                x={8}
                y={4}
                fill="#FFFBEB"
                fontSize={11.5}
                fontWeight={700}
                style={{ paintOrder: 'stroke', stroke: '#070B16', strokeWidth: 3.2 }}
              >
                ★ {capitalScreen.name}
              </text>
            </g>
          )}

          {/* Pin Drop Player Guess Pin */}
          {droppedScreen && (
            <g transform={`translate(${droppedScreen.x},${droppedScreen.y})`} pointerEvents="none">
              <circle r={10} fill="rgba(56, 189, 248, 0.3)" />
              <circle r={5} fill="#38BDF8" stroke="#FFFFFF" strokeWidth={1.8} />
              <text
                x={8}
                y={-6}
                fill="#E0F2FE"
                fontSize={11}
                fontWeight={800}
                style={{ paintOrder: 'stroke', stroke: '#070B16', strokeWidth: 3 }}
              >
                📍 Your Pin
              </text>
            </g>
          )}

          {/* Pin Drop True Target Star */}
          {targetScreen && (
            <g transform={`translate(${targetScreen.x},${targetScreen.y})`} pointerEvents="none">
              <circle r={11} fill="rgba(61, 214, 140, 0.32)" />
              <circle r={5.5} fill="#3DD68C" stroke="#FFFFFF" strokeWidth={1.8} />
              <text
                x={8}
                y={14}
                fill="#DCFCE7"
                fontSize={11.5}
                fontWeight={800}
                style={{ paintOrder: 'stroke', stroke: '#070B16', strokeWidth: 3 }}
              >
                ★ Exact Capital
              </text>
            </g>
          )}
        </g>
      </svg>

      {/* Top-left Status Pill */}
      {!mysteryMode && !pinDropMode && !isConquestFog && empire && (
        <div className="map-badge-top">
          <span className="map-year-pill">{empire.peakYearLabel}</span>
          <span className="map-empire-label">{empire.name}</span>
          {compareEmpire && (
            <span className="compare-vs-pill">vs. {compareEmpire.name}</span>
          )}
        </div>
      )}

      {mysteryMode && (
        <div className="map-badge-top mystery">
          <span className="map-year-pill">MYSTERY EMPIRE</span>
          <span className="map-empire-label">Spin the 3D Globe & Guess!</span>
        </div>
      )}

      {pinDropMode && (
        <div className="map-badge-top pindrop">
          <span className="map-year-pill">📍 PIN DROP</span>
          <span className="map-empire-label">Spin the Globe & Tap to Drop Your Pin!</span>
        </div>
      )}

      {isConquestFog && (
        <div className="map-badge-top">
          <span className="map-year-pill">WORLD CONQUEST</span>
          <span className="map-empire-label">
            {conqueredEmpires?.length || 0} Empires Illuminated — Drag to Spin 360°
          </span>
        </div>
      )}

      {hoveredCountry && !mysteryMode && !pinDropMode && (
        <div className="map-country-tooltip">🌍 Modern Country: {hoveredCountry}</div>
      )}

      {/* Bottom-right Controls */}
      <div className="map-controls">
        <button
          type="button"
          className={`map-ctrl-btn wide mode-switch ${isGlobe ? 'globe-on' : ''}`}
          onClick={() => setIsGlobe((g) => !g)}
          title="Switch between 360° 3D Globe and 2D Flat Map"
        >
          {isGlobe ? <MapIcon size={14} /> : <Globe2 size={14} />}
          <span>{isGlobe ? '2D Map' : '3D Globe'}</span>
        </button>

        {onToggleModernOverlay && !mysteryMode && !pinDropMode && !isConquestFog && (
          <button
            type="button"
            className={`map-ctrl-btn wide today-btn ${showModernOverlay ? 'active' : ''}`}
            onClick={onToggleModernOverlay}
          >
            <Flag size={14} />
            <span>{showModernOverlay ? 'Hide Today' : `Today (${empire?.modernCountries.length || 0})`}</span>
          </button>
        )}

        <button type="button" className="map-ctrl-btn" onClick={() => zoomBy(1.28)} title="Zoom in">
          <ZoomIn size={15} />
        </button>
        <button type="button" className="map-ctrl-btn" onClick={() => zoomBy(0.78)} title="Zoom out">
          <ZoomOut size={15} />
        </button>
        {!pinDropMode && (
          <button type="button" className="map-ctrl-btn" onClick={focusEmpire} title="Center on Empire">
            <Maximize2 size={15} />
          </button>
        )}
      </div>
    </div>
  );
};
