import React, { useId } from 'react';
import { DoorMaterial, DoorType } from '../types/spec';
import {
  getDoorMaterialVisualStyle,
  isBiPartSlidingType,
  isDoubleActionType,
  isDoubleLeafType,
  isSlidingType,
  isTelescopicSlidingType,
} from '../utils/scheduleHelpers';

interface DoorElevationPreviewProps {
  doorType: DoorType;
  doorMaterial: DoorMaterial;
  className?: string;
}

/**
 * Renders a crisp architectural front-elevation SVG illustration for any
 * Door Type × Construction Material combination (with zero hardware mounted).
 */
export const DoorElevationPreview: React.FC<DoorElevationPreviewProps> = ({
  doorType,
  doorMaterial,
  className = '',
}) => {
  const uid = useId().replace(/:/g, '');
  const mat = getDoorMaterialVisualStyle(doorMaterial);
  const isSliding = isSlidingType(doorType);
  const isBiPart = isBiPartSlidingType(doorType);
  const isTelescopic = isTelescopicSlidingType(doorType);
  const isDouble = isDoubleLeafType(doorType);
  const isDoubleAction = isDoubleActionType(doorType);
  const isOneAndHalf = doorType === 'Double (1,5)';

  // Proportional dimensions inside 180x160 SVG canvas
  const totalW = isTelescopic ? 108 : isOneAndHalf ? 98 : isDouble ? 116 : 66;
  const leafH = 120;
  const frameT = mat.isFrameless ? 0 : 6;
  const cx = isSliding && !isBiPart ? 82 : 90;
  const left = cx - totalW / 2;
  const right = cx + totalW / 2;
  const top = 20;
  const bottom = top + leafH;

  // Split position for double / bi-part / telescopic doors
  const primaryW = isOneAndHalf ? Math.round(totalW * 0.67) : totalW / 2;
  const splitX = left + primaryW;

  const renderLeafBody = (x: number, y: number, w: number, h: number) => {
    if (doorMaterial === 'Alu and glass') {
      const stile = Math.max(7, Math.min(11, w * 0.16));
      const bottomRail = 14;
      return (
        <g>
          <rect
            x={x}
            y={y}
            width={w}
            height={h}
            fill="#64748B"
            stroke="#1E293B"
            strokeWidth="1.2"
          />
          <rect
            x={x + stile}
            y={y + stile}
            width={Math.max(8, w - stile * 2)}
            height={h - stile - bottomRail}
            fill="#E0F2FE"
            stroke="#334155"
            strokeWidth="0.9"
          />
          <rect
            x={x + stile}
            y={y + stile}
            width={Math.max(8, w - stile * 2)}
            height={h - stile - bottomRail}
            fill={`url(#glassHatch-${uid})`}
          />
        </g>
      );
    }

    if (doorMaterial === 'Frameless Glass') {
      return (
        <g>
          <rect
            x={x}
            y={y}
            width={w}
            height={h}
            fill="#ECFEFF"
            fillOpacity="0.88"
            stroke="#0E7490"
            strokeWidth="1.2"
          />
          <rect
            x={x}
            y={y}
            width={w}
            height={h}
            fill={`url(#glassHatch-${uid})`}
          />
        </g>
      );
    }

    if (doorMaterial === 'UPVC') {
      const stile = Math.max(7, Math.min(11, w * 0.17));
      return (
        <g>
          <rect
            x={x}
            y={y}
            width={w}
            height={h}
            fill="#FFFFFF"
            stroke="#334155"
            strokeWidth="1.2"
          />
          <rect
            x={x + stile}
            y={y + stile}
            width={Math.max(8, w - stile * 2)}
            height={h * 0.45}
            fill="#E0F2FE"
            stroke="#64748B"
            strokeWidth="0.8"
          />
          <rect
            x={x + stile}
            y={y + stile}
            width={Math.max(8, w - stile * 2)}
            height={h * 0.45}
            fill={`url(#glassHatch-${uid})`}
          />
          <rect
            x={x + stile}
            y={y + stile + h * 0.45 + 6}
            width={Math.max(8, w - stile * 2)}
            height={h * 0.34}
            fill="#F1F5F9"
            stroke="#94A3B8"
            strokeWidth="0.8"
          />
        </g>
      );
    }

    // Timber, Fire, Acoustic
    return (
      <g>
        <rect
          x={x}
          y={y}
          width={w}
          height={h}
          fill={mat.leaf}
          stroke={mat.stroke}
          strokeWidth="1.2"
        />
        <rect
          x={x}
          y={y}
          width={w}
          height={h}
          fill={`url(#grain-${uid})`}
        />
        {mat.hasFireCore && (
          <rect
            x={x + 2}
            y={y + 2}
            width={w - 4}
            height={h - 4}
            fill="none"
            stroke="#B45309"
            strokeWidth="0.7"
            strokeDasharray="3 2"
            opacity="0.7"
          />
        )}
        {mat.hasAcousticSeal && (
          <>
            <rect
              x={x + 2}
              y={y + 2}
              width={w - 4}
              height={h - 4}
              fill="none"
              stroke="#334155"
              strokeWidth="0.9"
            />
            <rect x={x + 1} y={y + h - 4} width={w - 2} height={3} fill="#1E293B" />
          </>
        )}
      </g>
    );
  };

  const renderSlideArrow = (x: number, y: number, dir: 'left' | 'right', len = 24) => {
    const half = len / 2;
    const tipX = dir === 'right' ? x + half : x - half;
    const wingX = dir === 'right' ? tipX - 5 : tipX + 5;
    return (
      <g>
        <line
          x1={x - half}
          y1={y}
          x2={x + half}
          y2={y}
          stroke="#1D4ED8"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
        <polyline
          points={`${wingX},${y - 4} ${tipX},${y} ${wingX},${y + 4}`}
          fill="none"
          stroke="#1D4ED8"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </g>
    );
  };

  const renderDoubleActionIcon = (x: number, y: number) => (
    <g transform={`translate(${x}, ${y})`}>
      <line x1="-10" y1="0" x2="10" y2="0" stroke="#1D4ED8" strokeWidth="1.2" />
      <polyline
        points="-6,-3.5 -10,0 -6,3.5"
        fill="none"
        stroke="#1D4ED8"
        strokeWidth="1.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <polyline
        points="6,-3.5 10,0 6,3.5"
        fill="none"
        stroke="#1D4ED8"
        strokeWidth="1.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </g>
  );

  return (
    <svg
      viewBox="0 0 180 160"
      className={`w-full h-full select-none ${className}`}
      role="img"
      aria-label={`${doorType} ${doorMaterial} door preview`}
    >
      <defs>
        <pattern id={`grain-${uid}`} width="8" height="24" patternUnits="userSpaceOnUse">
          <line x1="2.5" y1="0" x2="2.5" y2="24" stroke={mat.grain} strokeWidth="0.6" opacity="0.5" />
          <line x1="6" y1="0" x2="6" y2="24" stroke={mat.grain} strokeWidth="0.4" opacity="0.35" />
        </pattern>
        <pattern
          id={`glassHatch-${uid}`}
          width="10"
          height="10"
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(45)"
        >
          <line x1="0" y1="0" x2="0" y2="10" stroke="#38BDF8" strokeWidth="0.8" opacity="0.45" />
        </pattern>
      </defs>

      {/* Finished Floor Line */}
      <line x1="12" y1={bottom} x2="168" y2={bottom} stroke="#94A3B8" strokeWidth="1.2" />

      {isSliding ? (
        <g>
          {/* Overhead Sliding Track Rail */}
          <rect
            x={isBiPart ? left - 18 : left - 6}
            y={top - 8}
            width={isBiPart ? totalW + 36 : totalW + 34}
            height={7}
            rx="1.5"
            fill="#CBD5E1"
            stroke="#334155"
            strokeWidth="1.1"
          />
          {isTelescopic && (
            <line
              x1={left - 4}
              y1={top - 4.5}
              x2={right + 26}
              y2={top - 4.5}
              stroke="#475569"
              strokeWidth="0.8"
            />
          )}

          {/* Side pocket / slide travel ghosted outline */}
          {!isBiPart && (
            <rect
              x={right + 2}
              y={top}
              width={24}
              height={leafH}
              fill="none"
              stroke="#CBD5E1"
              strokeWidth="1"
              strokeDasharray="3 2"
            />
          )}

          {/* Sliding Panel Configurations */}
          {isBiPart ? (
            <g>
              {renderLeafBody(left, top, primaryW, leafH)}
              {renderLeafBody(splitX, top, totalW - primaryW, leafH)}
              <line x1={splitX} y1={top} x2={splitX} y2={bottom} stroke="#1E293B" strokeWidth="1.3" />
              {renderSlideArrow(left + primaryW / 2, top + leafH / 2, 'left', 22)}
              {renderSlideArrow(splitX + (totalW - primaryW) / 2, top + leafH / 2, 'right', 22)}
            </g>
          ) : isTelescopic ? (
            <g>
              {/* Trailing panel + Overlapping leading panel */}
              {renderLeafBody(left, top, totalW * 0.54, leafH)}
              {renderLeafBody(left + totalW * 0.44, top + 1, totalW * 0.56, leafH - 1)}
              {/* Interlock line */}
              <line
                x1={left + totalW * 0.44}
                y1={top}
                x2={left + totalW * 0.44}
                y2={bottom}
                stroke="#1E293B"
                strokeWidth="1.2"
              />
              {renderSlideArrow(left + totalW * 0.24, top + leafH * 0.46, 'right', 20)}
              {renderSlideArrow(left + totalW * 0.72, top + leafH * 0.54, 'right', 22)}
            </g>
          ) : (
            <g>
              {renderLeafBody(left, top, totalW, leafH)}
              {renderSlideArrow(cx, top + leafH / 2, 'right', 26)}
            </g>
          )}
        </g>
      ) : (
        <g>
          {/* Outer Frame (omitted for Frameless Glass) */}
          {!mat.isFrameless ? (
            <rect
              x={left - frameT}
              y={top - frameT}
              width={totalW + frameT * 2}
              height={leafH + frameT}
              fill={mat.frame}
              stroke={mat.frameStroke}
              strokeWidth="1.2"
            />
          ) : (
            <line
              x1={left - 4}
              y1={top - 1}
              x2={right + 4}
              y2={top - 1}
              stroke="#475569"
              strokeWidth="2"
            />
          )}

          {/* Swing Leaves */}
          {isDouble ? (
            <g>
              {renderLeafBody(left, top, primaryW, leafH)}
              {renderLeafBody(splitX, top, totalW - primaryW, leafH)}
              <line x1={splitX} y1={top} x2={splitX} y2={bottom} stroke="#1E293B" strokeWidth="1.3" />
              <polyline
                points={`${left},${top} ${splitX},${top + leafH / 2} ${left},${bottom}`}
                fill="none"
                stroke="#64748B"
                strokeWidth="0.85"
                strokeDasharray="3 3"
              />
              <polyline
                points={`${right},${top} ${splitX},${top + leafH / 2} ${right},${bottom}`}
                fill="none"
                stroke="#64748B"
                strokeWidth="0.85"
                strokeDasharray="3 3"
              />
              {isDoubleAction && (
                <>
                  {renderDoubleActionIcon(left + primaryW / 2, bottom + 11)}
                  {renderDoubleActionIcon(splitX + (totalW - primaryW) / 2, bottom + 11)}
                </>
              )}
            </g>
          ) : (
            <g>
              {renderLeafBody(left, top, totalW, leafH)}
              <polyline
                points={`${left},${top} ${right},${top + leafH / 2} ${left},${bottom}`}
                fill="none"
                stroke="#64748B"
                strokeWidth="0.85"
                strokeDasharray="3 3"
              />
              {isDoubleAction && renderDoubleActionIcon(cx, bottom + 11)}
            </g>
          )}
        </g>
      )}
    </svg>
  );
};
