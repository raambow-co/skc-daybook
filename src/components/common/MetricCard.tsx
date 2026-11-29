import React from 'react';
import { LucideIcon } from 'lucide-react';

interface MetricCardProps {
  title: string;
  value: string;
  subtitle?: string;
  icon: LucideIcon;
  trend?: {
    value: string;
    isPositive?: boolean;
    label?: string;
  };
  accentColor?: 'blue' | 'emerald' | 'amber' | 'indigo' | 'rose' | 'purple' | 'slate';
}

const colorMap = {
  blue: {
    cardBorder: 'border-2 border-blue-400 hover:border-blue-500',
    cardBg: 'bg-gradient-to-br from-blue-50 via-sky-50/50 to-white',
    iconBg: 'bg-blue-600 text-white shadow-xs',
    titleColor: 'text-blue-950',
    valueColor: 'text-blue-900',
    badgeBg: 'bg-blue-100 text-blue-900 border border-blue-300',
  },
  emerald: {
    cardBorder: 'border-2 border-emerald-400 hover:border-emerald-500',
    cardBg: 'bg-gradient-to-br from-emerald-50 via-teal-50/50 to-white',
    iconBg: 'bg-emerald-600 text-white shadow-xs',
    titleColor: 'text-emerald-950',
    valueColor: 'text-emerald-700',
    badgeBg: 'bg-emerald-100 text-emerald-900 border border-emerald-300',
  },
  amber: {
    cardBorder: 'border-2 border-amber-400 hover:border-amber-500',
    cardBg: 'bg-gradient-to-br from-amber-50 via-orange-50/40 to-white',
    iconBg: 'bg-amber-500 text-white shadow-xs',
    titleColor: 'text-amber-950',
    valueColor: 'text-amber-900',
    badgeBg: 'bg-amber-100 text-amber-900 border border-amber-300',
  },
  indigo: {
    cardBorder: 'border-2 border-indigo-400 hover:border-indigo-500',
    cardBg: 'bg-gradient-to-br from-indigo-50 via-blue-50/50 to-white',
    iconBg: 'bg-indigo-600 text-white shadow-xs',
    titleColor: 'text-indigo-950',
    valueColor: 'text-indigo-900',
    badgeBg: 'bg-indigo-100 text-indigo-900 border border-indigo-300',
  },
  rose: {
    cardBorder: 'border-2 border-rose-400 hover:border-rose-500',
    cardBg: 'bg-gradient-to-br from-rose-50 via-red-50/40 to-white',
    iconBg: 'bg-rose-600 text-white shadow-xs',
    titleColor: 'text-rose-950',
    valueColor: 'text-rose-700',
    badgeBg: 'bg-rose-100 text-rose-900 border border-rose-300',
  },
  purple: {
    cardBorder: 'border-2 border-purple-400 hover:border-purple-500',
    cardBg: 'bg-gradient-to-br from-purple-50 via-fuchsia-50/40 to-white',
    iconBg: 'bg-purple-600 text-white shadow-xs',
    titleColor: 'text-purple-950',
    valueColor: 'text-purple-900',
    badgeBg: 'bg-purple-100 text-purple-900 border border-purple-300',
  },
  slate: {
    cardBorder: 'border-2 border-slate-300 hover:border-slate-400',
    cardBg: 'bg-gradient-to-br from-slate-100/80 via-slate-50 to-white',
    iconBg: 'bg-slate-700 text-white shadow-xs',
    titleColor: 'text-slate-900',
    valueColor: 'text-slate-900',
    badgeBg: 'bg-slate-100 text-slate-800 border border-slate-300',
  },
};

export const MetricCard: React.FC<MetricCardProps> = ({
  title,
  value,
  subtitle,
  icon: Icon,
  trend,
  accentColor = 'slate',
}) => {
  const colors = colorMap[accentColor];

  return (
    <div className={`rounded-2xl ${colors.cardBorder} ${colors.cardBg} p-5 sm:p-6 shadow-sm hover:shadow-md transition-all duration-300`}>
      <div className="flex items-start justify-between">
        <div>
          <p className={`text-[11px] font-bold tracking-wider uppercase ${colors.titleColor}`}>
            {title}
          </p>
          <div className={`mt-2 text-2xl font-black tracking-tight ${colors.valueColor} tabular-numbers font-mono`}>
            {value}
          </div>
          {subtitle && (
            <p className="mt-1 text-xs text-slate-600 font-medium">
              {subtitle}
            </p>
          )}
        </div>
        <div className={`flex h-11 w-11 items-center justify-center rounded-2xl ${colors.iconBg}`}>
          <Icon className="h-5 w-5" />
        </div>
      </div>

      {trend && (
        <div className="mt-4 flex items-center gap-1.5 border-t border-slate-100 pt-3 text-xs">
          <span
            className={`font-bold inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] border ${
              trend.isPositive
                ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                : 'bg-rose-50 text-rose-800 border-rose-200'
            }`}
          >
            {trend.value}
          </span>
          {trend.label && (
            <span className="text-slate-500 font-medium">{trend.label}</span>
          )}
        </div>
      )}
    </div>
  );
};
