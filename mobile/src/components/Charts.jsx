/**
 * Charts.jsx — lightweight chart components built on react-native-svg.
 *
 * No Skia, no Reanimated, no New Architecture required.
 * Works in Expo Go on SDK 58.
 *
 * Exports:
 *   BarChart   — horizontal or vertical bars with value labels
 *   PieChart   — donut/pie with legend
 *   LineChart  — polyline with dots and optional area fill
 *   ChartCard  — wrapper card with title and optional subtitle
 */
import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Svg, {
  Rect, Circle, Path, Line, Polyline, Text as SvgText, G,
} from 'react-native-svg';

// ─────────────────────────────────────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────────────────────────────────────
const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
const fmt   = (n) => Number(n || 0).toLocaleString();
const fmtK  = (n) => {
  const v = Number(n || 0);
  if (v >= 1_000_000) return `${(v / 1_000_000).toFixed(1)}M`;
  if (v >= 1_000)     return `${(v / 1_000).toFixed(1)}K`;
  return String(v);
};

// ─────────────────────────────────────────────────────────────────────────────
// ChartCard — wrapper with title
// ─────────────────────────────────────────────────────────────────────────────
export function ChartCard({ title, subtitle, children, theme, style }) {
  const s = cardStyles(theme);
  return (
    <View style={[s.card, style]}>
      {title && <Text style={s.title}>{title}</Text>}
      {subtitle && <Text style={s.subtitle}>{subtitle}</Text>}
      {children}
    </View>
  );
}
const cardStyles = (t) => StyleSheet.create({
  card:     { backgroundColor: t.card, borderRadius: 16, padding: 16, marginBottom: 12, borderWidth: 1, borderColor: t.border },
  title:    { color: t.text, fontWeight: '800', fontSize: 14, marginBottom: 2 },
  subtitle: { color: t.textMuted, fontSize: 11, marginBottom: 10 },
});

// ─────────────────────────────────────────────────────────────────────────────
// BarChart
// ─────────────────────────────────────────────────────────────────────────────
/**
 * Props:
 *   data    [{label, value, color?}]
 *   height  number (default 160)
 *   theme
 *   showValues  bool (default true)
 *   horizontal  bool (default false)
 */
export function BarChart({ data = [], height = 160, theme, showValues = true, horizontal = false }) {
  if (!data.length) return null;

  const BAR_PADDING = 10;
  const LABEL_H     = 28;
  const VALUE_H     = 16;
  const chartH      = height - LABEL_H - (showValues ? VALUE_H : 0);

  const maxVal = Math.max(...data.map(d => Number(d.value) || 0), 1);

  return (
    <View>
      <Svg width="100%" height={height} viewBox={`0 0 ${data.length * 60} ${height}`} preserveAspectRatio="none">
        {data.map((d, i) => {
          const val     = Number(d.value) || 0;
          const barH    = clamp((val / maxVal) * chartH, 2, chartH);
          const x       = i * 60 + BAR_PADDING;
          const barW    = 60 - BAR_PADDING * 2;
          const y       = chartH - barH + (showValues ? VALUE_H : 0);
          const color   = d.color || theme.primary;
          const cx      = x + barW / 2;

          return (
            <G key={i}>
              {/* Bar */}
              <Rect
                x={x} y={y} width={barW} height={barH}
                fill={color} rx={4} opacity={0.9}
              />
              {/* Value label above bar */}
              {showValues && (
                <SvgText
                  x={cx} y={y - 4}
                  textAnchor="middle"
                  fontSize={9} fontWeight="700"
                  fill={theme.text}
                >
                  {fmtK(val)}
                </SvgText>
              )}
              {/* X-axis label */}
              <SvgText
                x={cx}
                y={height - 4}
                textAnchor="middle"
                fontSize={9}
                fill={theme.textMuted}
              >
                {String(d.label).length > 7 ? String(d.label).slice(0, 6) + '…' : d.label}
              </SvgText>
            </G>
          );
        })}
        {/* Baseline */}
        <Line
          x1={0} y1={chartH + (showValues ? VALUE_H : 0)}
          x2={data.length * 60} y2={chartH + (showValues ? VALUE_H : 0)}
          stroke={theme.border} strokeWidth={1}
        />
      </Svg>
    </View>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// PieChart (donut)
// ─────────────────────────────────────────────────────────────────────────────
/**
 * Props:
 *   data    [{label, value, color}]
 *   size    number (default 140) — outer diameter
 *   donut   bool (default true)
 *   theme
 */
export function PieChart({ data = [], size = 140, donut = true, theme }) {
  if (!data.length) return null;

  const total = data.reduce((s, d) => s + (Number(d.value) || 0), 0);
  if (total === 0) return null;

  const cx = size / 2;
  const cy = size / 2;
  const R  = size / 2 - 4;
  const r  = donut ? R * 0.55 : 0;

  // Build SVG arc paths
  const toRad = (deg) => (deg * Math.PI) / 180;
  const polarToXY = (angle, radius) => ({
    x: cx + radius * Math.cos(toRad(angle - 90)),
    y: cy + radius * Math.sin(toRad(angle - 90)),
  });

  let currentAngle = 0;
  const slices = data.map((d) => {
    const val   = Number(d.value) || 0;
    const angle = (val / total) * 360;
    const start = currentAngle;
    const end   = currentAngle + angle;
    currentAngle = end;

    const largeArc = angle > 180 ? 1 : 0;
    const p1 = polarToXY(start, R);
    const p2 = polarToXY(end,   R);
    const p3 = polarToXY(end,   r);
    const p4 = polarToXY(start, r);

    const pathD = donut
      ? `M ${p1.x} ${p1.y} A ${R} ${R} 0 ${largeArc} 1 ${p2.x} ${p2.y} L ${p3.x} ${p3.y} A ${r} ${r} 0 ${largeArc} 0 ${p4.x} ${p4.y} Z`
      : `M ${cx} ${cy} L ${p1.x} ${p1.y} A ${R} ${R} 0 ${largeArc} 1 ${p2.x} ${p2.y} Z`;

    return { ...d, pathD, pct: Math.round((val / total) * 100) };
  });

  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
      <Svg width={size} height={size}>
        {slices.map((s, i) => (
          <Path key={i} d={s.pathD} fill={s.color || theme.primary} opacity={0.9} />
        ))}
        {donut && (
          <SvgText x={cx} y={cy + 4} textAnchor="middle" fontSize={11} fontWeight="700" fill={theme.text}>
            {total > 999 ? fmtK(total) : total}
          </SvgText>
        )}
      </Svg>

      {/* Legend */}
      <View style={{ flex: 1 }}>
        {slices.map((s, i) => (
          <View key={i} style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 6, gap: 6 }}>
            <View style={{ width: 10, height: 10, borderRadius: 3, backgroundColor: s.color || theme.primary }} />
            <Text style={{ color: theme.text, fontSize: 11, fontWeight: '600', flex: 1 }} numberOfLines={1}>
              {s.label}
            </Text>
            <Text style={{ color: theme.textMuted, fontSize: 11 }}>{s.pct}%</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// LineChart
// ─────────────────────────────────────────────────────────────────────────────
/**
 * Props:
 *   data    [{label, value}]  — ordered left→right
 *   height  number (default 120)
 *   color   string (default theme.primary)
 *   fill    bool — show area under line (default true)
 *   theme
 */
export function LineChart({ data = [], height = 120, color, fill = true, theme }) {
  if (data.length < 2) return null;

  const LABEL_H  = 20;
  const PAD_X    = 24;
  const chartH   = height - LABEL_H;
  const W        = 300; // internal SVG width — scales to container via preserveAspectRatio

  const maxVal   = Math.max(...data.map(d => Number(d.value) || 0), 1);
  const minVal   = Math.min(...data.map(d => Number(d.value) || 0), 0);
  const range    = maxVal - minVal || 1;

  const lineColor = color || theme.primary;
  const step      = (W - PAD_X * 2) / (data.length - 1);

  const points = data.map((d, i) => {
    const x = PAD_X + i * step;
    const y = chartH - ((Number(d.value) - minVal) / range) * (chartH - 12) - 6;
    return { x, y, ...d };
  });

  const polylinePoints = points.map(p => `${p.x},${p.y}`).join(' ');

  // Area path: follow line then close at bottom
  const areaD = [
    `M ${points[0].x} ${chartH}`,
    ...points.map(p => `L ${p.x} ${p.y}`),
    `L ${points[points.length - 1].x} ${chartH}`,
    'Z',
  ].join(' ');

  return (
    <Svg width="100%" height={height} viewBox={`0 0 ${W} ${height}`} preserveAspectRatio="none">
      {/* Area fill */}
      {fill && (
        <Path d={areaD} fill={lineColor} opacity={0.12} />
      )}
      {/* Line */}
      <Polyline
        points={polylinePoints}
        fill="none"
        stroke={lineColor}
        strokeWidth={2}
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      {/* Dots + labels */}
      {points.map((p, i) => (
        <G key={i}>
          <Circle cx={p.x} cy={p.y} r={3.5} fill={lineColor} />
          <SvgText
            x={p.x} y={height - 4}
            textAnchor="middle" fontSize={8} fill={theme.textMuted}
          >
            {String(p.label).length > 5 ? String(p.label).slice(0, 4) + '…' : p.label}
          </SvgText>
          {/* Value above dot */}
          <SvgText
            x={p.x} y={p.y - 6}
            textAnchor="middle" fontSize={8} fontWeight="700" fill={theme.text}
          >
            {fmtK(p.value)}
          </SvgText>
        </G>
      ))}
      {/* Baseline */}
      <Line x1={PAD_X} y1={chartH} x2={W - PAD_X} y2={chartH}
        stroke={theme.border} strokeWidth={1} />
    </Svg>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// StatRow — simple horizontal metric (used alongside charts)
// ─────────────────────────────────────────────────────────────────────────────
export function StatRow({ label, value, accent, theme }) {
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: theme.border }}>
      <Text style={{ color: theme.textMuted, fontSize: 13 }}>{label}</Text>
      <Text style={{ color: accent || theme.text, fontWeight: '800', fontSize: 14 }}>{value ?? '—'}</Text>
    </View>
  );
}
