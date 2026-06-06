'use client';

import { useState, useCallback } from 'react';
import {
  Settings,
  User,
  Bell,
  Shield,
  Palette,
  Globe,
  Bot,
  Database,
  Save,
  Check,
  AlertCircle,
  Eye,
  EyeOff,
  RotateCw,
  Loader2,
} from 'lucide-react';
import { useAgents, useHealthCheck } from '@/hooks/useAgencyAPI';

// ─── Section wrapper ────────────────────────────────────────────────────────

function Section({
  id,
  title,
  description,
  icon: Icon,
  children,
}: {
  id: string;
  title: string;
  description: string;
  icon: React.ElementType;
  children: React.ReactNode;
}) {
  return (
    <section id={id} className="bg-surface border border-border p-6">
      <div className="flex items-center gap-3 mb-4">
        <div className="w-9 h-9 bg-primary/10 flex items-center justify-center">
          <Icon size={18} className="text-primary" />
        </div>
        <div>
          <h3 className="text-white font-bold">{title}</h3>
          <p className="text-textMuted text-xs">{description}</p>
        </div>
      </div>
      {children}
    </section>
  );
}

// ─── Field helpers ──────────────────────────────────────────────────────────

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1">
      <label className="text-xs text-textMuted uppercase font-bold">{label}</label>
      {children}
    </div>
  );
}

function TextInput({
  value,
  onChange,
  placeholder,
  type = 'text',
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  type?: string;
}) {
  return (
    <input
      type={type}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      className="w-full bg-background border border-border text-white px-3 py-2 text-sm focus:border-primary outline-none transition-colors"
    />
  );
}

function Toggle({
  label,
  description,
  checked,
  onChange,
}: {
  label: string;
  description?: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <label className="flex items-center justify-between py-2 cursor-pointer group">
      <div>
        <span className="text-sm text-white group-hover:text-primary transition-colors">{label}</span>
        {description && <p className="text-xs text-textMuted">{description}</p>}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`relative w-10 h-5 rounded-full transition-colors ${checked ? 'bg-primary' : 'bg-border'}`}
      >
        <span
          className={`absolute top-0.5 left-0.5 w-4 h-4 bg-white rounded-full transition-transform ${
            checked ? 'translate-x-5' : ''
          }`}
        />
      </button>
    </label>
  );
}

// ─── Tabs ───────────────────────────────────────────────────────────────────

const TABS = [
  { id: 'workspace', label: 'Workspace', icon: Globe },
  { id: 'profile', label: 'Profile', icon: User },
  { id: 'agents', label: 'Agents', icon: Bot },
  { id: 'notifications', label: 'Notifications', icon: Bell },
  { id: 'security', label: 'Security', icon: Shield },
  { id: 'appearance', label: 'Appearance', icon: Palette },
] as const;

type TabId = (typeof TABS)[number]['id'];

// ─── Main Component ─────────────────────────────────────────────────────────

export default function SettingsView() {
  const [activeTab, setActiveTab] = useState<TabId>('workspace');
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const { agents } = useAgents(0); // one-shot, no polling
  const { online } = useHealthCheck();

  // ── Local form state (persists to API when wired) ──────────────────────
  const [workspace, setWorkspace] = useState({
    name: 'PW Design HTX',
    slug: 'pw-design-htx',
    timezone: 'America/Chicago',
    currency: 'USD',
  });

  const [profile, setProfile] = useState({
    displayName: 'Paul Montag',
    email: '',
    role: 'Owner',
  });

  const [notifications, setNotifications] = useState({
    projectUpdates: true,
    agentAlerts: true,
    budgetWarnings: true,
    weeklyDigest: false,
    slackIntegration: true,
  });

  const [security, setSecurity] = useState({
    twoFactor: false,
    sessionTimeout: '30',
    apiKeyVisible: false,
  });

  const [appearance, setAppearance] = useState({
    theme: 'dark' as 'dark' | 'light' | 'system',
    compactMode: false,
    animations: true,
  });

  // Fake save (flash confirmation)
  const handleSave = useCallback(async () => {
    setSaving(true);
    // TODO: POST /api/settings when engine endpoint exists
    await new Promise((r) => setTimeout(r, 600));
    setSaving(false);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  }, []);

  return (
    <div className="p-8 max-w-5xl mx-auto space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-white tracking-tight flex items-center gap-2">
            <Settings size={24} className="text-primary" />
            Settings
          </h1>
          <p className="text-textMuted text-sm mt-1">
            Workspace configuration & preferences
          </p>
        </div>

        <button
          onClick={handleSave}
          disabled={saving}
          className="flex items-center gap-2 bg-primary hover:bg-primaryHover text-white font-bold px-5 py-2.5 text-sm transition-colors disabled:opacity-50"
        >
          {saving ? (
            <Loader2 size={14} className="animate-spin" />
          ) : saved ? (
            <Check size={14} />
          ) : (
            <Save size={14} />
          )}
          {saving ? 'Saving…' : saved ? 'Saved!' : 'Save Changes'}
        </button>
      </div>

      {/* Tab nav */}
      <div className="flex gap-1 border-b border-border overflow-x-auto">
        {TABS.map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-4 py-3 text-sm font-medium whitespace-nowrap transition-colors border-b-2 ${
                activeTab === tab.id
                  ? 'text-primary border-primary'
                  : 'text-textMuted border-transparent hover:text-white'
              }`}
            >
              <Icon size={16} />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Tab content */}
      <div className="space-y-6">
        {/* ── Workspace ─────────────────────────────────────────────────── */}
        {activeTab === 'workspace' && (
          <Section id="workspace" title="Workspace" description="General workspace settings" icon={Globe}>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Field label="Workspace Name">
                <TextInput
                  value={workspace.name}
                  onChange={(v) => setWorkspace((s) => ({ ...s, name: v }))}
                />
              </Field>
              <Field label="Slug">
                <TextInput
                  value={workspace.slug}
                  onChange={(v) => setWorkspace((s) => ({ ...s, slug: v }))}
                />
              </Field>
              <Field label="Timezone">
                <select
                  value={workspace.timezone}
                  onChange={(e) => setWorkspace((s) => ({ ...s, timezone: e.target.value }))}
                  className="w-full bg-background border border-border text-white px-3 py-2 text-sm focus:border-primary outline-none"
                >
                  <option value="America/Chicago">Central (America/Chicago)</option>
                  <option value="America/New_York">Eastern (America/New_York)</option>
                  <option value="America/Denver">Mountain (America/Denver)</option>
                  <option value="America/Los_Angeles">Pacific (America/Los_Angeles)</option>
                  <option value="UTC">UTC</option>
                </select>
              </Field>
              <Field label="Currency">
                <select
                  value={workspace.currency}
                  onChange={(e) => setWorkspace((s) => ({ ...s, currency: e.target.value }))}
                  className="w-full bg-background border border-border text-white px-3 py-2 text-sm focus:border-primary outline-none"
                >
                  <option value="USD">USD ($)</option>
                  <option value="EUR">EUR (€)</option>
                  <option value="GBP">GBP (£)</option>
                </select>
              </Field>
            </div>

            {/* Engine status */}
            <div className="mt-6 p-4 border border-border bg-background flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Database size={18} className={online ? 'text-green-400' : 'text-red-400'} />
                <div>
                  <p className="text-sm text-white font-medium">Engine Status</p>
                  <p className="text-xs text-textMuted">
                    {online ? 'Connected to MongoDB & agent runtime' : 'Engine offline — start it to enable full features'}
                  </p>
                </div>
              </div>
              <span className={`px-2 py-1 text-xs font-bold uppercase ${
                online ? 'bg-green-500/10 text-green-400' : 'bg-red-500/10 text-red-400'
              }`}>
                {online ? 'Online' : 'Offline'}
              </span>
            </div>
          </Section>
        )}

        {/* ── Profile ───────────────────────────────────────────────────── */}
        {activeTab === 'profile' && (
          <Section id="profile" title="Profile" description="Your account details" icon={User}>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Field label="Display Name">
                <TextInput
                  value={profile.displayName}
                  onChange={(v) => setProfile((s) => ({ ...s, displayName: v }))}
                />
              </Field>
              <Field label="Email">
                <TextInput
                  value={profile.email}
                  onChange={(v) => setProfile((s) => ({ ...s, email: v }))}
                  placeholder="you@example.com"
                  type="email"
                />
              </Field>
              <Field label="Role">
                <div className="flex items-center gap-2 px-3 py-2 bg-background border border-border text-sm">
                  <Shield size={14} className="text-primary" />
                  <span className="text-white">{profile.role}</span>
                  <span className="text-textMuted text-xs ml-auto">Cannot be changed</span>
                </div>
              </Field>
            </div>
          </Section>
        )}

        {/* ── Agents ────────────────────────────────────────────────────── */}
        {activeTab === 'agents' && (
          <Section id="agents" title="Agent Configuration" description="Manage your AI agents" icon={Bot}>
            {agents.length === 0 ? (
              <div className="text-center py-8 text-textMuted">
                <Bot size={32} className="mx-auto mb-3 opacity-40" />
                <p className="text-sm">No agents registered. Start the engine to see agents here.</p>
              </div>
            ) : (
              <div className="space-y-3">
                {agents.map((agent) => (
                  <div key={agent.id} className="flex items-center justify-between p-3 bg-background border border-border">
                    <div className="flex items-center gap-3">
                      <div className={`w-2 h-2 rounded-full ${
                        ['active', 'processing', 'working'].includes(agent.status)
                          ? 'bg-green-400 animate-pulse'
                          : agent.status === 'error' ? 'bg-red-400' : 'bg-textMuted/50'
                      }`} />
                      <div>
                        <span className="text-sm text-white font-medium">{agent.name}</span>
                        <span className="text-xs text-textMuted ml-2 capitalize">{agent.type}</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-4">
                      <span className="text-xs text-textMuted tabular-nums">
                        {agent.metrics?.tasksCompleted ?? 0} tasks
                      </span>
                      <span className={`px-2 py-0.5 text-[10px] font-bold uppercase ${
                        ['active', 'processing', 'working'].includes(agent.status)
                          ? 'bg-green-500/10 text-green-400'
                          : agent.status === 'error' ? 'bg-red-500/10 text-red-400'
                          : 'bg-textMuted/10 text-textMuted'
                      }`}>
                        {agent.status}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Section>
        )}

        {/* ── Notifications ─────────────────────────────────────────────── */}
        {activeTab === 'notifications' && (
          <Section id="notifications" title="Notifications" description="How and when you get notified" icon={Bell}>
            <div className="divide-y divide-border">
              <Toggle
                label="Project Updates"
                description="Status changes, new deliverables, phase completions"
                checked={notifications.projectUpdates}
                onChange={(v) => setNotifications((s) => ({ ...s, projectUpdates: v }))}
              />
              <Toggle
                label="Agent Alerts"
                description="Agent errors, restarts, or unusual behavior"
                checked={notifications.agentAlerts}
                onChange={(v) => setNotifications((s) => ({ ...s, agentAlerts: v }))}
              />
              <Toggle
                label="Budget Warnings"
                description="Alert when project spending exceeds 80% of allocation"
                checked={notifications.budgetWarnings}
                onChange={(v) => setNotifications((s) => ({ ...s, budgetWarnings: v }))}
              />
              <Toggle
                label="Weekly Digest"
                description="Summary email every Monday with key metrics"
                checked={notifications.weeklyDigest}
                onChange={(v) => setNotifications((s) => ({ ...s, weeklyDigest: v }))}
              />
              <Toggle
                label="Slack Integration"
                description="Forward critical alerts to your Slack channel"
                checked={notifications.slackIntegration}
                onChange={(v) => setNotifications((s) => ({ ...s, slackIntegration: v }))}
              />
            </div>
          </Section>
        )}

        {/* ── Security ──────────────────────────────────────────────────── */}
        {activeTab === 'security' && (
          <Section id="security" title="Security" description="Access control & authentication" icon={Shield}>
            <div className="space-y-4">
              <Toggle
                label="Two-Factor Authentication"
                description="Require 2FA for all logins"
                checked={security.twoFactor}
                onChange={(v) => setSecurity((s) => ({ ...s, twoFactor: v }))}
              />

              <Field label="Session Timeout (minutes)">
                <select
                  value={security.sessionTimeout}
                  onChange={(e) => setSecurity((s) => ({ ...s, sessionTimeout: e.target.value }))}
                  className="w-full bg-background border border-border text-white px-3 py-2 text-sm focus:border-primary outline-none"
                >
                  <option value="15">15 min</option>
                  <option value="30">30 min</option>
                  <option value="60">1 hour</option>
                  <option value="480">8 hours</option>
                </select>
              </Field>

              <Field label="API Key">
                <div className="flex items-center gap-2">
                  <div className="flex-1 bg-background border border-border text-white px-3 py-2 text-sm font-mono">
                    {security.apiKeyVisible ? 'sk-agency-xxxx-xxxx-xxxx-xxxxxxxxxxxx' : '••••••••••••••••••••••••••••••••'}
                  </div>
                  <button
                    onClick={() => setSecurity((s) => ({ ...s, apiKeyVisible: !s.apiKeyVisible }))}
                    className="p-2 border border-border text-textMuted hover:text-white transition-colors"
                    title={security.apiKeyVisible ? 'Hide' : 'Reveal'}
                  >
                    {security.apiKeyVisible ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                  <button
                    className="p-2 border border-border text-textMuted hover:text-white transition-colors"
                    title="Regenerate"
                  >
                    <RotateCw size={16} />
                  </button>
                </div>
              </Field>
            </div>
          </Section>
        )}

        {/* ── Appearance ────────────────────────────────────────────────── */}
        {activeTab === 'appearance' && (
          <Section id="appearance" title="Appearance" description="Customize the look and feel" icon={Palette}>
            <div className="space-y-4">
              <Field label="Theme">
                <div className="flex gap-3">
                  {(['dark', 'light', 'system'] as const).map((t) => (
                    <button
                      key={t}
                      onClick={() => setAppearance((s) => ({ ...s, theme: t }))}
                      className={`px-4 py-2 text-sm font-medium capitalize transition-colors ${
                        appearance.theme === t
                          ? 'bg-primary text-white'
                          : 'bg-background border border-border text-textMuted hover:text-white'
                      }`}
                    >
                      {t}
                    </button>
                  ))}
                </div>
              </Field>

              <Toggle
                label="Compact Mode"
                description="Reduce spacing and show more content"
                checked={appearance.compactMode}
                onChange={(v) => setAppearance((s) => ({ ...s, compactMode: v }))}
              />
              <Toggle
                label="Animations"
                description="Enable transition animations"
                checked={appearance.animations}
                onChange={(v) => setAppearance((s) => ({ ...s, animations: v }))}
              />
            </div>
          </Section>
        )}
      </div>
    </div>
  );
}
