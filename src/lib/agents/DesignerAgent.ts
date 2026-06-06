import { BaseAgent, type AgentTask, type AgentCapability, type AgentContext } from './BaseAgent';

export interface DesignAsset {
  id: string;
  name: string;
  type: 'wireframe' | 'mockup' | 'prototype' | 'icon' | 'illustration' | 'brand-asset';
  format: 'figma' | 'sketch' | 'svg' | 'png' | 'jpg' | 'gif';
  url?: string;
  metadata: {
    dimensions?: { width: number; height: number };
    colorPalette?: string[];
    tags: string[];
    createdAt: Date;
    version: number;
  };
}

export interface DesignSystem {
  name: string;
  version: string;
  components: Array<{
    name: string;
    category: 'atoms' | 'molecules' | 'organisms' | 'templates';
    variants: string[];
    states: string[];
    props: Record<string, any>;
  }>;
  tokens: {
    colors: Record<string, string>;
    typography: Record<string, any>;
    spacing: Record<string, string>;
    breakpoints: Record<string, string>;
  };
}

type DesignAgentConfig = {
  model?: string;
  temperature?: number;
  maxTokens?: number;
  systemPrompt?: string;
};

const DEFAULT_DARK_PALETTE = ['#191919', '#242424', '#F5F5F5', '#4F9CF9', '#22C55E'];
const DEFAULT_COMPONENTS = ['Button', 'Input', 'Card', 'Navigation', 'Modal'];

const toTitleCase = (value: string): string =>
  value
    .split(/[\s_-]+/)
    .filter(Boolean)
    .map(word => `${word.charAt(0).toUpperCase()}${word.slice(1).toLowerCase()}`)
    .join(' ');

const unique = <T,>(values: T[]): T[] => Array.from(new Set(values));

const normalizeWords = (value: string): string[] =>
  unique(
    value
      .toLowerCase()
      .replace(/[^a-z0-9\s-]/g, ' ')
      .split(/\s+/)
      .filter(word => word.length > 3)
  );

const clampText = (value: string, maxLength: number): string =>
  value.length <= maxLength ? value : `${value.slice(0, Math.max(0, maxLength - 3)).trim()}...`;

const svgDataUrl = (svg: string): string =>
  `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;

export class DesignerAgent extends BaseAgent {
  private designAssets: Map<string, DesignAsset> = new Map();
  private designSystems: Map<string, DesignSystem> = new Map();
  private sequence = 0;

  constructor(id: string, context: AgentContext, config: DesignAgentConfig = {}) {
    const capabilities: AgentCapability[] = [
      {
        name: 'ui_design',
        description: 'Create user interface designs, wireframes, and mockups',
        parameters: {
          tools: ['local-svg-generator', 'design-token-generator'],
          deliverables: ['wireframes', 'mockups', 'prototypes'],
          designSystems: true,
        },
      },
      {
        name: 'prototyping',
        description: 'Build interactive prototypes for user testing',
        parameters: {
          fidelity: ['low', 'medium', 'high'],
          interactions: ['click', 'hover', 'scroll', 'keyboard'],
        },
      },
      {
        name: 'visual_assets',
        description: 'Create visual assets, icons, and illustrations',
        parameters: {
          formats: ['SVG'],
          styles: ['flat', 'line', 'interface'],
        },
      },
      {
        name: 'user_experience',
        description: 'Design user flows and experience optimization',
        parameters: {
          methods: ['journey mapping', 'task flow analysis', 'heuristic review'],
        },
      },
      {
        name: 'brand_consistency',
        description: 'Ensure brand consistency across all design elements',
        parameters: {
          guidelines: ['color palette', 'typography', 'spacing', 'component states'],
        },
      },
    ];

    super(id, 'Designer Agent', 'designer', capabilities, context, config);
  }

  protected getDefaultSystemPrompt(): string {
    return `You are an expert Designer Agent specializing in user interface design and user experience.

Your core responsibilities include:
1. Creating wireframes, mockups, and high-fidelity designs
2. Building interactive prototypes for user testing
3. Developing and maintaining design systems
4. Creating visual assets including icons and illustrations
5. Ensuring brand consistency across all designs
6. Collaborating with frontend developers for implementation

All outputs should be concrete, accessible, responsive, and implementation-ready.`;
  }

  protected async executeTask(task: AgentTask): Promise<void> {
    task.status = 'in_progress';

    try {
      const taskHandlers: Record<string, () => Promise<any>> = {
        create_wireframes: () => this.createWireframes(task.description),
        design_mockups: () => this.designMockups(task.description),
        build_prototype: () => this.buildPrototype(task.description),
        create_design_system: () => this.createDesignSystem(task.description),
        create_visual_assets: () => this.createVisualAssets(task.description),
        conduct_user_research: () => this.conductUserResearch(task.description),
      };

      task.result = await (taskHandlers[task.title.toLowerCase()] ?? (() => this.handleGenericDesignTask(task)))();
      task.status = 'completed';
      task.completedAt = new Date();

      if (this.currentTasks.size === 1) {
        this.setStatus('idle');
      }
    } catch (error) {
      task.status = 'failed';
      task.error = error instanceof Error ? error.message : 'Unknown error';
      this.setStatus('error');
      throw error;
    }
  }

  async createWireframes(requirements: string): Promise<{
    wireframes: DesignAsset[];
    userFlows: Array<{ name: string; steps: string[]; screens: string[] }>;
    specifications: string;
  }> {
    const screens = this.deriveScreens(requirements);
    const wireframes = screens.map((screen, index) =>
      this.createAsset({
        name: `${screen} Wireframe`,
        type: 'wireframe',
        format: 'svg',
        tags: ['wireframe', ...normalizeWords(screen)],
        dimensions: index === 0 ? { width: 1200, height: 800 } : { width: 390, height: 844 },
        url: svgDataUrl(this.renderWireframeSvg(screen, requirements, index === 0 ? 'desktop' : 'mobile')),
      })
    );

    return {
      wireframes,
      userFlows: [
        {
          name: `${toTitleCase(normalizeWords(requirements)[0] ?? 'primary')} Flow`,
          steps: screens.map((screen, index) => `${index + 1}. ${screen}`),
          screens,
        },
      ],
      specifications: [
        `Requirements: ${requirements}`,
        `Screens: ${screens.join(', ')}`,
        `Navigation: ${screens.map(screen => screen.toLowerCase().replace(/\s+/g, '-')).join(' -> ')}`,
        'Accessibility: landmark regions, keyboard order, visible focus states, and semantic headings.',
      ].join('\n'),
    };
  }

  async designMockups(requirements: string): Promise<{
    mockups: DesignAsset[];
    designSpecs: Record<string, any>;
    colorPalette: string[];
  }> {
    const colorPalette = this.getColorPalette();
    const screens = this.deriveScreens(requirements);
    const mockups = screens.map(screen =>
      this.createAsset({
        name: `${screen} High-Fidelity Mockup`,
        type: 'mockup',
        format: 'svg',
        tags: ['mockup', 'dark-mode', ...normalizeWords(screen)],
        dimensions: { width: 1440, height: 1024 },
        colorPalette,
        url: svgDataUrl(this.renderMockupSvg(screen, requirements, colorPalette)),
      })
    );

    return {
      mockups,
      designSpecs: {
        colors: {
          canvas: colorPalette[0],
          surface: colorPalette[1],
          text: colorPalette[2],
          accent: colorPalette[3],
          success: colorPalette[4],
        },
        typography: {
          family: 'Inter, system-ui, sans-serif',
          scale: { body: '16px', compact: '14px', title: '24px', heading: '32px' },
        },
        spacing: { xs: '4px', sm: '8px', md: '16px', lg: '24px', xl: '32px' },
        components: DEFAULT_COMPONENTS,
        responsive: ['desktop', 'tablet', 'mobile'],
        accessibility: ['WCAG AA contrast', 'visible focus states', 'semantic region labels'],
      },
      colorPalette,
    };
  }

  async buildPrototype(requirements: string): Promise<{
    prototype: DesignAsset;
    interactions: Array<{ trigger: string; action: string; target: string }>;
    testingPlan: string;
  }> {
    const screens = this.deriveScreens(requirements);
    const interactions = screens.slice(1).map((screen, index) => ({
      trigger: `Primary action on ${screens[index]}`,
      action: 'navigate',
      target: screen,
    }));

    const prototype = this.createAsset({
      name: `${toTitleCase(normalizeWords(requirements)[0] ?? 'Interactive')} Prototype`,
      type: 'prototype',
      format: 'svg',
      tags: ['prototype', 'interactive', ...normalizeWords(requirements).slice(0, 3)],
      dimensions: { width: 1280, height: 900 },
      colorPalette: this.getColorPalette(),
      url: svgDataUrl(this.renderPrototypeSvg(screens, interactions)),
    });

    return {
      prototype,
      interactions: interactions.length > 0 ? interactions : [
        { trigger: 'Primary action', action: 'confirm', target: screens[0] },
      ],
      testingPlan: [
        'Validate that users can identify the primary action without instruction.',
        'Run keyboard-only navigation through every interactive element.',
        'Confirm responsive layout at mobile, tablet, and desktop breakpoints.',
      ].join(' '),
    };
  }

  async createDesignSystem(requirements: string): Promise<DesignSystem> {
    const keywords = normalizeWords(requirements);
    const palette = this.getColorPalette();
    const components = unique([...DEFAULT_COMPONENTS, ...keywords.slice(0, 3).map(toTitleCase)]).map((name, index) => ({
      name,
      category: (index < 2 ? 'atoms' : index < 4 ? 'molecules' : 'organisms') as 'atoms' | 'molecules' | 'organisms',
      variants: ['default', 'subtle', 'emphasis'],
      states: ['default', 'hover', 'focus', 'disabled'],
      props: {
        tone: 'neutral | accent | success | danger',
        density: 'compact | comfortable',
        responsive: true,
      },
    }));

    const designSystem: DesignSystem = {
      name: `${toTitleCase(keywords.slice(0, 2).join(' ') || 'Product')} Design System`,
      version: '1.0.0',
      components,
      tokens: {
        colors: {
          canvas: palette[0],
          surface: palette[1],
          text: palette[2],
          accent: palette[3],
          success: palette[4],
          border: '#3A3A3A',
        },
        typography: {
          fontFamily: 'Inter, system-ui, sans-serif',
          weights: { regular: 400, medium: 500, semibold: 600 },
          sizes: { xs: '12px', sm: '14px', md: '16px', lg: '20px', xl: '28px' },
        },
        spacing: {
          xs: '4px',
          sm: '8px',
          md: '16px',
          lg: '24px',
          xl: '32px',
          '2xl': '48px',
        },
        breakpoints: {
          sm: '640px',
          md: '768px',
          lg: '1024px',
          xl: '1280px',
        },
      },
    };

    this.designSystems.set(designSystem.name, designSystem);
    return designSystem;
  }

  async createVisualAssets(requirements: string): Promise<{
    assets: DesignAsset[];
    styleGuide: string;
  }> {
    const palette = this.getColorPalette();
    const keywords = normalizeWords(requirements);
    const assetNames = unique([
      `${toTitleCase(keywords[0] ?? 'Product')} Icon`,
      `${toTitleCase(keywords[1] ?? 'Workflow')} Illustration`,
      `${toTitleCase(keywords[2] ?? 'Brand')} Mark`,
    ]);

    const assets = assetNames.map((name, index) =>
      this.createAsset({
        name,
        type: index === 0 ? 'icon' : index === 1 ? 'illustration' : 'brand-asset',
        format: 'svg',
        tags: ['visual-asset', ...normalizeWords(name)],
        dimensions: index === 0 ? { width: 64, height: 64 } : { width: 320, height: 200 },
        colorPalette: palette,
        url: svgDataUrl(this.renderAssetSvg(name, palette, index)),
      })
    );

    return {
      assets,
      styleGuide: [
        `Use ${palette[0]} as the base canvas and ${palette[3]} for primary affordances.`,
        'Prefer simple geometric forms, high contrast, and consistent 2px strokes.',
        `Asset keywords: ${keywords.slice(0, 6).join(', ') || 'product, workflow, brand'}.`,
      ].join(' '),
    };
  }

  async conductUserResearch(requirements: string): Promise<{
    research: string;
    insights: string[];
    recommendations: string[];
  }> {
    const keywords = normalizeWords(requirements);
    const primarySubject = keywords.slice(0, 3).join(' ') || 'the requested workflow';
    const insights = [
      `Users need a clear first action for ${primarySubject}.`,
      'Dense workflows should expose status, ownership, and next steps in one scan.',
      'Mobile layouts need the same task completion path as desktop, with fewer simultaneous controls.',
    ];

    return {
      research: [
        `Heuristic user research plan for: ${requirements}`,
        'Method: task analysis, accessibility review, and scenario-based usability checks.',
        'Sample: primary users, secondary reviewers, and new-user onboarding scenarios.',
      ].join('\n'),
      insights,
      recommendations: [
        'Prioritize one visible primary action per screen.',
        'Use progressive disclosure for advanced settings and destructive actions.',
        'Track completion rate, time to first successful action, and support requests per workflow.',
      ],
    };
  }

  getAsset(assetId: string): DesignAsset | undefined {
    return this.designAssets.get(assetId);
  }

  getAllAssets(): DesignAsset[] {
    return Array.from(this.designAssets.values());
  }

  getDesignSystem(name: string): DesignSystem | undefined {
    return this.designSystems.get(name);
  }

  getAllDesignSystems(): DesignSystem[] {
    return Array.from(this.designSystems.values());
  }

  private async handleGenericDesignTask(task: AgentTask): Promise<string> {
    const system = await this.createDesignSystem(task.description);
    const mockups = await this.designMockups(task.description);

    return [
      `Design task completed: ${task.title}`,
      `System: ${system.name}`,
      `Mockups: ${mockups.mockups.map(mockup => mockup.name).join(', ')}`,
      `Priority: ${task.priority}`,
    ].join('\n');
  }

  private nextId(prefix: string): string {
    this.sequence += 1;
    return `${prefix}_${this.id}_${String(this.sequence).padStart(4, '0')}`;
  }

  private createAsset(input: {
    name: string;
    type: DesignAsset['type'];
    format: DesignAsset['format'];
    tags: string[];
    dimensions?: { width: number; height: number };
    colorPalette?: string[];
    url?: string;
  }): DesignAsset {
    const asset: DesignAsset = {
      id: this.nextId(input.type),
      name: input.name,
      type: input.type,
      format: input.format,
      url: input.url,
      metadata: {
        dimensions: input.dimensions,
        colorPalette: input.colorPalette,
        tags: unique(input.tags),
        createdAt: new Date(),
        version: 1,
      },
    };

    this.designAssets.set(asset.id, asset);
    return asset;
  }

  private getColorPalette(): string[] {
    const configuredPalette = this.context.resources?.colorPalette;
    return Array.isArray(configuredPalette) && configuredPalette.length >= 3
      ? unique([...configuredPalette, ...DEFAULT_DARK_PALETTE])
      : DEFAULT_DARK_PALETTE;
  }

  private deriveScreens(requirements: string): string[] {
    const words = normalizeWords(requirements);
    const inferred = [
      words.includes('dashboard') ? 'Dashboard Overview' : undefined,
      words.includes('onboarding') || words.includes('signup') ? 'Onboarding' : undefined,
      words.includes('settings') ? 'Settings' : undefined,
      words.includes('workflow') || words.includes('automation') ? 'Workflow Detail' : undefined,
      words.includes('analytics') || words.includes('report') ? 'Analytics' : undefined,
    ].filter((screen): screen is string => Boolean(screen));

    return unique(['Landing', ...inferred, 'Success State']).slice(0, 5);
  }

  private renderWireframeSvg(screen: string, requirements: string, layout: 'desktop' | 'mobile'): string {
    const dimensions = layout === 'desktop' ? { width: 1200, height: 800 } : { width: 390, height: 844 };
    const navWidth = layout === 'desktop' ? 220 : 350;
    const contentX = layout === 'desktop' ? 260 : 20;
    const contentWidth = dimensions.width - contentX - 20;

    return `<svg width="${dimensions.width}" height="${dimensions.height}" xmlns="http://www.w3.org/2000/svg">
  <rect width="100%" height="100%" fill="#f4f4f5"/>
  <rect x="20" y="20" width="${navWidth}" height="64" rx="8" fill="#d4d4d8" stroke="#71717a"/>
  <text x="40" y="58" font-family="Arial" font-size="18" fill="#27272a">${screen}</text>
  <rect x="${contentX}" y="112" width="${contentWidth}" height="120" rx="8" fill="#e4e4e7" stroke="#71717a"/>
  <rect x="${contentX}" y="256" width="${Math.floor(contentWidth * 0.48)}" height="180" rx="8" fill="#e4e4e7" stroke="#71717a"/>
  <rect x="${contentX + Math.floor(contentWidth * 0.52)}" y="256" width="${Math.floor(contentWidth * 0.48)}" height="180" rx="8" fill="#e4e4e7" stroke="#71717a"/>
  <rect x="${contentX}" y="464" width="${contentWidth}" height="96" rx="8" fill="#d4d4d8" stroke="#71717a"/>
  <text x="${contentX + 24}" y="158" font-family="Arial" font-size="14" fill="#52525b">${clampText(requirements, 72)}</text>
</svg>`;
  }

  private renderMockupSvg(screen: string, requirements: string, palette: string[]): string {
    return `<svg width="1440" height="1024" xmlns="http://www.w3.org/2000/svg">
  <rect width="100%" height="100%" fill="${palette[0]}"/>
  <rect x="32" y="32" width="280" height="960" rx="12" fill="${palette[1]}"/>
  <rect x="344" y="32" width="1064" height="168" rx="12" fill="#2F2F2F"/>
  <rect x="344" y="232" width="512" height="296" rx="12" fill="#242424" stroke="#3A3A3A"/>
  <rect x="896" y="232" width="512" height="296" rx="12" fill="#242424" stroke="#3A3A3A"/>
  <rect x="344" y="560" width="1064" height="320" rx="12" fill="#242424" stroke="#3A3A3A"/>
  <text x="384" y="102" font-family="Inter, Arial" font-size="34" font-weight="700" fill="${palette[2]}">${screen}</text>
  <text x="384" y="148" font-family="Inter, Arial" font-size="18" fill="#D4D4D4">${clampText(requirements, 110)}</text>
  <rect x="1200" y="96" width="144" height="44" rx="8" fill="${palette[3]}"/>
  <text x="1232" y="124" font-family="Inter, Arial" font-size="15" fill="#0B1220">Primary</text>
</svg>`;
  }

  private renderPrototypeSvg(
    screens: string[],
    interactions: Array<{ trigger: string; action: string; target: string }>
  ): string {
    const nodes = screens.map((screen, index) => {
      const x = 80 + index * 210;
      return `<rect x="${x}" y="120" width="160" height="84" rx="10" fill="#242424" stroke="#4F9CF9"/>
  <text x="${x + 80}" y="168" text-anchor="middle" font-family="Inter, Arial" font-size="14" fill="#F5F5F5">${screen}</text>`;
    });
    const arrows = interactions.map((_, index) => {
      const x = 240 + index * 210;
      return `<line x1="${x}" y1="162" x2="${x + 50}" y2="162" stroke="#22C55E" stroke-width="3" marker-end="url(#arrow)"/>`;
    });

    return `<svg width="1280" height="900" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <marker id="arrow" markerWidth="10" markerHeight="10" refX="8" refY="3" orient="auto">
      <path d="M0,0 L0,6 L9,3 z" fill="#22C55E"/>
    </marker>
  </defs>
  <rect width="100%" height="100%" fill="#191919"/>
  <text x="80" y="72" font-family="Inter, Arial" font-size="28" fill="#F5F5F5">Interactive Prototype Flow</text>
  ${nodes.join('\n  ')}
  ${arrows.join('\n  ')}
</svg>`;
  }

  private renderAssetSvg(name: string, palette: string[], index: number): string {
    const shapes = [
      `<circle cx="32" cy="32" r="24" fill="${palette[3]}"/><path d="M22 34l7 7 15-18" stroke="${palette[2]}" stroke-width="5" fill="none"/>`,
      `<rect x="24" y="28" width="272" height="144" rx="20" fill="${palette[1]}" stroke="${palette[3]}" stroke-width="4"/><circle cx="92" cy="100" r="34" fill="${palette[4]}"/><rect x="148" y="72" width="112" height="18" rx="9" fill="${palette[2]}"/><rect x="148" y="110" width="88" height="14" rx="7" fill="#A3A3A3"/>`,
      `<rect x="16" y="16" width="168" height="168" rx="36" fill="${palette[0]}" stroke="${palette[3]}" stroke-width="8"/><text x="100" y="118" text-anchor="middle" font-family="Inter, Arial" font-size="44" font-weight="700" fill="${palette[2]}">${name.charAt(0)}</text>`,
    ];
    const dimensions = index === 0 ? { width: 64, height: 64 } : { width: 320, height: 200 };

    return `<svg width="${dimensions.width}" height="${dimensions.height}" xmlns="http://www.w3.org/2000/svg">
  <rect width="100%" height="100%" fill="transparent"/>
  ${shapes[index] ?? shapes[0]}
</svg>`;
  }
}
