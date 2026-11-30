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
    cardBorder: 'border border-blue-200/90 border-t-4 border-t-blue-600 ring-1 ring-slate-900/5 hover:border-blue-300',
    cardBg: 'bg-gradient-to-br from-blue-50/80 via-white to-white',
    iconBg: 'bg-blue-600 text-white shadow-sm shadow-blue-600/20',
    titleColor: 'text-blue-950',
    valueColor: 'text-blue-950',
    badgeBg: 'bg-blue-100 text-blue-900 border border-blue-200',
  },
  emerald: {
    cardBorder: 'border border-emerald-200/90 border-t-4 border-t-emerald-600 ring-1 ring-slate-900/5 hover:border-emerald-300',
    cardBg: 'bg-gradient-to-br from-emerald-50/80 via-white to-white',
    iconBg: 'bg-emerald-600 text-white shadow-sm shadow-emerald-600/20',
    titleColor: 'text-emerald-950',
    valueColor: 'text-emerald-700',
    badgeBg: 'bg-emerald-100 text-emerald-900 border border-emerald-200',
  },
  amber: {
    cardBorder: 'border border-amber-200/90 border-t-4 border-t-amber-500 ring-1 ring-slate-900/5 hover:border-amber-300',
    cardBg: 'bg-gradient-to-br from-amber-50/80 via-white to-white',
    iconBg: 'bg-amber-500 text-white shadow-sm shadow-amber-500/20',
    titleColor: 'text-amber-950',
    valueColor: 'text-amber-900',
    badgeBg: 'bg-amber-100 text-amber-900 border border-amber-200',
  },
  indigo: {
    cardBorder: 'border border-indigo-200/90 border-t-4 border-t-indigo-600 ring-1 ring-slate-900/5 hover:border-indigo-300',
    cardBg: 'bg-gradient-to-br from-indigo-50/80 via-white to-white',
    iconBg: 'bg-indigo-600 text-white shadow-sm shadow-indigo-600/20',
    titleColor: 'text-indigo-950',
    valueColor: 'text-indigo-950',
    badgeBg: 'bg-indigo-100 text-indigo-900 border border-indigo-200',
  },
  rose: {
    cardBorder: 'border border-rose-200/90 border-t-4 border-t-rose-600 ring-1 ring-slate-900/5 hover:border-rose-300',
    cardBg: 'bg-gradient-to-br from-rose-50/80 via-white to-white',
    iconBg: 'bg-rose-600 text-white shadow-sm shadow-rose-600/20',
    titleColor: 'text-rose-950',
    valueColor: 'text-rose-700',
    badgeBg: 'bg-rose-100 text-rose-900 border border-rose-200',
  },
  purple: {
    cardBorder: 'border border-purple-200/90 border-t-4 border-t-purple-600 ring-1 ring-slate-900/5 hover:border-purple-300',
    cardBg: 'bg-gradient-to-br from-purple-50/80 via-white to-white',
    iconBg: 'bg-purple-600 text-white shadow-sm shadow-purple-600/20',
    titleColor: 'text-purple-950',
    valueColor: 'text-purple-950',
    badgeBg: 'bg-purple-100 text-purple-900 border border-purple-200',
  },
  slate: {
    cardBorder: 'border border-slate-200 border-t-4 border-t-slate-700 ring-1 ring-slate-900/5 hover:border-slate-300',
    cardBg: 'bg-gradient-to-br from-slate-100/70 via-white to-white',
    iconBg: 'bg-slate-800 text-white shadow-sm',
    titleColor: 'text-slate-900',
    valueColor: 'text-slate-900',
    badgeBg: 'bg-slate-100 text-slate-800 border border-slate-200',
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
    <div className={`rounded-2xl ${colors.cardBorder} ${colors.cardBg} p-3.5 sm:p-5 shadow-sm hover:shadow-md transition-all duration-300`}>
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className={`text-[10px] sm:text-[11px] font-bold tracking-wider uppercase truncate ${colors.titleColor}`}>
            {title}
          </p>
          <div className={`mt-1.5 sm:mt-2 text-base sm:text-2xl font-black tracking-tight ${colors.valueColor} tabular-numbers font-mono truncate`}>
            {value}
          </div>
          {subtitle && (
            <p className="mt-1 text-[10px] sm:text-xs text-slate-600 font-medium line-clamp-1">
              {subtitle}
            </p>
          )}
        </div>
        <div className={`flex h-8 w-8 sm:h-10 sm:w-10 shrink-0 items-center justify-center rounded-xl sm:rounded-2xl ${colors.iconBg}`}>
          <Icon className="h-4 w-4 sm:h-5 sm:w-5" />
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
