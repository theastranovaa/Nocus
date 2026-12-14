import React from "react";
import { View } from "react-native";
import Svg, { Defs, RadialGradient, LinearGradient, Rect, Stop } from "react-native-svg";

/**
 * Exact Deep Obsidian (#0A0A0C -> #121215) & Warm Champagne Gold / Burnt Amber
 * radial glow backdrop matching src/index.css.
 */
export function ObsidianBackdrop() {
  return (
    <View
      pointerEvents="none"
      style={{
        position: "absolute",
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
      }}
    >
      <Svg width="100%" height="100%" preserveAspectRatio="none">
        <Defs>
          <LinearGradient id="obsidianBase" x1="0%" y1="0%" x2="100%" y2="100%">
            <Stop offset="0%" stopColor="#0A0A0C" stopOpacity="1" />
            <Stop offset="45%" stopColor="#121215" stopOpacity="1" />
            <Stop offset="75%" stopColor="#0A0A0C" stopOpacity="1" />
            <Stop offset="100%" stopColor="#121215" stopOpacity="1" />
          </LinearGradient>

          <RadialGradient id="goldTopLeft" cx="15%" cy="15%" r="60%">
            <Stop offset="0%" stopColor="#E5C17B" stopOpacity="0.20" />
            <Stop offset="55%" stopColor="#E5C17B" stopOpacity="0.06" />
            <Stop offset="100%" stopColor="#0A0A0C" stopOpacity="0" />
          </RadialGradient>

          <RadialGradient id="amberTopRight" cx="85%" cy="22%" r="52%">
            <Stop offset="0%" stopColor="#D97706" stopOpacity="0.16" />
            <Stop offset="55%" stopColor="#D97706" stopOpacity="0.04" />
            <Stop offset="100%" stopColor="#0A0A0C" stopOpacity="0" />
          </RadialGradient>

          <RadialGradient id="goldBottomRight" cx="72%" cy="85%" r="58%">
            <Stop offset="0%" stopColor="#E5C17B" stopOpacity="0.14" />
            <Stop offset="55%" stopColor="#E5C17B" stopOpacity="0.04" />
            <Stop offset="100%" stopColor="#0A0A0C" stopOpacity="0" />
          </RadialGradient>
        </Defs>

        <Rect x="0" y="0" width="100%" height="100%" fill="url(#obsidianBase)" />
        <Rect x="0" y="0" width="100%" height="100%" fill="url(#goldTopLeft)" />
        <Rect x="0" y="0" width="100%" height="100%" fill="url(#amberTopRight)" />
        <Rect x="0" y="0" width="100%" height="100%" fill="url(#goldBottomRight)" />
      </Svg>
    </View>
  );
}
