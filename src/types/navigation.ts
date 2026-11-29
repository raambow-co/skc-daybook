import { LucideIcon } from 'lucide-react';

export interface NavItem {
  name: string;
  path: string;
  icon: LucideIcon;
  badge?: string;
  category: 'Overview' | 'Accounting Books' | 'Chit & Operations' | 'Administration';
  description: string;
}

export interface BreadcrumbItem {
  label: string;
  path?: string;
}
