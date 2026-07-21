import React from "react";
import { View, Text, StyleSheet } from "react-native";
import Svg, { Line, Polyline, Circle, Text as SvgText } from "react-native-svg";

interface Series {
  label: string;
  color: string;
  points: (number | null)[];
}

interface MultiLineChartProps {
  series: Series[];
  xLabels: string[];
  height?: number;
  yMax?: number;
  yMin?: number;
}

const PADDING = { top: 16, right: 16, bottom: 28, left: 8 };

export default function MultiLineChart({ series, xLabels, height = 220, yMax, yMin = 0 }: MultiLineChartProps) {
  const width = Math.max(280, xLabels.length * 64);
  const chartWidth = width - PADDING.left - PADDING.right;
  const chartHeight = height - PADDING.top - PADDING.bottom;

  const allValues = series.flatMap((s) => s.points.filter((p): p is number => p !== null));
  const computedMax = yMax ?? Math.max(1, ...allValues, 0);
  const computedMin = yMin;
  const range = computedMax - computedMin || 1;

  const xStep = xLabels.length > 1 ? chartWidth / (xLabels.length - 1) : 0;

  const toY = (value: number) => PADDING.top + chartHeight - ((value - computedMin) / range) * chartHeight;
  const toX = (index: number) => PADDING.left + index * xStep;

  return (
    <View>
      <Svg width={width} height={height}>
        {[0, 0.25, 0.5, 0.75, 1].map((t) => {
          const y = PADDING.top + chartHeight * t;
          return <Line key={t} x1={PADDING.left} y1={y} x2={width - PADDING.right} y2={y} stroke="#e5e7eb" strokeWidth={1} />;
        })}
        {xLabels.map((label, i) => (
          <SvgText key={i} x={toX(i)} y={height - 6} fontSize={10} fill="#8a96a3" textAnchor="middle">
            {label}
          </SvgText>
        ))}
        {series.map((s) => {
          const validPoints = s.points
            .map((v, i) => (v === null ? null : `${toX(i)},${toY(v)}`))
            .filter((p): p is string => p !== null);
          return (
            <React.Fragment key={s.label}>
              {validPoints.length > 1 && <Polyline points={validPoints.join(" ")} fill="none" stroke={s.color} strokeWidth={2.5} />}
              {s.points.map((v, i) => (v === null ? null : <Circle key={i} cx={toX(i)} cy={toY(v)} r={3.5} fill={s.color} />))}
            </React.Fragment>
          );
        })}
      </Svg>
      <View style={styles.legendRow}>
        {series.map((s) => (
          <View key={s.label} style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: s.color }]} />
            <Text style={styles.legendText}>{s.label}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  legendRow: { flexDirection: "row", flexWrap: "wrap", gap: 12, marginTop: 8, justifyContent: "center" },
  legendItem: { flexDirection: "row", alignItems: "center", gap: 6 },
  legendDot: { width: 10, height: 10, borderRadius: 5 },
  legendText: { color: "#4a5a6a", fontSize: 12 },
});