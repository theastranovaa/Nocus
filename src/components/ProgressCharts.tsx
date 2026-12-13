import React from "react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line, Cell, LabelList } from "recharts";
import { BarChart3, LineChart as LineChartIcon } from "lucide-react";
import { Syllabus } from "../types";

const CustomBarTooltip = ({ active, payload }: any) => {
  if (active && payload && payload.length) {
    const data = payload[0].payload;

    return (
      <div
        className="text-white p-3 rounded-xl text-xs space-y-1.5 max-w-xs"
        style={{
          background: "#0D0D10",
          border: "1px solid rgba(229, 193, 123, 0.28)",
          boxShadow: "0 16px 36px rgba(0, 0, 0, 0.9)",
        }}
      >
        <p className="font-bold text-white text-xs leading-snug">{data.fullName}</p>
        <div className="flex items-center justify-between gap-4 pt-1.5 border-t border-white/[0.08]">
          <p className="font-semibold flex items-center gap-1.5 text-[11px] text-white/[0.72]">
            <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: "#E5C17B" }} />
            <span>Progress:</span>
            <span className="font-bold" style={{ color: "#E5C17B" }}>
              {data.Percentage}%
            </span>
          </p>
          <span className="text-white/[0.55] text-[10px] font-mono">
            {data.Completed}/{data.Completed + data.Remaining} topics
          </span>
        </div>
      </div>
    );
  }
  return null;
};

interface ProgressChartsProps {
  syllabus: Syllabus;
}

export default function ProgressCharts({ syllabus }: ProgressChartsProps) {
  if (!syllabus) {
    return null;
  }

  // 1. Calculate Unit-wise Progress
  const unitData = syllabus.units.map((unit, index) => {
    const total = unit.topics.length;
    const completed = unit.topics.filter((t) => t.completed).length;
    const percentage = total > 0 ? Math.round((completed / total) * 100) : 0;

    // Preferred Approach: Format X-Axis ticks to short prefix (e.g. "Unit 1", "Unit 2")
    // and display full title in the Tooltip.
    let shortName = `Unit ${index + 1}`;
    const prefixMatch = unit.name.match(/^((?:Unit|Module|Chapter|Section|Part)\s*(?:\d+|[IVXLCDM]+))/i);
    if (prefixMatch) {
      shortName = prefixMatch[1];
    } else if (unit.name.includes(":")) {
      const beforeColon = unit.name.split(":")[0].trim();
      if (beforeColon.length <= 12) {
        shortName = beforeColon;
      }
    }

    return {
      name: shortName,
      fullName: unit.name,
      Completed: completed,
      Remaining: total - completed,
      Percentage: percentage,
    };
  });

  // 2. Calculate Weekly Completion Progress (Last 7 Days)
  const getWeeklyData = () => {
    const days = [];
    const today = new Date();

    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(today.getDate() - i);
      const dateStr = d.toISOString().split("T")[0];
      const weekdayName = d.toLocaleDateString(undefined, { weekday: "short" });
      days.push({
        dateStr,
        dayName: weekdayName,
        count: 0,
      });
    }

    // Scan all topics
    syllabus.units.forEach((unit) => {
      unit.topics.forEach((topic) => {
        if (topic.completed && topic.completedAt) {
          const completionDate = topic.completedAt.split("T")[0];
          const matchedDay = days.find((day) => day.dateStr === completionDate);
          if (matchedDay) {
            matchedDay.count += 1;
          }
        }
      });
    });

    return days.map((day) => ({
      name: day.dayName,
      Completed: day.count,
    }));
  };

  const weeklyData = getWeeklyData();
  // Custom Line Tooltip
  const CustomLineTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      return (
        <div
          className="text-white p-2.5 rounded-xl text-xs space-y-1"
          style={{
            background: "#0D0D10",
            border: "1px solid rgba(229, 193, 123, 0.28)",
            boxShadow: "0 16px 36px rgba(0, 0, 0, 0.9)",
          }}
        >
          <p className="font-bold text-white">{data.name} Activity</p>
          <p className="font-semibold flex items-center gap-1.5 mt-0.5 text-white/[0.72]">
            <span className="w-2 h-2 rounded-full" style={{ backgroundColor: "#E5C17B" }} />
            <span>Completed:</span>
            <span className="font-bold" style={{ color: "#E5C17B" }}>
              {data.Completed} {data.Completed === 1 ? "topic" : "topics"}
            </span>
          </p>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
      {/* Subject-Wise Progress Chart */}
      <div className="liquid-glass p-4 sm:p-5 rounded-[24px] chart-container-gpu">
        <h3 className="text-xs font-bold text-white uppercase tracking-widest mb-3.5 font-sans flex items-center gap-2">
          <BarChart3 className="w-4 h-4" style={{ color: "#E5C17B" }} />
          Unit-wise Progress (%)
        </h3>
        <div className="h-64 w-full focus:outline-none select-none border-none">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={unitData} margin={{ top: 20, right: 10, left: -25, bottom: 5 }}>
              <defs>
                <linearGradient id="champagneBarGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#F3D59B" />
                  <stop offset="100%" stopColor="#D4A857" />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="4 4" vertical={false} stroke="rgba(255, 255, 255, 0.07)" />
              <XAxis 
                dataKey="name" 
                tick={{ fill: "rgba(255, 255, 255, 0.58)", fontSize: 11, fontWeight: "600" }} 
                height={25}
                interval={0}
              />
              <YAxis 
                domain={[0, 100]} 
                ticks={[0, 20, 40, 60, 80, 100]}
                tick={{ fill: "rgba(255, 255, 255, 0.58)", fontSize: 11 }} 
                tickFormatter={(val) => `${val}%`}
                padding={{ top: 15, bottom: 0 }}
              />
              <Tooltip content={<CustomBarTooltip />} cursor={{ fill: "rgba(255, 255, 255, 0.04)" }} />
              <Bar dataKey="Percentage" radius={[8, 8, 0, 0]} barSize={36}>
                {unitData.map((_, index) => (
                  <Cell 
                    key={`cell-${index}`} 
                    fill="url(#champagneBarGrad)"
                    style={{ filter: "drop-shadow(0 0 10px rgba(229, 193, 123, 0.25))" }}
                  />
                ))}
                <LabelList 
                  dataKey="Percentage" 
                  position="top" 
                  formatter={(val: number) => `${val}%`} 
                  style={{ fill: "rgba(255, 255, 255, 0.72)", fontSize: 10, fontWeight: "600" }} 
                />
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Weekly Progress Chart */}
      <div className="liquid-glass p-4 sm:p-5 rounded-[24px] chart-container-gpu">
        <h3 className="text-xs font-bold text-white uppercase tracking-widest mb-3.5 font-sans flex items-center gap-2">
          <LineChartIcon className="w-4 h-4" style={{ color: "#E5C17B" }} />
          Weekly Study Output (Topics Completed)
        </h3>
        <div className="h-64 w-full focus:outline-none select-none border-none">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={weeklyData} margin={{ top: 20, right: 10, left: -25, bottom: 5 }}>
              <CartesianGrid strokeDasharray="4 4" vertical={false} stroke="rgba(255, 255, 255, 0.07)" />
              <XAxis dataKey="name" tick={{ fill: "rgba(255, 255, 255, 0.58)", fontSize: 11 }} />
              <YAxis allowDecimals={false} tick={{ fill: "rgba(255, 255, 255, 0.58)", fontSize: 11 }} />
              <Tooltip content={<CustomLineTooltip />} cursor={{ fill: "transparent" }} />
              <Line 
                type="monotone" 
                dataKey="Completed" 
                stroke="#E5C17B" 
                strokeWidth={3}
                dot={(props: any) => {
                  const { cx, cy, payload } = props;
                  return (
                    <circle
                      key={`dot-${payload.name}`}
                      cx={cx}
                      cy={cy}
                      r={5}
                      fill="#0A0A0C"
                      stroke="#E5C17B"
                      strokeWidth={2.5}
                      className="transition-all duration-150"
                    />
                  );
                }}
                activeDot={(props: any) => {
                  const { cx, cy, payload } = props;
                  return (
                    <circle
                      key={`active-dot-${payload.name}`}
                      cx={cx}
                      cy={cy}
                      r={7}
                      fill="#E5C17B"
                      stroke="#0A0A0C"
                      strokeWidth={2.5}
                      style={{ filter: "drop-shadow(0 0 8px rgba(229, 193, 123, 0.45))" }}
                    />
                  );
                }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
