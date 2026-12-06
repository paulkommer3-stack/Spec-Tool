import React, { useId } from 'react';
import { HardwareVisualType } from '../types/spec';

interface ProductTypeImageProps {
  visualType: HardwareVisualType;
  customImageUrl?: string;
  label?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl' | 'fill';
  className?: string;
}

const PRODUCT_TYPE_CAPTION: Record<HardwareVisualType, string> = {
  'butt-hinge': 'Butt Hinge',
  'concealed-hinge': 'Concealed Hinge',
  'pivot-set': 'Pivot Set',
  'mortise-lock': 'Mortise Sashlock',
  deadbolt: 'Mortise Deadlock',
  'euro-cylinder': 'Profile Cylinder',
  thumbturn: 'Thumbturn & Release',
  'flush-bolt': 'Flush Bolt',
  'sliding-hook-lock': 'Sliding Hook Lock',
  'lever-on-rose': 'Lever on Rose',
  'lever-on-plate': 'Lever on Plate',
  'straight-pull': 'Straight Pull Handle',
  'cranked-pull': 'Cranked Pull Handle',
  'flush-pull': 'Flush Pull Handle',
  'pull-on-plate': 'Pull Handle on Plate',
  'overhead-closer': 'Overhead Closer',
  'concealed-closer': 'Concealed Closer',
  'floor-spring': 'Floor Spring',
  'sliding-track-manual': 'Manual Sliding Track System',
  'sliding-operator-auto': 'Automatic Sliding Operator',
  'sliding-track-telescopic': 'Telescopic Sliding Track System',
  'sliding-sensor': 'Sliding Activation Sensor',
  'sliding-program-switch': 'Sliding Program Switch',
  'panic-bar': 'Panic Exit Bar',
  'panic-pad': 'Panic Push Pad',
  kickplate: 'Kickplate',
  'push-plate': 'Push Plate',
  'vision-frame': 'Vision Panel',
  'drop-seal': 'Drop-Down Seal',
  'door-stop': 'Door Stop',
  'electric-strike': 'Electric Strike',
  maglock: 'Electromagnetic Lock',
  'card-reader': 'Card Reader',
};

export const ProductTypeImage: React.FC<ProductTypeImageProps> = ({
  visualType,
  customImageUrl,
  label,
  size = 'md',
  className = '',
}) => {
  const uid = useId().replace(/:/g, '');
  const gradId = `metalGrad-${uid}`;

  const dim =
    size === 'sm'
      ? 'w-10 h-10'
      : size === 'lg'
      ? 'w-16 h-16'
      : size === 'xl'
      ? 'w-28 h-28'
      : size === 'fill'
      ? 'w-full h-full'
      : 'w-12 h-12';

  return (
    <div
      className={`relative shrink-0 rounded-lg border border-slate-200 bg-slate-50 flex items-center justify-center overflow-hidden ${dim} ${className}`}
      title={label || PRODUCT_TYPE_CAPTION[visualType]}
    >
      {customImageUrl ? (
        <img
          src={customImageUrl}
          alt={label || PRODUCT_TYPE_CAPTION[visualType]}
          className="w-full h-full object-contain p-1"
        />
      ) : (
        <svg
          viewBox="0 0 64 64"
          className="w-full h-full"
          role="img"
          aria-label={label || PRODUCT_TYPE_CAPTION[visualType]}
        >
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#F1F5F9" />
            <stop offset="50%" stopColor="#CBD5E1" />
            <stop offset="100%" stopColor="#94A3B8" />
          </linearGradient>
        </defs>

        {/* Subtle technical blueprint corner ticks */}
        <path
          d="M 4 8 L 4 4 L 8 4 M 56 4 L 60 4 L 60 8 M 4 56 L 4 60 L 8 60 M 56 60 L 60 60 L 60 56"
          fill="none"
          stroke="#CBD5E1"
          strokeWidth="1"
        />

        {/* Lever on Rose */}
        {visualType === 'lever-on-rose' && (
          <g stroke="#334155" strokeWidth="1.4" strokeLinejoin="round">
            <circle cx="19" cy="32" r="9.5" fill={`url(#${gradId})`} />
            <circle cx="19" cy="32" r="4.5" fill="#94A3B8" />
            <path
              d="M 19 29 L 48 29 C 51 29 53 31 53 34 L 53 37.5 L 48.5 37.5 L 48.5 34.5 C 48.5 33.8 47.8 33.5 47 33.5 L 19 33.5 Z"
              fill={`url(#${gradId})`}
            />
          </g>
        )}

        {/* Lever on Plate */}
        {visualType === 'lever-on-plate' && (
          <g stroke="#334155" strokeWidth="1.4" strokeLinejoin="round">
            <rect x="13" y="10" width="16" height="44" rx="2.5" fill={`url(#${gradId})`} />
            <circle cx="21" cy="14.5" r="1.2" fill="#475569" stroke="none" />
            <circle cx="21" cy="49.5" r="1.2" fill="#475569" stroke="none" />
            {/* Keyhole cut-out */}
            <path
              d="M 21 37 A 2.2 2.2 0 1 1 19.3 40.5 L 19.3 44.5 L 22.7 44.5 L 22.7 40.5 A 2.2 2.2 0 0 1 21 37 Z"
              fill="#334155"
              stroke="none"
            />
            <circle cx="21" cy="25" r="4" fill="#94A3B8" />
            <path
              d="M 21 22.8 L 49 22.8 C 51.8 22.8 53 24.4 53 27 L 53 29.5 L 49 29.5 L 49 27.5 C 49 26.8 48.5 26.5 47.5 26.5 L 21 26.5 Z"
              fill={`url(#${gradId})`}
            />
          </g>
        )}

        {/* Straight Pull Handle */}
        {visualType === 'straight-pull' && (
          <g stroke="#334155" strokeWidth="1.4" strokeLinejoin="round">
            {/* Door edge reference line */}
            <line x1="18" y1="10" x2="18" y2="54" stroke="#CBD5E1" strokeDasharray="2 2" />
            {/* Perpendicular standoffs */}
            <rect x="20" y="17" width="14" height="4.5" rx="1" fill="#94A3B8" />
            <rect x="20" y="42.5" width="14" height="4.5" rx="1" fill="#94A3B8" />
            <circle cx="19" cy="19.25" r="2.8" fill="#64748B" />
            <circle cx="19" cy="44.75" r="2.8" fill="#64748B" />
            {/* Vertical straight bar */}
            <rect x="34" y="10" width="7" height="44" rx="2.5" fill={`url(#${gradId})`} />
          </g>
        )}

        {/* Cranked Pull Handle */}
        {visualType === 'cranked-pull' && (
          <g stroke="#334155" strokeWidth="1.4" strokeLinejoin="round">
            {/* Door edge reference */}
            <line x1="16" y1="10" x2="16" y2="54" stroke="#CBD5E1" strokeDasharray="2 2" />
            {/* Mounting bases */}
            <circle cx="18" cy="18" r="3.2" fill="#64748B" />
            <circle cx="18" cy="46" r="3.2" fill="#64748B" />
            {/* Angled / cranked arms sweeping outward to grip bar */}
            <path
              d="M 20 18 L 32 13 L 38 13 L 38 18 L 32 18 L 20 21 Z"
              fill="#94A3B8"
            />
            <path
              d="M 20 46 L 32 51 L 38 51 L 38 46 L 32 46 L 20 43 Z"
              fill="#94A3B8"
            />
            {/* Offset vertical grip bar */}
            <rect x="37" y="10" width="7" height="44" rx="3" fill={`url(#${gradId})`} />
          </g>
        )}

        {/* Flush Pull Handle */}
        {visualType === 'flush-pull' && (
          <g stroke="#334155" strokeWidth="1.4" strokeLinejoin="round">
            {/* Outer flush bezel */}
            <rect x="20" y="10" width="24" height="44" rx="3" fill={`url(#${gradId})`} />
            {/* Recessed finger pocket */}
            <rect x="25" y="16" width="14" height="32" rx="2" fill="#475569" />
            {/* Inner depth highlight lip */}
            <rect x="27" y="18" width="10" height="28" rx="1.5" fill="#1E293B" stroke="none" />
            <line x1="28" y1="18" x2="28" y2="46" stroke="#94A3B8" strokeWidth="1.2" />
            <circle cx="32" cy="13" r="1" fill="#475569" stroke="none" />
            <circle cx="32" cy="51" r="1" fill="#475569" stroke="none" />
          </g>
        )}

        {/* Pull Handle on Plate */}
        {visualType === 'pull-on-plate' && (
          <g stroke="#334155" strokeWidth="1.4" strokeLinejoin="round">
            {/* Full vertical backplate */}
            <rect x="17" y="9" width="22" height="46" rx="2" fill={`url(#${gradId})`} />
            <circle cx="21" cy="13" r="1.1" fill="#475569" stroke="none" />
            <circle cx="35" cy="13" r="1.1" fill="#475569" stroke="none" />
            <circle cx="21" cy="51" r="1.1" fill="#475569" stroke="none" />
            <circle cx="35" cy="51" r="1.1" fill="#475569" stroke="none" />
            {/* Mounted pull handle loop on plate */}
            <line x1="28" y1="20" x2="40" y2="20" strokeWidth="3.2" strokeLinecap="round" />
            <line x1="28" y1="44" x2="40" y2="44" strokeWidth="3.2" strokeLinecap="round" />
            <path
              d="M 40 16 L 44 16 C 47 16 48 18 48 21 L 48 43 C 48 46 47 48 44 48 L 40 48"
              fill="none"
              stroke="#334155"
              strokeWidth="5.2"
              strokeLinecap="round"
            />
            <path
              d="M 40 16 L 44 16 C 47 16 48 18 48 21 L 48 43 C 48 46 47 48 44 48 L 40 48"
              fill="none"
              stroke="#E2E8F0"
              strokeWidth="2.5"
              strokeLinecap="round"
            />
          </g>
        )}

        {/* Butt Hinge */}
        {visualType === 'butt-hinge' && (
          <g stroke="#334155" strokeWidth="1.4" strokeLinejoin="round">
            <rect x="12" y="13" width="16" height="38" rx="1.5" fill={`url(#${gradId})`} />
            <rect x="36" y="13" width="16" height="38" rx="1.5" fill={`url(#${gradId})`} />
            <rect x="29" y="10" width="6" height="44" rx="2" fill="#94A3B8" />
            <line x1="29" y1="19" x2="35" y2="19" />
            <line x1="29" y1="28" x2="35" y2="28" />
            <line x1="29" y1="36" x2="35" y2="36" />
            <line x1="29" y1="45" x2="35" y2="45" />
            <circle cx="20" cy="20" r="2" fill="#FFFFFF" />
            <circle cx="20" cy="32" r="2" fill="#FFFFFF" />
            <circle cx="20" cy="44" r="2" fill="#FFFFFF" />
            <circle cx="44" cy="20" r="2" fill="#FFFFFF" />
            <circle cx="44" cy="32" r="2" fill="#FFFFFF" />
            <circle cx="44" cy="44" r="2" fill="#FFFFFF" />
          </g>
        )}

        {/* Concealed Hinge */}
        {visualType === 'concealed-hinge' && (
          <g stroke="#334155" strokeWidth="1.4" strokeLinejoin="round">
            <rect x="11" y="14" width="11" height="36" rx="2" fill={`url(#${gradId})`} />
            <rect x="42" y="14" width="11" height="36" rx="2" fill={`url(#${gradId})`} />
            <path d="M 22 22 L 42 36" stroke="#475569" strokeWidth="3.5" strokeLinecap="round" />
            <path d="M 22 42 L 42 28" stroke="#64748B" strokeWidth="3.5" strokeLinecap="round" />
            <circle cx="16.5" cy="19" r="1.5" fill="#FFFFFF" />
            <circle cx="16.5" cy="45" r="1.5" fill="#FFFFFF" />
            <circle cx="47.5" cy="19" r="1.5" fill="#FFFFFF" />
            <circle cx="47.5" cy="45" r="1.5" fill="#FFFFFF" />
          </g>
        )}

        {/* Pivot Set */}
        {visualType === 'pivot-set' && (
          <g stroke="#334155" strokeWidth="1.4" strokeLinejoin="round">
            {/* Top pivot leaf & pin */}
            <rect x="14" y="12" width="36" height="8" rx="1.5" fill={`url(#${gradId})`} />
            <rect x="14" y="22" width="24" height="7" rx="1.5" fill="#94A3B8" />
            {/* Bottom pivot leaf & bearing */}
            <rect x="14" y="36" width="24" height="7" rx="1.5" fill="#94A3B8" />
            <rect x="14" y="45" width="36" height="8" rx="1.5" fill={`url(#${gradId})`} />
            {/* Vertical pivot axis */}
            <line x1="22" y1="10" x2="22" y2="54" stroke="#1D4ED8" strokeWidth="1.4" strokeDasharray="3 2" />
            <circle cx="22" cy="21" r="2.2" fill="#475569" />
            <circle cx="22" cy="44" r="2.2" fill="#475569" />
          </g>
        )}

        {/* Mortise Sashlock */}
        {visualType === 'mortise-lock' && (
          <g stroke="#334155" strokeWidth="1.4" strokeLinejoin="round">
            <rect x="14" y="10" width="6" height="44" rx="1" fill="#94A3B8" />
            <rect x="20" y="15" width="28" height="34" rx="1.5" fill={`url(#${gradId})`} />
            <polygon points="8,20 14,20 14,27 8,25" fill="#64748B" />
            <rect x="9" y="34" width="5" height="9" fill="#64748B" />
            <rect x="31" y="21" width="6" height="6" rx="1" fill="#FFFFFF" />
            <path d="M 34 32 A 3 3 0 1 1 31.5 36.8 L 31.5 42 L 36.5 42 L 36.5 36.8 A 3 3 0 0 1 34 32 Z" fill="#FFFFFF" />
          </g>
        )}

        {/* Mortise Deadlock */}
        {visualType === 'deadbolt' && (
          <g stroke="#334155" strokeWidth="1.4" strokeLinejoin="round">
            <rect x="15" y="14" width="6" height="36" rx="1" fill="#94A3B8" />
            <rect x="21" y="18" width="24" height="28" rx="1.5" fill={`url(#${gradId})`} />
            <rect x="7" y="27" width="8" height="10" rx="1" fill="#475569" />
            <circle cx="33" cy="32" r="6" fill="#FFFFFF" />
            <rect x="31.5" y="28" width="3" height="8" rx="1" fill="#334155" />
          </g>
        )}

        {/* Profile Cylinder */}
        {visualType === 'euro-cylinder' && (
          <g stroke="#334155" strokeWidth="1.4" strokeLinejoin="round">
            {/* Cylinder barrel side profile */}
            <rect x="12" y="21" width="40" height="12" rx="6" fill={`url(#${gradId})`} />
            <rect x="25" y="24" width="14" height="18" rx="2" fill="#94A3B8" />
            {/* Black rotating cam */}
            <rect x="29" y="29" width="6" height="14" rx="1.5" fill="#1E293B" />
            <circle cx="32" cy="27" r="2" fill="#FFFFFF" />
            <line x1="12" y1="27" x2="18" y2="27" stroke="#475569" />
            <line x1="46" y1="27" x2="52" y2="27" stroke="#475569" />
          </g>
        )}

        {/* Thumbturn & Release */}
        {visualType === 'thumbturn' && (
          <g stroke="#334155" strokeWidth="1.4" strokeLinejoin="round">
            {/* Internal thumbturn rose */}
            <circle cx="22" cy="32" r="10" fill={`url(#${gradId})`} />
            <rect x="19.5" y="24" width="5" height="16" rx="2.5" fill="#64748B" />
            {/* External emergency coin-release rose */}
            <circle cx="44" cy="32" r="9" fill={`url(#${gradId})`} />
            <line x1="40" y1="32" x2="48" y2="32" stroke="#1E293B" strokeWidth="2.2" />
            <circle cx="44" cy="26" r="1.5" fill="#EF4444" stroke="none" />
          </g>
        )}

        {/* Flush Bolt */}
        {visualType === 'flush-bolt' && (
          <g stroke="#334155" strokeWidth="1.4" strokeLinejoin="round">
            {/* Projecting shoot bolt pin */}
            <rect x="29" y="8" width="6" height="11" rx="1" fill="#64748B" />
            {/* Slim recessed faceplate */}
            <rect x="24" y="19" width="16" height="36" rx="1.5" fill={`url(#${gradId})`} />
            {/* Finger slide recess */}
            <rect x="28" y="25" width="8" height="22" rx="1.5" fill="#475569" />
            <rect x="29" y="34" width="6" height="7" rx="1" fill="#E2E8F0" />
          </g>
        )}

        {/* Overhead Closer */}
        {visualType === 'overhead-closer' && (
          <g stroke="#334155" strokeWidth="1.4" strokeLinejoin="round">
            <rect x="11" y="15" width="42" height="5" rx="1" fill="#94A3B8" />
            <rect x="13" y="33" width="34" height="13" rx="2" fill={`url(#${gradId})`} />
            <line x1="28" y1="33" x2="45" y2="19" stroke="#334155" strokeWidth="2.8" strokeLinecap="round" />
            <circle cx="28" cy="37" r="2.2" fill="#475569" />
          </g>
        )}

        {/* Concealed Closer */}
        {visualType === 'concealed-closer' && (
          <g stroke="#334155" strokeWidth="1.4" strokeLinejoin="round">
            <rect x="10" y="26" width="44" height="10" rx="1.5" fill={`url(#${gradId})`} strokeDasharray="3 1.5" />
            <rect x="15" y="16" width="34" height="4" rx="1" fill="#94A3B8" />
            <line x1="32" y1="26" x2="42" y2="20" stroke="#475569" strokeWidth="2.2" />
          </g>
        )}

        {/* Floor Spring */}
        {visualType === 'floor-spring' && (
          <g stroke="#334155" strokeWidth="1.4" strokeLinejoin="round">
            {/* Recessed floor box outline */}
            <rect x="10" y="21" width="44" height="24" rx="2" fill="#E2E8F0" strokeDasharray="3 2" />
            {/* Stainless cover plate */}
            <rect x="13" y="24" width="38" height="18" rx="1.5" fill={`url(#${gradId})`} />
            {/* Spindle */}
            <circle cx="23" cy="33" r="4.5" fill="#475569" />
            <rect x="21.5" y="31.5" width="3" height="3" fill="#FFFFFF" stroke="none" />
            <circle cx="46" cy="28" r="1.2" fill="#475569" stroke="none" />
            <circle cx="46" cy="38" r="1.2" fill="#475569" stroke="none" />
          </g>
        )}

        {/* Panic Exit Bar */}
        {visualType === 'panic-bar' && (
          <g stroke="#334155" strokeWidth="1.4" strokeLinejoin="round">
            <rect x="10" y="23" width="8" height="18" rx="1.5" fill="#475569" />
            <rect x="46" y="25" width="8" height="14" rx="1.5" fill="#475569" />
            <rect x="18" y="27" width="28" height="10" rx="1.5" fill={`url(#${gradId})`} />
            <rect x="22" y="29.5" width="20" height="5" rx="1" fill="#16A34A" stroke="none" opacity="0.85" />
          </g>
        )}

        {/* Panic Push Pad */}
        {visualType === 'panic-pad' && (
          <g stroke="#334155" strokeWidth="1.4" strokeLinejoin="round">
            <rect x="14" y="18" width="36" height="28" rx="2.5" fill="#475569" />
            <rect x="19" y="22" width="26" height="20" rx="2" fill={`url(#${gradId})`} />
            <rect x="22" y="29" width="20" height="6" rx="1" fill="#16A34A" stroke="none" opacity="0.85" />
          </g>
        )}

        {/* Kickplate */}
        {visualType === 'kickplate' && (
          <g stroke="#334155" strokeWidth="1.4" strokeLinejoin="round">
            <rect x="10" y="20" width="44" height="24" rx="1.5" fill={`url(#${gradId})`} />
            <line x1="16" y1="26" x2="26" y2="38" stroke="#FFFFFF" strokeWidth="1.2" opacity="0.7" />
            <line x1="22" y1="26" x2="32" y2="38" stroke="#FFFFFF" strokeWidth="1.2" opacity="0.5" />
            <circle cx="14" cy="24" r="1.2" fill="#475569" />
            <circle cx="50" cy="24" r="1.2" fill="#475569" />
            <circle cx="14" cy="40" r="1.2" fill="#475569" />
            <circle cx="50" cy="40" r="1.2" fill="#475569" />
          </g>
        )}

        {/* Push Plate */}
        {visualType === 'push-plate' && (
          <g stroke="#334155" strokeWidth="1.4" strokeLinejoin="round">
            <rect x="21" y="11" width="22" height="42" rx="4" fill={`url(#${gradId})`} />
            <line x1="26" y1="28" x2="38" y2="28" stroke="#475569" strokeWidth="1.4" />
            <line x1="26" y1="33" x2="38" y2="33" stroke="#475569" strokeWidth="1.4" />
            <circle cx="32" cy="16" r="1.2" fill="#475569" />
            <circle cx="32" cy="48" r="1.2" fill="#475569" />
          </g>
        )}

        {/* Vision Panel */}
        {visualType === 'vision-frame' && (
          <g stroke="#334155" strokeWidth="1.4" strokeLinejoin="round">
            <rect x="20" y="10" width="24" height="44" rx="2" fill="#94A3B8" />
            <rect x="24" y="14" width="16" height="36" rx="1" fill="#E0F2FE" />
            <line x1="26" y1="26" x2="36" y2="16" stroke="#38BDF8" strokeWidth="1.4" />
            <line x1="26" y1="36" x2="38" y2="24" stroke="#38BDF8" strokeWidth="1.4" />
          </g>
        )}

        {/* Drop-Down Seal */}
        {visualType === 'drop-seal' && (
          <g stroke="#334155" strokeWidth="1.4" strokeLinejoin="round">
            <rect x="10" y="22" width="44" height="11" rx="1.5" fill={`url(#${gradId})`} />
            <rect x="13" y="33" width="38" height="6" rx="1" fill="#1E293B" />
            <line x1="10" y1="43" x2="54" y2="43" stroke="#64748B" strokeDasharray="3 2" />
          </g>
        )}

        {/* Door Stop */}
        {visualType === 'door-stop' && (
          <g stroke="#334155" strokeWidth="1.4" strokeLinejoin="round">
            <line x1="12" y1="44" x2="52" y2="44" stroke="#64748B" strokeWidth="1.5" />
            <path d="M 18 44 A 14 14 0 0 1 46 44 Z" fill={`url(#${gradId})`} />
            <path d="M 19 42 A 13 13 0 0 1 25 32" fill="none" stroke="#1E293B" strokeWidth="4" strokeLinecap="round" />
          </g>
        )}

        {/* Electric Strike */}
        {visualType === 'electric-strike' && (
          <g stroke="#334155" strokeWidth="1.4" strokeLinejoin="round">
            <rect x="20" y="10" width="12" height="44" rx="1.5" fill={`url(#${gradId})`} />
            <rect x="23" y="23" width="6" height="16" rx="1" fill="#1E293B" />
            <rect x="32" y="19" width="16" height="24" rx="2" fill="#DBEAFE" stroke="#1D4ED8" />
            <path d="M 38 25 L 42 25 L 40 31 L 43 31 L 38 38 L 39.5 32.5 L 36.5 32.5 Z" fill="#1D4ED8" stroke="none" />
          </g>
        )}

        {/* Electromagnetic Lock */}
        {visualType === 'maglock' && (
          <g stroke="#334155" strokeWidth="1.4" strokeLinejoin="round">
            {/* Upper magnet housing */}
            <rect x="10" y="18" width="44" height="14" rx="2" fill={`url(#${gradId})`} />
            <rect x="16" y="22" width="24" height="5" rx="1" fill="#1E293B" stroke="none" />
            <circle cx="47" cy="25" r="2" fill="#16A34A" stroke="none" />
            {/* Lower armature plate */}
            <rect x="13" y="36" width="38" height="8" rx="1.5" fill="#94A3B8" />
          </g>
        )}

        {/* Card Reader */}
        {visualType === 'card-reader' && (
          <g stroke="#334155" strokeWidth="1.4" strokeLinejoin="round">
            <rect x="21" y="11" width="22" height="42" rx="3" fill="#1E293B" />
            <rect x="26" y="16" width="12" height="3" rx="1" fill="#38BDF8" stroke="none" />
            <path d="M 27 34 Q 32 29 37 34" fill="none" stroke="#94A3B8" strokeWidth="1.5" />
            <path d="M 29.5 38 Q 32 35 34.5 38" fill="none" stroke="#94A3B8" strokeWidth="1.5" />
            <circle cx="32" cy="42" r="1.5" fill="#94A3B8" stroke="none" />
          </g>
        )}

        {/* Sliding Hook Lock */}
        {visualType === 'sliding-hook-lock' && (
          <g stroke="#334155" strokeWidth="1.4" strokeLinejoin="round">
            <rect x="16" y="11" width="6" height="42" rx="1" fill="#94A3B8" />
            <rect x="22" y="16" width="26" height="32" rx="1.5" fill={`url(#${gradId})`} />
            {/* Projecting hook bolt */}
            <path d="M 16 26 L 8 26 L 8 21 L 12 21 L 12 24 L 16 24 Z" fill="#475569" />
            <circle cx="35" cy="32" r="5.5" fill="#FFFFFF" />
            <rect x="33.5" y="28.5" width="3" height="7" rx="1" fill="#334155" stroke="none" />
          </g>
        )}

        {/* Manual Sliding Track System */}
        {visualType === 'sliding-track-manual' && (
          <g stroke="#334155" strokeWidth="1.4" strokeLinejoin="round">
            {/* Overhead extrusion track */}
            <rect x="8" y="15" width="48" height="9" rx="1.5" fill={`url(#${gradId})`} />
            <line x1="10" y1="20" x2="54" y2="20" stroke="#475569" strokeWidth="1.2" />
            {/* Two roller carriages */}
            <circle cx="20" cy="24" r="3" fill="#64748B" />
            <circle cx="44" cy="24" r="3" fill="#64748B" />
            <rect x="18" y="27" width="4" height="6" fill="#94A3B8" />
            <rect x="42" y="27" width="4" height="6" fill="#94A3B8" />
            {/* Hanging door panel top & travel arrow */}
            <rect x="14" y="33" width="36" height="14" rx="1.5" fill="#E2E8F0" />
            <line x1="22" y1="40" x2="42" y2="40" stroke="#1D4ED8" strokeWidth="1.6" />
            <polyline points="37,37 42,40 37,43" fill="none" stroke="#1D4ED8" strokeWidth="1.6" />
            {/* Floor guide */}
            <rect x="28" y="50" width="8" height="4" rx="1" fill="#475569" />
          </g>
        )}

        {/* Automatic Sliding Operator */}
        {visualType === 'sliding-operator-auto' && (
          <g stroke="#334155" strokeWidth="1.4" strokeLinejoin="round">
            {/* Motorized operator header housing */}
            <rect x="8" y="12" width="48" height="15" rx="2" fill={`url(#${gradId})`} />
            {/* Motor & drive pulley */}
            <rect x="12" y="15.5" width="12" height="8" rx="1" fill="#1E293B" />
            <circle cx="48" cy="19.5" r="3" fill="#475569" />
            <line x1="24" y1="17" x2="48" y2="17" stroke="#475569" strokeWidth="1.1" strokeDasharray="2 1" />
            <line x1="24" y1="22" x2="48" y2="22" stroke="#475569" strokeWidth="1.1" strokeDasharray="2 1" />
            {/* Status LED */}
            <circle cx="36" cy="19.5" r="1.6" fill="#16A34A" stroke="none" />
            {/* Dual bi-parting / powered hanger brackets */}
            <rect x="20" y="27" width="4" height="5" fill="#64748B" />
            <rect x="40" y="27" width="4" height="5" fill="#64748B" />
            <rect x="13" y="32" width="18" height="18" rx="1" fill="#E0F2FE" />
            <rect x="33" y="32" width="18" height="18" rx="1" fill="#E0F2FE" />
            <line x1="25" y1="41" x2="17" y2="41" stroke="#1D4ED8" strokeWidth="1.5" />
            <line x1="39" y1="41" x2="47" y2="41" stroke="#1D4ED8" strokeWidth="1.5" />
          </g>
        )}

        {/* Telescopic Sliding Track System */}
        {visualType === 'sliding-track-telescopic' && (
          <g stroke="#334155" strokeWidth="1.4" strokeLinejoin="round">
            {/* Dual channel overhead track */}
            <rect x="8" y="13" width="48" height="11" rx="1.5" fill={`url(#${gradId})`} />
            <line x1="10" y1="17" x2="54" y2="17" stroke="#475569" strokeWidth="1" />
            <line x1="10" y1="21" x2="54" y2="21" stroke="#475569" strokeWidth="1" />
            {/* Staggered telescopic panels */}
            <rect x="12" y="28" width="22" height="22" rx="1" fill="#CBD5E1" />
            <rect x="28" y="32" width="24" height="20" rx="1" fill="#E0F2FE" />
            {/* Unidirectional telescopic arrows */}
            <line x1="16" y1="39" x2="25" y2="39" stroke="#1D4ED8" strokeWidth="1.4" />
            <polyline points="22,36.5 25,39 22,41.5" fill="none" stroke="#1D4ED8" strokeWidth="1.4" />
            <line x1="34" y1="42" x2="46" y2="42" stroke="#1D4ED8" strokeWidth="1.4" />
            <polyline points="43,39.5 46,42 43,44.5" fill="none" stroke="#1D4ED8" strokeWidth="1.4" />
          </g>
        )}

        {/* Sliding Activation Sensor */}
        {visualType === 'sliding-sensor' && (
          <g stroke="#334155" strokeWidth="1.4" strokeLinejoin="round">
            <rect x="14" y="18" width="36" height="12" rx="3" fill="#1E293B" />
            <rect x="19" y="22" width="26" height="4" rx="1" fill="#334155" stroke="none" />
            <circle cx="44" cy="24" r="1.5" fill="#16A34A" stroke="none" />
            {/* Radar detection cone */}
            <path d="M 24 33 L 16 49 L 48 49 L 40 33 Z" fill="#DBEAFE" stroke="#2563EB" strokeDasharray="2 2" opacity="0.85" />
          </g>
        )}

        {/* Automatic Mode Program Switch */}
        {visualType === 'sliding-program-switch' && (
          <g stroke="#334155" strokeWidth="1.4" strokeLinejoin="round">
            <rect x="16" y="12" width="32" height="40" rx="3" fill={`url(#${gradId})`} />
            <rect x="21" y="17" width="22" height="10" rx="1.5" fill="#1E293B" />
            <rect x="23" y="20" width="18" height="4" rx="0.8" fill="#38BDF8" stroke="none" />
            <circle cx="32" cy="39" r="6.5" fill="#FFFFFF" />
            <line x1="32" y1="39" x2="35.5" y2="35.5" stroke="#1D4ED8" strokeWidth="1.8" strokeLinecap="round" />
          </g>
        )}
      </svg>
      )}
    </div>
  );
};
