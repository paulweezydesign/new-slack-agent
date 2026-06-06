'use client';

/**
 * AgencyOS ProjectView — modular version
 * 
 * Replaces the original monolithic ProjectView.tsx (44KB+) with a clean
 * composition of focused sub-components:
 * 
 *   ProjectView (this file — orchestrator)
 *   ├── ProjectHeader    — title, stats bar, progress ring
 *   ├── ProjectFilters   — search, sort, filter popover + active filter chips
 *   ├── ProjectBoard     — kanban columns with drag-and-drop
 *   │   └── TaskCard     — individual task cards
 *   ├── TaskModal        — edit/create task overlay
 *   └── TemplatesModal   — task template management
 * 
 * Modular components live in: src/components/agencyos/project/
 * 
 * Ported from paulweezydesign-agency-github (React 19 / Vite)
 * and adapted for Next.js 15 ('use client' components).
 */
export { default } from './project/ProjectView';
