import React from "react";
import { View } from "react-native";

/**
 * Subtle Deep Obsidian & Warm Champagne Gold ambient glow layer
 * matching the web "Liquid Glass" background canvas.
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
        overflow: "hidden",
      }}
    >
      {/* Top-left Warm Champagne Gold ambient orb */}
      <View
        style={{
          position: "absolute",
          top: -90,
          left: -70,
          width: 280,
          height: 280,
          borderRadius: 140,
          backgroundColor: "rgba(229, 193, 123, 0.08)",
        }}
      />
      {/* Top-right Burnt Amber subtle orb */}
      <View
        style={{
          position: "absolute",
          top: 40,
          right: -90,
          width: 220,
          height: 220,
          borderRadius: 110,
          backgroundColor: "rgba(217, 119, 6, 0.06)",
        }}
      />
      {/* Bottom-right Warm Champagne Gold glow */}
      <View
        style={{
          position: "absolute",
          bottom: -110,
          right: -60,
          width: 300,
          height: 300,
          borderRadius: 150,
          backgroundColor: "rgba(229, 193, 123, 0.06)",
        }}
      />
    </View>
  );
}
