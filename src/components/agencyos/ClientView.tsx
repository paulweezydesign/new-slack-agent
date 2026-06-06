'use client';

import React from 'react';
import { ArrowRight, Download } from 'lucide-react';
import type { Proposal, Activity } from '@/types/agencyos';

// TODO: Wire to GET /api/db/clients/:id, GET /api/db/proposals
const MOCK_PROPOSALS: Proposal[] = [
  { id: '1', title: 'Q3 2024 Marketing Retainer', status: 'Signed', value: '$25,000', date: 'July 15, 2024' },
  { id: '2', title: 'Website Redesign Project', status: 'Pending', value: '$48,000', date: 'Aug 01, 2024' },
  { id: '3', title: 'Initial SEO Audit & Strategy', status: 'Sent', value: '$5,000', date: 'June 28, 2024' },
  { id: '4', title: 'Brand Identity Exploration', status: 'Draft', value: '$12,000', date: 'Aug 05, 2024' },
];

const MOCK_ACTIVITY: Activity[] = [
  { id: '1', text: 'Proposal Q3 Marketing Retainer was signed.', type: 'system', time: '2d ago', highlight: 'Q3 Marketing Retainer' },
  { id: '2', text: 'You sent proposal Website Redesign.', type: 'user', time: '5d ago', highlight: 'Website Redesign' },
  { id: '3', text: 'Client account created by Paul Montag.', type: 'client', time: '1m ago', highlight: 'Paul Montag' },
];

export default function ClientView() {
  return (
    <div className="flex h-full animate-fade-in bg-background">
      {/* Main Content */}
      <div className="flex-1 flex flex-col overflow-y-auto">
        <header className="px-12 py-10 border-b border-border">
          <div className="flex justify-between items-start gap-6 mb-12">
            <div className="flex gap-6 min-w-0 flex-1">
              <div className="w-20 h-20 shrink-0 bg-surface border border-border rounded-md flex items-center justify-center">
                <div className="w-12 h-12 bg-surfaceHighlight rounded-sm flex items-center justify-center text-textMuted font-mono font-semibold text-sm">
                  IN
                </div>
              </div>
              <div className="min-w-0 flex-1">
                <h1 className="truncate text-4xl font-extrabold text-white tracking-tighter mb-2">
                  Innovate Inc.
                </h1>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-textMuted text-sm mb-1">
                  <span className="uppercase text-[11px] font-semibold tracking-wider">Status</span>
                  <span className="text-white">Active</span>
                </div>
                <div className="text-sm text-textMuted truncate">
                  Key contact: <span className="text-white">Jane Doe</span>{' '}
                  <a
                    href="mailto:jane.doe@innovate.com"
                    className="text-primary hover:text-primaryHover transition-colors ml-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 rounded-sm"
                  >
                    jane.doe@innovate.com
                  </a>
                </div>
              </div>
            </div>
            <div className="flex gap-3">
              <button
                type="button"
                className="px-4 py-2.5 rounded-md text-sm font-medium text-white hover:bg-surfaceHighlight transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
              >
                More actions
              </button>
              <button
                type="button"
                className="px-4 py-2.5 rounded-md bg-primary text-white text-sm font-semibold hover:bg-primaryHover transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
              >
                Create proposal
              </button>
            </div>
          </div>

          <div role="tablist" className="flex gap-8 border-b border-border">
            {['Proposals', 'Overview', 'Communication', 'Projects', 'Files'].map((tab, i) => {
              const active = i === 0;
              return (
                <button
                  key={tab}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  className={`pb-3 -mb-px text-xs font-semibold uppercase tracking-wider transition-colors focus-visible:outline-none focus-visible:text-white ${
                    active
                      ? 'text-primary border-b border-primary'
                      : 'text-textMuted hover:text-white border-b border-transparent'
                  }`}
                >
                  {tab}
                </button>
              );
            })}
          </div>
        </header>

        <div className="p-12">
          <h2 className="text-2xl font-bold text-white mb-6 flex items-center gap-4">
            Proposals &amp; SOWs
            <span className="h-[1px] bg-border flex-1" />
          </h2>

          <div className="overflow-x-auto mb-12">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b-2 border-white">
                  <th className="py-4 text-xs font-bold text-white uppercase tracking-widest w-1/3">Title</th>
                  <th className="py-4 text-xs font-bold text-white uppercase tracking-widest">Status</th>
                  <th className="py-4 text-xs font-bold text-white uppercase tracking-widest">Value</th>
                  <th className="py-4 text-xs font-bold text-white uppercase tracking-widest">Date</th>
                  <th className="py-4 text-xs font-bold text-white uppercase tracking-widest text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {MOCK_PROPOSALS.map((p) => (
                  <tr key={p.id} className="group hover:bg-surfaceHighlight/30 transition-colors">
                    <td className="py-5 font-bold text-white relative">
                      {p.status === 'Pending' && (
                        <span className="absolute -left-3 top-1/2 -translate-y-1/2 w-1.5 h-1.5 bg-primary rounded-full" />
                      )}
                      {p.title}
                    </td>
                    <td className="py-5">
                      <span
                        className={`inline-block px-2.5 py-1 rounded-full border text-[11px] font-medium uppercase tracking-wider ${
                          p.status === 'Signed'
                            ? 'border-white text-white'
                            : p.status === 'Pending'
                              ? 'bg-primary border-primary text-white'
                              : p.status === 'Sent'
                                ? 'border-border text-textMuted'
                                : 'border-dashed border-textMuted text-textMuted'
                        }`}
                      >
                        {p.status}
                      </span>
                    </td>
                    <td className="py-5 text-textMuted font-mono">{p.value}</td>
                    <td className="py-5 text-textMuted text-sm">{p.date}</td>
                    <td className="py-5 text-right">
                      <div className="flex justify-end gap-4 opacity-0 group-hover:opacity-100 transition-opacity">
                        {p.status === 'Pending' ? (
                          <>
                            <button className="text-xs font-bold uppercase tracking-wider text-white hover:text-primary underline decoration-1 underline-offset-4">
                              Edit
                            </button>
                            <button className="text-xs font-bold uppercase tracking-wider text-primary hover:text-white underline decoration-1 underline-offset-4">
                              Sign
                            </button>
                          </>
                        ) : (
                          <button className="text-xs font-bold uppercase tracking-wider text-white hover:text-primary underline decoration-1 underline-offset-4">
                            View
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Alert Box */}
          <div
            role="status"
            className="bg-surface border border-border rounded-md p-6 flex items-center justify-between gap-6"
          >
            <div>
              <h3 className="text-white font-semibold uppercase tracking-wider text-sm">
                Deposit required
              </h3>
              <p className="text-textMuted text-sm mt-1.5">
                A deposit of{' '}
                <span className="text-primary font-medium font-mono">$24,000</span>{' '}
                is pending for the &quot;Website Redesign Project&quot;.
              </p>
            </div>
            <button
              type="button"
              className="shrink-0 inline-flex items-center gap-2 bg-primary text-white hover:bg-primaryHover px-4 py-2.5 rounded-md text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
            >
              <Download size={14} aria-hidden="true" /> Process payment
            </button>
          </div>
        </div>
      </div>

      {/* Right Sidebar — Activity Log */}
      <aside className="w-80 bg-surface border-l border-border flex flex-col">
        <div className="p-6 border-b border-border bg-background">
          <h3 className="text-xs font-bold uppercase tracking-widest text-white">Recent Activity</h3>
        </div>
        <div className="flex-1 p-6 overflow-y-auto">
          <div className="relative pl-4 border-l border-border space-y-8">
            {MOCK_ACTIVITY.map((act, i) => (
              <div key={act.id} className="relative">
                <div
                  className={`absolute -left-[21px] top-1 w-2.5 h-2.5 rounded-full border-2 border-surface ${
                    i === 0 ? 'bg-primary' : 'bg-white'
                  }`}
                />
                <p className="text-sm text-white leading-relaxed">
                  {act.highlight
                    ? act.text.split(act.highlight).map((part, idx) => (
                        <React.Fragment key={idx}>
                          {part}
                          {idx === 0 && (
                            <span className="font-bold underline decoration-1 underline-offset-2 hover:text-primary cursor-pointer">
                              {act.highlight}
                            </span>
                          )}
                        </React.Fragment>
                      ))
                    : act.text}
                </p>
                <span className="text-xs text-textMuted uppercase font-bold tracking-wider mt-1 block">
                  {act.time}
                </span>
              </div>
            ))}
          </div>
        </div>
        <div className="p-6 bg-background border-t border-border">
          <label className="text-xs font-bold uppercase tracking-widest text-textMuted block mb-2">Log Note</label>
          <div className="flex">
            <input
              type="text"
              placeholder="Type here..."
              className="w-full bg-surface border border-border px-3 py-2 text-sm text-white focus:outline-none focus:border-primary"
            />
            <button className="bg-white text-black px-3 hover:bg-primary hover:text-white transition-colors">
              <ArrowRight size={16} />
            </button>
          </div>
        </div>
      </aside>
    </div>
  );
}
