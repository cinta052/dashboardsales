import { ReactNode } from "react";
import { AreaChart, Area, ResponsiveContainer } from "recharts";
import { motion } from "motion/react";

interface SparklineData {
  value: number;
}

interface Props {
  title: string;
  value: string;
  trend: {
    label: string;
    isPositive: boolean;
  };
  icon: ReactNode;
  sparklineData?: SparklineData[];
  sparklineColor?: string;
  id?: string;
}

export default function KpiCard({ title, value, trend, icon, sparklineData, sparklineColor = "#6366f1", id }: Props) {
  return (
    <motion.div
      id={id}
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ 
        y: -4, 
        scale: 1.015,
        transition: { type: "spring", stiffness: 300, damping: 20 }
      }}
      transition={{ duration: 0.4 }}
      className="bg-white/90 backdrop-blur-md border border-slate-200/50 rounded-2xl p-5 relative overflow-hidden flex flex-col justify-between group hover:border-indigo-200 hover:shadow-[0_12px_28px_-4px_rgba(99,102,241,0.06)] transition-shadow duration-300"
    >
      {/* Dynamic top bar color accent */}
      <div 
        className="absolute top-0 left-0 right-0 h-[3px] transition-all duration-300 opacity-60 group-hover:opacity-100" 
        style={{ backgroundColor: sparklineColor }}
      />

      {/* Top Section */}
      <div className="flex items-start justify-between mb-4">
        <div>
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block font-sans">{title}</span>
          <h3 className="text-xl md:text-2xl font-bold font-display text-slate-800 mt-1.5 tracking-tight group-hover:text-indigo-950 transition-colors">
            {value}
          </h3>
        </div>
        <div 
          className="p-2.5 bg-slate-50 border border-slate-100 rounded-xl transition-all duration-300"
          style={{ 
            color: sparklineColor,
            backgroundColor: `${sparklineColor}08`,
            borderColor: `${sparklineColor}15`
          }}
        >
          {icon}
        </div>
      </div>

      {/* Bottom Section with Sparkline & Trend */}
      <div className="flex items-center justify-between gap-4 mt-auto">
        <span className={`text-[10px] font-extrabold px-2 py-0.5 rounded-lg flex items-center gap-1 ${
          trend.isPositive 
            ? "bg-emerald-50 text-emerald-700 border border-emerald-100" 
            : "bg-rose-50 text-rose-700 border border-rose-100"
        }`}>
          {trend.isPositive ? "▲" : "▼"} {trend.label}
        </span>

        {sparklineData && sparklineData.length > 0 && (
          <div className="w-24 h-10 select-none pointer-events-none">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={sparklineData} margin={{ top: 2, right: 2, bottom: 2, left: 2 }}>
                <defs>
                  <linearGradient id={`grad-${title}`} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={sparklineColor} stopOpacity={0.25} />
                    <stop offset="100%" stopColor={sparklineColor} stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <Area
                  type="monotone"
                  dataKey="value"
                  stroke={sparklineColor}
                  strokeWidth={2}
                  fill={`url(#grad-${title})`}
                  dot={false}
                  isAnimationActive={false}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>
    </motion.div>
  );
}
