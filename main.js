var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// main.ts
var main_exports = {};
__export(main_exports, {
  default: () => ObsidianComponentsPlugin
});
module.exports = __toCommonJS(main_exports);
var import_obsidian6 = require("obsidian");

// src/types/index.ts
var DEFAULT_SETTINGS = {
  enableVisualEditor: true,
  defaultComponentStyle: "auto",
  customComponentsPath: "components",
  showOnStartup: false,
  dashboardColumns: 4
};

// src/framework/ComponentRegistry.ts
var ComponentRegistryClass = class {
  constructor() {
    this.components = /* @__PURE__ */ new Map();
  }
  register(component) {
    if (this.components.has(component.type)) {
      console.warn(`Component type "${component.type}" is already registered. Overwriting.`);
    }
    this.components.set(component.type, component);
  }
  get(type) {
    return this.components.get(type);
  }
  getAll() {
    return Array.from(this.components.values());
  }
  getByCategory(category) {
    return this.getAll().filter((c) => c.category === category);
  }
  getMeta(type) {
    const component = this.get(type);
    if (!component)
      return void 0;
    return {
      type: component.type,
      name: component.name,
      category: component.category,
      icon: component.icon,
      description: component.description
    };
  }
  getAllMeta() {
    return this.getAll().map((c) => ({
      type: c.type,
      name: c.name,
      category: c.category,
      icon: c.icon,
      description: c.description
    }));
  }
  has(type) {
    return this.components.has(type);
  }
  unregister(type) {
    return this.components.delete(type);
  }
  clear() {
    this.components.clear();
  }
};
var ComponentRegistry = new ComponentRegistryClass();

// src/framework/ComponentParser.ts
var ComponentParser = class {
  // Parse component block content
  static parse(source) {
    try {
      const lines = source.trim().split("\n");
      const result = {};
      let currentKey = "";
      let inProps = false;
      let propsIndent = 0;
      for (const line of lines) {
        if (!line.trim())
          continue;
        const indent = line.search(/\S/);
        if (indent === 0 && line.includes(":")) {
          const [key, ...valueParts] = line.split(":");
          const value = valueParts.join(":").trim();
          if (key.trim() === "props") {
            inProps = true;
            propsIndent = 0;
            result.props = {};
          } else if (value) {
            result[key.trim()] = this.parseValue(value);
            inProps = false;
          }
        } else if (inProps) {
          const propLine = line.trim();
          if (propLine.includes(":")) {
            const [key, ...valueParts] = line.split(":");
            const value = valueParts.join(":").trim();
            const cleanKey = key.trim();
            result.props[cleanKey] = this.parseValue(value);
          }
        }
      }
      if (!result.type) {
        return null;
      }
      return {
        type: result.type,
        props: result.props || {},
        source
      };
    } catch (e) {
      console.error("Failed to parse component:", e);
      return null;
    }
  }
  static parseValue(value) {
    if (!value)
      return "";
    value = value.trim();
    if (value.startsWith('"') && value.endsWith('"') || value.startsWith("'") && value.endsWith("'")) {
      return value.slice(1, -1);
    }
    if (value === "true")
      return true;
    if (value === "false")
      return false;
    const num = Number(value);
    if (!isNaN(num))
      return num;
    return value;
  }
  // Render a parsed component
  static render(parsed, id) {
    const component = ComponentRegistry.get(parsed.type);
    if (!component) {
      console.warn(`Unknown component type: ${parsed.type}`);
      return this.renderError(parsed.type);
    }
    const props2 = {
      id: id || component.generateId(),
      type: parsed.type,
      ...component.getDefaultProps(),
      ...parsed.props
    };
    return component.render(props2);
  }
  // Render error placeholder
  static renderError(type) {
    const div = document.createElement("div");
    div.className = "component-error";
    div.textContent = `Unknown component: ${type}`;
    return div;
  }
  // Serialize component to YAML string
  static serialize(props2) {
    const lines = [
      `type: ${props2.type}`,
      "props:"
    ];
    for (const [key, value] of Object.entries(props2)) {
      if (key === "id" || key === "type")
        continue;
      const serialized = this.serializeValue(value);
      lines.push(`  ${key}: ${serialized}`);
    }
    return lines.join("\n");
  }
  static serializeValue(value) {
    if (typeof value === "string") {
      if (value.includes(":") || value.includes("\n") || value.includes('"')) {
        return `"${value.replace(/"/g, '\\"')}"`;
      }
      return value;
    }
    if (typeof value === "boolean")
      return value ? "true" : "false";
    if (typeof value === "number")
      return String(value);
    if (value === null || value === void 0)
      return '""';
    return JSON.stringify(value);
  }
};

// src/components/base.ts
var BaseComponent = class {
  // Generate unique ID
  generateId() {
    return `comp_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }
  // Create wrapper element with data attributes
  createWrapper(props2) {
    const wrapper2 = document.createElement("div");
    wrapper2.className = "obsidian-component";
    wrapper2.setAttribute("data-component-id", props2.id);
    wrapper2.setAttribute("data-component-type", props2.type);
    return wrapper2;
  }
  // Get default props
  getDefaultProps() {
    const config = this.getEditorConfig();
    const defaults = {};
    for (const prop of config.properties) {
      if (prop.default !== void 0) {
        defaults[prop.name] = prop.default;
      }
    }
    return defaults;
  }
};

// src/framework/CustomComponent.ts
var CustomComponent = class _CustomComponent extends BaseComponent {
  constructor(definition) {
    super();
    this.category = "custom";
    this.icon = "puzzle";
    this.description = "Custom component";
    this.definition = definition;
    this.type = `custom_${definition.name.toLowerCase().replace(/\s+/g, "_")}`;
    this.name = definition.name;
    this.description = `Custom component: ${definition.name}`;
    this.editorConfig = {
      properties: definition.props.map((p) => ({
        name: p.name,
        type: p.type === "color" ? "color" : p.type === "number" ? "number" : p.type === "boolean" ? "boolean" : "string",
        label: p.name.charAt(0).toUpperCase() + p.name.slice(1),
        default: p.default
      }))
    };
  }
  render(props2) {
    const wrapper2 = this.createWrapper(props2);
    const template = this.definition.template;
    if (typeof template === "string") {
      wrapper2.innerHTML = this.interpolate(template, props2);
    } else {
      const element = this.renderNode(template, props2);
      if (element)
        wrapper2.appendChild(element);
    }
    if (this.definition.styles) {
      const styleEl = document.createElement("style");
      styleEl.textContent = this.definition.styles;
      wrapper2.prepend(styleEl);
    }
    return wrapper2;
  }
  renderNode(node, props2) {
    const element = document.createElement(node.tag);
    if (node.class) {
      element.className = this.interpolate(node.class, props2);
    }
    if (node.style) {
      for (const [key, value] of Object.entries(node.style)) {
        element.style.setProperty(key, this.interpolate(value, props2));
      }
    }
    if (node.attributes) {
      for (const [key, value] of Object.entries(node.attributes)) {
        element.setAttribute(key, this.interpolate(value, props2));
      }
    }
    if (node.content) {
      if (typeof node.content === "string") {
        element.innerHTML = this.interpolate(node.content, props2);
      } else if (Array.isArray(node.content)) {
        for (const child of node.content) {
          const childEl = this.renderNode(child, props2);
          if (childEl)
            element.appendChild(childEl);
        }
      }
    }
    return element;
  }
  interpolate(template, props2) {
    return template.replace(/\{\{(\w+)\}\}/g, (match, key) => {
      return props2[key] !== void 0 ? String(props2[key]) : match;
    });
  }
  getEditorConfig() {
    return this.editorConfig;
  }
  static fromYaml(yaml) {
    try {
      const definition = this.parseYaml(yaml);
      if (!definition || !definition.name) {
        return null;
      }
      return new _CustomComponent(definition);
    } catch (e) {
      console.error("Failed to parse custom component:", e);
      return null;
    }
  }
  static parseYaml(yaml) {
    const lines = yaml.trim().split("\n");
    const result = { props: [] };
    let currentSection = "";
    let currentProp = null;
    let inTemplate = false;
    let templateLines = [];
    for (const line of lines) {
      const trimmed = line.trim();
      const indent = line.search(/\S/);
      if (indent === 0 && line.includes(":")) {
        if (currentSection === "props" && currentProp) {
          result.props.push(currentProp);
          currentProp = null;
        }
        const [key, ...valueParts] = line.split(":");
        const value = valueParts.join(":").trim();
        if (key.trim() === "template") {
          inTemplate = true;
          templateLines = [];
          result.template = "";
        } else if (key.trim() === "props") {
          currentSection = "props";
          inTemplate = false;
        } else if (key.trim() === "styles") {
          currentSection = "styles";
          inTemplate = false;
          result.styles = "";
        } else if (value) {
          result[key.trim()] = this.parseValue(value);
          inTemplate = false;
        }
      } else if (inTemplate) {
        templateLines.push(line);
      } else if (currentSection === "props" && trimmed.startsWith("-")) {
        if (currentProp) {
          result.props.push(currentProp);
        }
        currentProp = { name: trimmed.slice(1).trim() };
      } else if (currentSection === "props" && currentProp && trimmed.includes(":")) {
        const [key, ...valueParts] = trimmed.split(":");
        currentProp[key.trim()] = this.parseValue(valueParts.join(":").trim());
      } else if (currentSection === "styles") {
        result.styles = (result.styles || "") + line + "\n";
      }
    }
    if (currentProp) {
      result.props.push(currentProp);
    }
    if (templateLines.length > 0) {
      result.template = templateLines.join("\n").trim();
    }
    return result;
  }
  static parseValue(value) {
    if (!value)
      return "";
    value = value.trim();
    if (value.startsWith('"') && value.endsWith('"') || value.startsWith("'") && value.endsWith("'")) {
      return value.slice(1, -1);
    }
    if (value === "true")
      return true;
    if (value === "false")
      return false;
    const num = Number(value);
    if (!isNaN(num))
      return num;
    return value;
  }
};

// src/services/DashboardService.ts
var import_obsidian = require("obsidian");

// src/types/dashboard.ts
var DEFAULT_GRID_LAYOUT = {
  columns: 4,
  rowHeight: 80,
  gap: 12,
  maxRows: 0
};
var DEFAULT_DASHBOARD_SETTINGS = {
  showTitle: true,
  background: "transparent",
  fullWidth: false
};
var WIDGET_DEFINITIONS = [
  // Basic
  { type: "clock", name: "Clock", icon: "clock", category: "basic", description: "Display current time", defaultSize: { w: 2, h: 2 } },
  { type: "button", name: "Button", icon: "square", category: "basic", description: "Interactive button", defaultSize: { w: 1, h: 1 } },
  { type: "card", name: "Card", icon: "layout", category: "basic", description: "Card container", defaultSize: { w: 2, h: 2 } },
  { type: "quote", name: "Quote", icon: "quote", category: "basic", description: "Daily quote", defaultSize: { w: 2, h: 1 } },
  // Links
  { type: "quicklinks", name: "Quick Links", icon: "link", category: "links", description: "Quick navigation links", defaultSize: { w: 2, h: 2 } },
  { type: "recent", name: "Recent Files", icon: "history", category: "links", description: "Recently opened files", defaultSize: { w: 2, h: 3 } },
  { type: "favorites", name: "Favorites", icon: "star", category: "links", description: "Favorite notes", defaultSize: { w: 2, h: 2 } },
  // Info
  { type: "weather", name: "Weather", icon: "cloud", category: "info", description: "Weather information", defaultSize: { w: 2, h: 2 } },
  { type: "notes", name: "Notes Preview", icon: "file-text", category: "info", description: "Preview a note", defaultSize: { w: 3, h: 3 } },
  { type: "search", name: "Search", icon: "search", category: "info", description: "Quick search box", defaultSize: { w: 2, h: 1 } },
  // Content
  { type: "calendar", name: "Calendar", icon: "calendar", category: "content", description: "Monthly calendar", defaultSize: { w: 3, h: 3 } },
  { type: "timeline", name: "Timeline", icon: "trending-up", category: "content", description: "Timeline display", defaultSize: { w: 3, h: 3 } },
  { type: "tasklist", name: "Task List", icon: "check-square", category: "content", description: "Task checklist", defaultSize: { w: 2, h: 3 } },
  { type: "markdown", name: "Markdown", icon: "file", category: "content", description: "Markdown content", defaultSize: { w: 3, h: 2 } },
  // Charts
  { type: "chart", name: "Chart", icon: "bar-chart", category: "charts", description: "Data chart", defaultSize: { w: 3, h: 2 } },
  { type: "table", name: "Table", icon: "table", category: "charts", description: "Data table", defaultSize: { w: 3, h: 3 } },
  { type: "stats", name: "Stats", icon: "pie-chart", category: "charts", description: "Statistics cards", defaultSize: { w: 3, h: 2 } },
  { type: "progress", name: "Progress", icon: "activity", category: "charts", description: "Progress indicator", defaultSize: { w: 2, h: 1 } },
  // Habits
  { type: "habittracker", name: "Habit Tracker", icon: "target", category: "habits", description: "Daily habit tracking", defaultSize: { w: 3, h: 3 } },
  { type: "streak", name: "Streak Calendar", icon: "flame", category: "habits", description: "Habit streak heatmap", defaultSize: { w: 4, h: 3 } },
  { type: "weeklystats", name: "Weekly Stats", icon: "bar-chart-2", category: "habits", description: "Weekly statistics", defaultSize: { w: 3, h: 2 } },
  // Gallery
  { type: "gallery", name: "Gallery", icon: "image", category: "gallery", description: "Image waterfall", defaultSize: { w: 4, h: 4 } },
  { type: "recentimages", name: "Recent Images", icon: "image", category: "gallery", description: "Recently added images", defaultSize: { w: 3, h: 3 } }
];

// src/services/DashboardService.ts
var DATA_FILE = "dashboards.json";
var DashboardService = class {
  constructor(app, plugin) {
    this.saveTimeout = null;
    this.app = app;
    this.plugin = plugin;
    this.dataPath = `${plugin.manifest.dir}/${DATA_FILE}`;
    this.state = {
      dashboards: [],
      activeDashboardId: null,
      defaultDashboardId: null
    };
  }
  // Initialize service and load data
  async initialize() {
    await this.load();
  }
  // Load dashboards from file
  async load() {
    try {
      const adapter = this.app.vault.adapter;
      if (await adapter.exists(this.dataPath)) {
        const content = await adapter.read(this.dataPath);
        const data = JSON.parse(content);
        if (data.dashboards) {
          this.state = {
            dashboards: data.dashboards || [],
            activeDashboardId: data.activeDashboardId || null,
            defaultDashboardId: data.defaultDashboardId || null
          };
        } else {
          this.state = {
            dashboards: data.widgets ? [{
              id: "dash_default",
              name: "Dashboard",
              layout: data.layout || DEFAULT_GRID_LAYOUT,
              widgets: data.widgets || [],
              settings: DEFAULT_DASHBOARD_SETTINGS,
              createdAt: (/* @__PURE__ */ new Date()).toISOString(),
              updatedAt: (/* @__PURE__ */ new Date()).toISOString()
            }] : [],
            activeDashboardId: "dash_default",
            defaultDashboardId: "dash_default"
          };
        }
        if (this.state.dashboards.length === 0) {
          await this.createDefaultDashboard();
        }
        if (!this.state.activeDashboardId && this.state.dashboards.length > 0) {
          this.state.activeDashboardId = this.state.dashboards[0].id;
        }
      } else {
        await this.createDefaultDashboard();
      }
    } catch (e) {
      console.error("Failed to load dashboards:", e);
      await this.createDefaultDashboard();
    }
  }
  // Create default dashboard
  async createDefaultDashboard() {
    const dashboard = this.createDashboard("Home", "home");
    this.state.dashboards = [dashboard];
    this.state.activeDashboardId = dashboard.id;
    this.state.defaultDashboardId = dashboard.id;
    await this.save();
  }
  // Save dashboards to file (debounced)
  async save() {
    if (this.saveTimeout) {
      clearTimeout(this.saveTimeout);
    }
    this.saveTimeout = setTimeout(async () => {
      await this._saveNow();
    }, 500);
  }
  // Save immediately
  async _saveNow() {
    try {
      const adapter = this.app.vault.adapter;
      const data = JSON.stringify(this.state, null, 2);
      await adapter.write(this.dataPath, data);
    } catch (e) {
      console.error("Failed to save dashboards:", e);
      new import_obsidian.Notice("Failed to save dashboard");
    }
  }
  // Get all dashboards
  getDashboards() {
    return this.state.dashboards;
  }
  // Get active dashboard
  getActiveDashboard() {
    if (!this.state.activeDashboardId)
      return null;
    return this.state.dashboards.find((d) => d.id === this.state.activeDashboardId) || null;
  }
  // Get dashboard by ID
  getDashboard(id) {
    return this.state.dashboards.find((d) => d.id === id) || null;
  }
  // Set active dashboard
  async setActiveDashboard(id) {
    if (this.state.dashboards.find((d) => d.id === id)) {
      this.state.activeDashboardId = id;
      await this.save();
    }
  }
  // Create new dashboard
  createDashboard(name, icon) {
    const id = `dash_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    const now = (/* @__PURE__ */ new Date()).toISOString();
    const dashboard = {
      id,
      name,
      icon: icon || "layout-dashboard",
      layout: { ...DEFAULT_GRID_LAYOUT },
      widgets: [],
      settings: { ...DEFAULT_DASHBOARD_SETTINGS },
      createdAt: now,
      updatedAt: now
    };
    return dashboard;
  }
  // Add dashboard
  async addDashboard(dashboard) {
    this.state.dashboards.push(dashboard);
    await this.save();
  }
  // Update dashboard
  async updateDashboard(id, updates) {
    const index = this.state.dashboards.findIndex((d) => d.id === id);
    if (index !== -1) {
      this.state.dashboards[index] = {
        ...this.state.dashboards[index],
        ...updates,
        updatedAt: (/* @__PURE__ */ new Date()).toISOString()
      };
      await this.save();
    }
  }
  // Delete dashboard
  async deleteDashboard(id) {
    if (this.state.dashboards.length <= 1) {
      new import_obsidian.Notice("Cannot delete the last dashboard");
      return false;
    }
    const index = this.state.dashboards.findIndex((d) => d.id === id);
    if (index !== -1) {
      this.state.dashboards.splice(index, 1);
      if (this.state.activeDashboardId === id) {
        this.state.activeDashboardId = this.state.dashboards[0]?.id || null;
      }
      if (this.state.defaultDashboardId === id) {
        this.state.defaultDashboardId = this.state.dashboards[0]?.id || null;
      }
      await this.save();
      return true;
    }
    return false;
  }
  // Duplicate dashboard
  async duplicateDashboard(id) {
    const original = this.getDashboard(id);
    if (!original)
      return null;
    const newDashboard = this.createDashboard(`${original.name} (Copy)`, original.icon);
    newDashboard.layout = { ...original.layout };
    newDashboard.widgets = original.widgets.map((w) => ({
      ...w,
      id: `widget_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
    }));
    newDashboard.settings = { ...original.settings };
    await this.addDashboard(newDashboard);
    return newDashboard;
  }
  // === Widget Operations ===
  // Get widgets from active dashboard
  getWidgets() {
    const dashboard = this.getActiveDashboard();
    return dashboard?.widgets || [];
  }
  // Add widget
  async addWidget(widget) {
    const dashboard = this.getActiveDashboard();
    if (!dashboard)
      return;
    dashboard.widgets.push(widget);
    dashboard.updatedAt = (/* @__PURE__ */ new Date()).toISOString();
    await this.save();
  }
  // Update widget
  async updateWidget(widgetId, updates) {
    const dashboard = this.getActiveDashboard();
    if (!dashboard)
      return;
    const index = dashboard.widgets.findIndex((w) => w.id === widgetId);
    if (index !== -1) {
      dashboard.widgets[index] = {
        ...dashboard.widgets[index],
        ...updates
      };
      dashboard.updatedAt = (/* @__PURE__ */ new Date()).toISOString();
      await this.save();
    }
  }
  // Update widget position
  async updateWidgetPosition(widgetId, position) {
    await this.updateWidget(widgetId, { position });
  }
  // Delete widget
  async deleteWidget(widgetId) {
    const dashboard = this.getActiveDashboard();
    if (!dashboard)
      return;
    dashboard.widgets = dashboard.widgets.filter((w) => w.id !== widgetId);
    dashboard.updatedAt = (/* @__PURE__ */ new Date()).toISOString();
    await this.save();
  }
  // Get widget by ID
  getWidget(widgetId) {
    const dashboard = this.getActiveDashboard();
    if (!dashboard)
      return null;
    return dashboard.widgets.find((w) => w.id === widgetId) || null;
  }
  // === Layout Operations ===
  // Update layout settings
  async updateLayout(layout) {
    const dashboard = this.getActiveDashboard();
    if (!dashboard)
      return;
    dashboard.layout = { ...dashboard.layout, ...layout };
    dashboard.updatedAt = (/* @__PURE__ */ new Date()).toISOString();
    await this.save();
  }
  // Auto-arrange widgets
  async autoArrange() {
    const dashboard = this.getActiveDashboard();
    if (!dashboard)
      return;
    dashboard.widgets.sort((a, b) => {
      if (a.position.y !== b.position.y)
        return a.position.y - b.position.y;
      return a.position.x - b.position.x;
    });
    let currentY = 0;
    for (const widget of dashboard.widgets) {
      widget.position.y = currentY;
      currentY += widget.position.h;
    }
    dashboard.updatedAt = (/* @__PURE__ */ new Date()).toISOString();
    await this.save();
  }
  // Export dashboard to JSON
  exportDashboard(id) {
    const dashboard = id ? this.getDashboard(id) : this.getActiveDashboard();
    if (!dashboard)
      return "{}";
    return JSON.stringify(dashboard, null, 2);
  }
  // Import dashboard from JSON
  async importDashboard(json) {
    try {
      const data = JSON.parse(json);
      const dashboard = this.createDashboard(data.name || "Imported", data.icon);
      dashboard.layout = data.layout || DEFAULT_GRID_LAYOUT;
      dashboard.widgets = (data.widgets || []).map((w) => ({
        ...w,
        id: `widget_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
      }));
      dashboard.settings = data.settings || DEFAULT_DASHBOARD_SETTINGS;
      await this.addDashboard(dashboard);
      return dashboard;
    } catch (e) {
      console.error("Failed to import dashboard:", e);
      return null;
    }
  }
};

// src/types/habits.ts
var DEFAULT_HABIT_COLOR = "#7C3AED";

// src/services/HabitService.ts
var HABITS_FILE = "habits.json";
var RECORDS_FILE = "habit-records.json";
var HabitService = class {
  constructor(app, plugin) {
    this.saveTimeout = null;
    this.app = app;
    this.plugin = plugin;
    this.dataPath = plugin.manifest.dir || "";
    this.state = {
      habits: [],
      records: []
    };
  }
  async initialize() {
    await this.load();
  }
  async load() {
    try {
      const adapter = this.app.vault.adapter;
      const habitsPath = `${this.dataPath}/${HABITS_FILE}`;
      const recordsPath = `${this.dataPath}/${RECORDS_FILE}`;
      if (await adapter.exists(habitsPath)) {
        const content = await adapter.read(habitsPath);
        const data = JSON.parse(content);
        this.state.habits = data.habits || [];
      }
      if (await adapter.exists(recordsPath)) {
        const content = await adapter.read(recordsPath);
        const data = JSON.parse(content);
        this.state.records = data.records || [];
      }
    } catch (e) {
      console.error("Failed to load habits:", e);
      this.state = { habits: [], records: [] };
    }
  }
  async save() {
    if (this.saveTimeout) {
      clearTimeout(this.saveTimeout);
    }
    this.saveTimeout = setTimeout(() => this._saveNow(), 500);
  }
  async _saveNow() {
    try {
      const adapter = this.app.vault.adapter;
      await adapter.write(
        `${this.dataPath}/${HABITS_FILE}`,
        JSON.stringify({ habits: this.state.habits }, null, 2)
      );
      await adapter.write(
        `${this.dataPath}/${RECORDS_FILE}`,
        JSON.stringify({ records: this.state.records }, null, 2)
      );
    } catch (e) {
      console.error("Failed to save habits:", e);
    }
  }
  // === Habit CRUD ===
  getHabits(includeArchived = false) {
    return includeArchived ? this.state.habits : this.state.habits.filter((h) => !h.archived);
  }
  getHabit(id) {
    return this.state.habits.find((h) => h.id === id);
  }
  createHabit(data) {
    const now = (/* @__PURE__ */ new Date()).toISOString();
    const habit = {
      id: `habit_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      name: data.name || "New Habit",
      description: data.description,
      icon: data.icon || "\u{1F3AF}",
      color: data.color || DEFAULT_HABIT_COLOR,
      frequency: data.frequency || "daily",
      customDays: data.customDays,
      target: data.target || 1,
      unit: data.unit,
      reminder: data.reminder,
      startDate: data.startDate || (/* @__PURE__ */ new Date()).toISOString().split("T")[0],
      archived: false,
      order: this.state.habits.length,
      createdAt: now
    };
    this.state.habits.push(habit);
    this.save();
    return habit;
  }
  updateHabit(id, updates) {
    const index = this.state.habits.findIndex((h) => h.id === id);
    if (index !== -1) {
      this.state.habits[index] = {
        ...this.state.habits[index],
        ...updates
      };
      this.save();
      return this.state.habits[index];
    }
    return void 0;
  }
  deleteHabit(id) {
    const index = this.state.habits.findIndex((h) => h.id === id);
    if (index !== -1) {
      this.state.habits.splice(index, 1);
      this.state.records = this.state.records.filter((r) => r.habitId !== id);
      this.save();
      return true;
    }
    return false;
  }
  archiveHabit(id) {
    this.updateHabit(id, { archived: true });
  }
  unarchiveHabit(id) {
    this.updateHabit(id, { archived: false });
  }
  reorderHabits(habitIds) {
    for (let i = 0; i < habitIds.length; i++) {
      const habit = this.state.habits.find((h) => h.id === habitIds[i]);
      if (habit) {
        habit.order = i;
      }
    }
    this.save();
  }
  // === Record Operations ===
  getRecords(habitId, date) {
    let records = this.state.records;
    if (habitId) {
      records = records.filter((r) => r.habitId === habitId);
    }
    if (date) {
      records = records.filter((r) => r.date === date);
    }
    return records;
  }
  getRecord(habitId, date) {
    return this.state.records.find((r) => r.habitId === habitId && r.date === date);
  }
  getTodayRecords() {
    const today = (/* @__PURE__ */ new Date()).toISOString().split("T")[0];
    return this.getRecords(void 0, today);
  }
  logHabit(habitId, value = 1, note) {
    const today = (/* @__PURE__ */ new Date()).toISOString().split("T")[0];
    const habit = this.getHabit(habitId);
    let record = this.getRecord(habitId, today);
    if (record) {
      record.value = value;
      record.completed = habit ? value >= habit.target : value > 0;
      record.note = note;
      record.timestamp = (/* @__PURE__ */ new Date()).toISOString();
    } else {
      record = {
        id: `record_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        habitId,
        date: today,
        value,
        completed: habit ? value >= habit.target : value > 0,
        note,
        timestamp: (/* @__PURE__ */ new Date()).toISOString()
      };
      this.state.records.push(record);
    }
    this.save();
    return record;
  }
  incrementHabit(habitId, delta = 1) {
    const today = (/* @__PURE__ */ new Date()).toISOString().split("T")[0];
    const current = this.getRecord(habitId, today);
    const newValue = (current?.value || 0) + delta;
    return this.logHabit(habitId, Math.max(0, newValue), current?.note);
  }
  toggleHabit(habitId) {
    const today = (/* @__PURE__ */ new Date()).toISOString().split("T")[0];
    const current = this.getRecord(habitId, today);
    if (current?.completed) {
      return this.logHabit(habitId, 0);
    } else {
      const habit = this.getHabit(habitId);
      return this.logHabit(habitId, habit?.target || 1);
    }
  }
  deleteRecord(recordId) {
    this.state.records = this.state.records.filter((r) => r.id !== recordId);
    this.save();
  }
  // === Statistics ===
  getStats(habitId) {
    const habit = this.getHabit(habitId);
    const records = this.getRecords(habitId).sort(
      (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()
    );
    let currentStreak = 0;
    let longestStreak = 0;
    let tempStreak = 0;
    const today = /* @__PURE__ */ new Date();
    today.setHours(0, 0, 0, 0);
    const sortedRecords = [...records].sort(
      (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
    );
    for (let i = 0; i < sortedRecords.length; i++) {
      const record = sortedRecords[i];
      const recordDate = new Date(record.date);
      recordDate.setHours(0, 0, 0, 0);
      const expectedDate = new Date(today);
      expectedDate.setDate(expectedDate.getDate() - i);
      if (record.completed && recordDate.getTime() === expectedDate.getTime()) {
        currentStreak++;
      } else if (!record.completed && i === 0) {
        continue;
      } else {
        break;
      }
    }
    for (const record of records) {
      if (record.completed) {
        tempStreak++;
        longestStreak = Math.max(longestStreak, tempStreak);
      } else {
        tempStreak = 0;
      }
    }
    const totalCompleted = records.filter((r) => r.completed).length;
    const totalDays = records.length;
    const completionRate = totalDays > 0 ? totalCompleted / totalDays * 100 : 0;
    const lastCompleted = sortedRecords.find((r) => r.completed)?.date;
    return {
      habitId,
      currentStreak,
      longestStreak,
      totalCompleted,
      totalDays,
      completionRate,
      lastCompleted
    };
  }
  getAllStats() {
    const stats = /* @__PURE__ */ new Map();
    for (const habit of this.state.habits) {
      stats.set(habit.id, this.getStats(habit.id));
    }
    return stats;
  }
  // === Date Helpers ===
  getRecordsForMonth(habitId, year, month) {
    const records = /* @__PURE__ */ new Map();
    const prefix = `${year}-${String(month + 1).padStart(2, "0")}`;
    for (const record of this.state.records) {
      if (record.habitId === habitId && record.date.startsWith(prefix)) {
        records.set(record.date, record);
      }
    }
    return records;
  }
  getRecordsForWeek(habitId, date) {
    const targetDate = date || /* @__PURE__ */ new Date();
    const dayOfWeek = targetDate.getDay();
    const startOfWeek = new Date(targetDate);
    startOfWeek.setDate(targetDate.getDate() - dayOfWeek);
    const records = [];
    for (let i = 0; i < 7; i++) {
      const d = new Date(startOfWeek);
      d.setDate(startOfWeek.getDate() + i);
      const dateStr = d.toISOString().split("T")[0];
      const record = this.getRecord(habitId, dateStr);
      if (record) {
        records.push(record);
      }
    }
    return records;
  }
  // === Export ===
  exportData() {
    return JSON.stringify(this.state, null, 2);
  }
  async importData(json) {
    try {
      const data = JSON.parse(json);
      if (data.habits && Array.isArray(data.habits)) {
        this.state.habits = data.habits;
      }
      if (data.records && Array.isArray(data.records)) {
        this.state.records = data.records;
      }
      await this._saveNow();
      return true;
    } catch (e) {
      console.error("Failed to import habit data:", e);
      return false;
    }
  }
};

// src/components/ui/Button.ts
var ButtonComponent = class extends BaseComponent {
  constructor() {
    super(...arguments);
    this.type = "button";
    this.name = "Button";
    this.category = "ui";
    this.icon = "click";
    this.description = "Interactive button component";
  }
  render(props) {
    const wrapper = this.createWrapper(props);
    const button = document.createElement("button");
    button.className = `comp-button comp-button--${props.variant || "default"}`;
    if (props.size) {
      button.classList.add(`comp-button--${props.size}`);
    }
    if (props.disabled) {
      button.disabled = true;
    }
    if (props.icon) {
      const iconSpan = document.createElement("span");
      iconSpan.className = "comp-button__icon";
      iconSpan.textContent = props.icon;
      button.appendChild(iconSpan);
    }
    const textSpan = document.createElement("span");
    textSpan.className = "comp-button__text";
    textSpan.textContent = props.text || "Button";
    button.appendChild(textSpan);
    if (props.onClick) {
      button.addEventListener("click", () => {
        try {
          eval(props.onClick);
        } catch (e) {
          console.error("Button click handler error:", e);
        }
      });
    }
    wrapper.appendChild(button);
    return wrapper;
  }
  getEditorConfig() {
    return {
      properties: [
        {
          name: "text",
          type: "string",
          label: "Button Text",
          default: "Click me",
          placeholder: "Enter button text"
        },
        {
          name: "variant",
          type: "select",
          label: "Variant",
          default: "default",
          options: [
            { label: "Default", value: "default" },
            { label: "Primary", value: "primary" },
            { label: "Success", value: "success" },
            { label: "Warning", value: "warning" },
            { label: "Danger", value: "danger" }
          ]
        },
        {
          name: "size",
          type: "select",
          label: "Size",
          default: "medium",
          options: [
            { label: "Small", value: "small" },
            { label: "Medium", value: "medium" },
            { label: "Large", value: "large" }
          ]
        },
        {
          name: "icon",
          type: "string",
          label: "Icon",
          default: "",
          placeholder: "Emoji or icon name"
        },
        {
          name: "disabled",
          type: "boolean",
          label: "Disabled",
          default: false
        },
        {
          name: "onClick",
          type: "code",
          label: "Click Handler",
          default: "",
          placeholder: "JavaScript code"
        }
      ]
    };
  }
};

// src/components/ui/Card.ts
var CardComponent = class extends BaseComponent {
  constructor() {
    super(...arguments);
    this.type = "card";
    this.name = "Card";
    this.category = "ui";
    this.icon = "layout";
    this.description = "Card container component";
  }
  render(props2) {
    const wrapper2 = this.createWrapper(props2);
    const card = document.createElement("div");
    card.className = "comp-card";
    if (props2.title || props2.subtitle) {
      const header = document.createElement("div");
      header.className = "comp-card__header";
      if (props2.title) {
        const title = document.createElement("h3");
        title.className = "comp-card__title";
        title.textContent = props2.title;
        header.appendChild(title);
      }
      if (props2.subtitle) {
        const subtitle = document.createElement("p");
        subtitle.className = "comp-card__subtitle";
        subtitle.textContent = props2.subtitle;
        header.appendChild(subtitle);
      }
      card.appendChild(header);
    }
    if (props2.image) {
      const imageContainer = document.createElement("div");
      imageContainer.className = "comp-card__image";
      const img = document.createElement("img");
      img.src = props2.image;
      img.alt = props2.title || "Card image";
      if (props2.imageHeight) {
        img.style.height = props2.imageHeight;
        img.style.objectFit = "cover";
      }
      imageContainer.appendChild(img);
      card.appendChild(imageContainer);
    }
    if (props2.content) {
      const content = document.createElement("div");
      content.className = "comp-card__content";
      content.innerHTML = props2.content;
      card.appendChild(content);
    }
    if (props2.footer) {
      const footer = document.createElement("div");
      footer.className = "comp-card__footer";
      footer.innerHTML = props2.footer;
      card.appendChild(footer);
    }
    if (props2.variant) {
      card.classList.add(`comp-card--${props2.variant}`);
    }
    if (props2.shadow !== void 0) {
      card.style.boxShadow = props2.shadow ? "var(--shadow-s)" : "none";
    }
    wrapper2.appendChild(card);
    return wrapper2;
  }
  getEditorConfig() {
    return {
      properties: [
        {
          name: "title",
          type: "string",
          label: "Title",
          default: "",
          placeholder: "Card title"
        },
        {
          name: "subtitle",
          type: "string",
          label: "Subtitle",
          default: "",
          placeholder: "Card subtitle"
        },
        {
          name: "image",
          type: "string",
          label: "Image URL",
          default: "",
          placeholder: "https://..."
        },
        {
          name: "imageHeight",
          type: "string",
          label: "Image Height",
          default: "200px",
          placeholder: "e.g., 200px, 10rem"
        },
        {
          name: "content",
          type: "string",
          label: "Content",
          default: "",
          placeholder: "Card content (HTML supported)"
        },
        {
          name: "footer",
          type: "string",
          label: "Footer",
          default: "",
          placeholder: "Footer content"
        },
        {
          name: "variant",
          type: "select",
          label: "Variant",
          default: "default",
          options: [
            { label: "Default", value: "default" },
            { label: "Outlined", value: "outlined" },
            { label: "Elevated", value: "elevated" }
          ]
        },
        {
          name: "shadow",
          type: "boolean",
          label: "Shadow",
          default: true
        }
      ]
    };
  }
};

// src/components/ui/Modal.ts
var ModalComponent = class extends BaseComponent {
  constructor() {
    super(...arguments);
    this.type = "modal";
    this.name = "Modal";
    this.category = "ui";
    this.icon = "maximize";
    this.description = "Modal dialog component";
  }
  render(props2) {
    const wrapper2 = this.createWrapper(props2);
    const trigger = document.createElement("button");
    trigger.className = "comp-modal-trigger comp-button comp-button--default";
    trigger.textContent = props2.triggerText || "Open Modal";
    const overlay = document.createElement("div");
    overlay.className = "comp-modal-overlay";
    overlay.style.display = "none";
    const modal = document.createElement("div");
    modal.className = `comp-modal comp-modal--${props2.size || "medium"}`;
    const header = document.createElement("div");
    header.className = "comp-modal__header";
    const title = document.createElement("h3");
    title.className = "comp-modal__title";
    title.textContent = props2.title || "Modal Title";
    const closeBtn = document.createElement("button");
    closeBtn.className = "comp-modal__close";
    closeBtn.innerHTML = "&times;";
    closeBtn.onclick = () => {
      overlay.style.display = "none";
    };
    header.appendChild(title);
    header.appendChild(closeBtn);
    modal.appendChild(header);
    const body = document.createElement("div");
    body.className = "comp-modal__body";
    body.innerHTML = props2.content || "Modal content goes here";
    modal.appendChild(body);
    if (props2.footer) {
      const footer = document.createElement("div");
      footer.className = "comp-modal__footer";
      footer.innerHTML = props2.footer;
      modal.appendChild(footer);
    }
    overlay.appendChild(modal);
    wrapper2.appendChild(trigger);
    wrapper2.appendChild(overlay);
    trigger.onclick = () => {
      overlay.style.display = "flex";
    };
    overlay.onclick = (e) => {
      if (e.target === overlay && props2.closeOnOverlay !== false) {
        overlay.style.display = "none";
      }
    };
    return wrapper2;
  }
  getEditorConfig() {
    return {
      properties: [
        {
          name: "triggerText",
          type: "string",
          label: "Trigger Button Text",
          default: "Open Modal",
          placeholder: "Button text to open modal"
        },
        {
          name: "title",
          type: "string",
          label: "Modal Title",
          default: "Modal Title",
          placeholder: "Modal title"
        },
        {
          name: "content",
          type: "string",
          label: "Content",
          default: "",
          placeholder: "Modal content (HTML supported)"
        },
        {
          name: "footer",
          type: "string",
          label: "Footer",
          default: "",
          placeholder: "Footer content"
        },
        {
          name: "size",
          type: "select",
          label: "Size",
          default: "medium",
          options: [
            { label: "Small", value: "small" },
            { label: "Medium", value: "medium" },
            { label: "Large", value: "large" }
          ]
        },
        {
          name: "closeOnOverlay",
          type: "boolean",
          label: "Close on Overlay Click",
          default: true
        }
      ]
    };
  }
};

// src/components/content/Calendar.ts
var CalendarComponent = class extends BaseComponent {
  constructor() {
    super();
    this.type = "calendar";
    this.name = "Calendar";
    this.category = "content";
    this.icon = "calendar";
    this.description = "Interactive calendar component";
    this.currentDate = /* @__PURE__ */ new Date();
  }
  render(props2) {
    const wrapper2 = this.createWrapper(props2);
    const calendar = document.createElement("div");
    calendar.className = "comp-calendar";
    let events = [];
    if (props2.events) {
      try {
        events = typeof props2.events === "string" ? JSON.parse(props2.events) : props2.events;
      } catch (e) {
        console.warn("Failed to parse calendar events:", e);
      }
    }
    const header = document.createElement("div");
    header.className = "comp-calendar__header";
    const prevBtn = document.createElement("button");
    prevBtn.className = "comp-calendar__nav";
    prevBtn.innerHTML = "&lt;";
    prevBtn.onclick = () => this.navigate(wrapper2, -1, props2);
    const monthYear = document.createElement("div");
    monthYear.className = "comp-calendar__month-year";
    monthYear.textContent = this.formatMonthYear(this.currentDate);
    const nextBtn = document.createElement("button");
    nextBtn.className = "comp-calendar__nav";
    nextBtn.innerHTML = "&gt;";
    nextBtn.onclick = () => this.navigate(wrapper2, 1, props2);
    header.appendChild(prevBtn);
    header.appendChild(monthYear);
    header.appendChild(nextBtn);
    calendar.appendChild(header);
    const daysHeader = document.createElement("div");
    daysHeader.className = "comp-calendar__days-header";
    const dayNames = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
    for (const day of dayNames) {
      const dayEl = document.createElement("div");
      dayEl.className = "comp-calendar__day-name";
      dayEl.textContent = day;
      daysHeader.appendChild(dayEl);
    }
    calendar.appendChild(daysHeader);
    const daysGrid = document.createElement("div");
    daysGrid.className = "comp-calendar__days-grid";
    this.renderDays(daysGrid, this.currentDate, events, props2);
    calendar.appendChild(daysGrid);
    wrapper2.appendChild(calendar);
    wrapper2.setAttribute("data-month", String(this.currentDate.getMonth()));
    wrapper2.setAttribute("data-year", String(this.currentDate.getFullYear()));
    return wrapper2;
  }
  renderDays(container, date, events, props2) {
    container.innerHTML = "";
    const year = date.getFullYear();
    const month = date.getMonth();
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const startPadding = firstDay.getDay();
    const totalDays = lastDay.getDate();
    const today = /* @__PURE__ */ new Date();
    const isCurrentMonth = today.getFullYear() === year && today.getMonth() === month;
    for (let i = 0; i < startPadding; i++) {
      const emptyDay = document.createElement("div");
      emptyDay.className = "comp-calendar__day comp-calendar__day--empty";
      container.appendChild(emptyDay);
    }
    for (let day = 1; day <= totalDays; day++) {
      const dayEl = document.createElement("div");
      dayEl.className = "comp-calendar__day";
      dayEl.textContent = String(day);
      const dateStr = `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
      if (isCurrentMonth && day === today.getDate()) {
        dayEl.classList.add("comp-calendar__day--today");
      }
      const dayEvents = events.filter((e) => e.date === dateStr);
      if (dayEvents.length > 0) {
        dayEl.classList.add("comp-calendar__day--has-event");
        const eventDots = document.createElement("div");
        eventDots.className = "comp-calendar__event-dots";
        for (const event of dayEvents.slice(0, 3)) {
          const dot = document.createElement("span");
          dot.className = "comp-calendar__event-dot";
          if (event.color) {
            dot.style.backgroundColor = event.color;
          }
          eventDots.appendChild(dot);
        }
        dayEl.appendChild(eventDots);
        dayEl.title = dayEvents.map((e) => e.title).join("\n");
      }
      container.appendChild(dayEl);
    }
  }
  navigate(wrapper2, direction, props2) {
    this.currentDate.setMonth(this.currentDate.getMonth() + direction);
    const calendar = wrapper2.querySelector(".comp-calendar");
    const monthYear = wrapper2.querySelector(".comp-calendar__month-year");
    const daysGrid = wrapper2.querySelector(".comp-calendar__days-grid");
    if (monthYear) {
      monthYear.textContent = this.formatMonthYear(this.currentDate);
    }
    if (daysGrid) {
      let events = [];
      if (props2.events) {
        try {
          events = typeof props2.events === "string" ? JSON.parse(props2.events) : props2.events;
        } catch (e) {
        }
      }
      this.renderDays(daysGrid, this.currentDate, events, props2);
    }
  }
  formatMonthYear(date) {
    return date.toLocaleDateString("en-US", { month: "long", year: "numeric" });
  }
  getEditorConfig() {
    return {
      properties: [
        {
          name: "events",
          type: "code",
          label: "Events (JSON)",
          default: "[]",
          placeholder: '[{"date": "2024-01-15", "title": "Event", "color": "#4CAF50"}]'
        }
      ]
    };
  }
};

// src/components/content/Timeline.ts
var TimelineComponent = class extends BaseComponent {
  constructor() {
    super(...arguments);
    this.type = "timeline";
    this.name = "Timeline";
    this.category = "content";
    this.icon = "clock";
    this.description = "Timeline display component";
  }
  render(props2) {
    const wrapper2 = this.createWrapper(props2);
    const timeline = document.createElement("div");
    timeline.className = `comp-timeline comp-timeline--${props2.layout || "vertical"}`;
    let items = [];
    if (props2.items) {
      try {
        items = typeof props2.items === "string" ? JSON.parse(props2.items) : props2.items;
      } catch (e) {
        console.warn("Failed to parse timeline items:", e);
        items = [{ date: "2024", title: "Sample Event", description: "Edit to add your items" }];
      }
    }
    if (items.length === 0) {
      items = [
        { date: "2024", title: "Sample Event", description: "Edit to add your items" }
      ];
    }
    for (const item of items) {
      const itemEl = document.createElement("div");
      itemEl.className = "comp-timeline__item";
      const marker = document.createElement("div");
      marker.className = "comp-timeline__marker";
      const dot = document.createElement("div");
      dot.className = "comp-timeline__dot";
      if (item.color) {
        dot.style.backgroundColor = item.color;
      }
      if (item.icon) {
        dot.textContent = item.icon;
      }
      marker.appendChild(dot);
      const line = document.createElement("div");
      line.className = "comp-timeline__line";
      marker.appendChild(line);
      itemEl.appendChild(marker);
      const content = document.createElement("div");
      content.className = "comp-timeline__content";
      const date = document.createElement("div");
      date.className = "comp-timeline__date";
      date.textContent = item.date;
      content.appendChild(date);
      const title = document.createElement("h4");
      title.className = "comp-timeline__title";
      title.textContent = item.title;
      content.appendChild(title);
      if (item.description) {
        const desc = document.createElement("p");
        desc.className = "comp-timeline__description";
        desc.textContent = item.description;
        content.appendChild(desc);
      }
      itemEl.appendChild(content);
      timeline.appendChild(itemEl);
    }
    wrapper2.appendChild(timeline);
    return wrapper2;
  }
  getEditorConfig() {
    return {
      properties: [
        {
          name: "layout",
          type: "select",
          label: "Layout",
          default: "vertical",
          options: [
            { label: "Vertical", value: "vertical" },
            { label: "Horizontal", value: "horizontal" }
          ]
        },
        {
          name: "items",
          type: "code",
          label: "Items (JSON)",
          default: JSON.stringify([
            { date: "2024-01", title: "Project Started", description: "Initial planning phase" },
            { date: "2024-03", title: "Development", description: "Core features implemented" },
            { date: "2024-06", title: "Launch", description: "Public release" }
          ], null, 2),
          placeholder: "JSON array of timeline items"
        }
      ]
    };
  }
};

// src/components/content/TaskList.ts
var TaskListComponent = class extends BaseComponent {
  constructor() {
    super(...arguments);
    this.type = "tasklist";
    this.name = "Task List";
    this.category = "content";
    this.icon = "check-square";
    this.description = "Interactive task list component";
  }
  render(props2) {
    const wrapper2 = this.createWrapper(props2);
    const container = document.createElement("div");
    container.className = "comp-tasklist";
    if (props2.title) {
      const title = document.createElement("h3");
      title.className = "comp-tasklist__title";
      title.textContent = props2.title;
      container.appendChild(title);
    }
    let tasks = [];
    if (props2.tasks) {
      try {
        tasks = typeof props2.tasks === "string" ? JSON.parse(props2.tasks) : props2.tasks;
      } catch (e) {
        console.warn("Failed to parse tasks:", e);
      }
    }
    if (tasks.length === 0) {
      tasks = [
        { id: "1", text: "Sample task 1", completed: false, priority: "medium" },
        { id: "2", text: "Sample task 2", completed: true, priority: "low" }
      ];
    }
    const completedCount = tasks.filter((t) => t.completed).length;
    const progress = tasks.length > 0 ? completedCount / tasks.length * 100 : 0;
    const progressContainer = document.createElement("div");
    progressContainer.className = "comp-tasklist__progress";
    const progressBar = document.createElement("div");
    progressBar.className = "comp-tasklist__progress-bar";
    progressBar.style.width = `${progress}%`;
    const progressText = document.createElement("span");
    progressText.className = "comp-tasklist__progress-text";
    progressText.textContent = `${completedCount}/${tasks.length}`;
    progressContainer.appendChild(progressBar);
    progressContainer.appendChild(progressText);
    container.appendChild(progressContainer);
    const list = document.createElement("ul");
    list.className = "comp-tasklist__items";
    for (const task of tasks) {
      const item = document.createElement("li");
      item.className = "comp-tasklist__item";
      if (task.completed) {
        item.classList.add("comp-tasklist__item--completed");
      }
      if (task.priority) {
        item.classList.add(`comp-tasklist__item--${task.priority}`);
      }
      const checkbox = document.createElement("input");
      checkbox.type = "checkbox";
      checkbox.className = "comp-tasklist__checkbox";
      checkbox.checked = task.completed;
      if (props2.interactive !== false) {
        checkbox.onchange = () => {
          task.completed = checkbox.checked;
          item.classList.toggle("comp-tasklist__item--completed", task.completed);
          this.updateProgress(container, tasks);
        };
      } else {
        checkbox.disabled = true;
      }
      item.appendChild(checkbox);
      const content = document.createElement("div");
      content.className = "comp-tasklist__content";
      const text = document.createElement("span");
      text.className = "comp-tasklist__text";
      text.textContent = task.text;
      content.appendChild(text);
      if (task.dueDate) {
        const dueDate = document.createElement("span");
        dueDate.className = "comp-tasklist__due-date";
        dueDate.textContent = task.dueDate;
        content.appendChild(dueDate);
      }
      item.appendChild(content);
      if (task.priority) {
        const priority = document.createElement("span");
        priority.className = `comp-tasklist__priority comp-tasklist__priority--${task.priority}`;
        priority.textContent = task.priority.charAt(0).toUpperCase();
        item.appendChild(priority);
      }
      list.appendChild(item);
    }
    container.appendChild(list);
    wrapper2.appendChild(container);
    return wrapper2;
  }
  updateProgress(container, tasks) {
    const completedCount = tasks.filter((t) => t.completed).length;
    const progress = tasks.length > 0 ? completedCount / tasks.length * 100 : 0;
    const progressBar = container.querySelector(".comp-tasklist__progress-bar");
    const progressText = container.querySelector(".comp-tasklist__progress-text");
    if (progressBar) {
      progressBar.style.width = `${progress}%`;
    }
    if (progressText) {
      progressText.textContent = `${completedCount}/${tasks.length}`;
    }
  }
  getEditorConfig() {
    return {
      properties: [
        {
          name: "title",
          type: "string",
          label: "Title",
          default: "",
          placeholder: "Task list title"
        },
        {
          name: "interactive",
          type: "boolean",
          label: "Interactive",
          default: true
        },
        {
          name: "tasks",
          type: "code",
          label: "Tasks (JSON)",
          default: JSON.stringify([
            { id: "1", text: "Complete project documentation", completed: false, priority: "high" },
            { id: "2", text: "Review code changes", completed: true, priority: "medium" },
            { id: "3", text: "Deploy to production", completed: false, priority: "high", dueDate: "2024-12-31" }
          ], null, 2),
          placeholder: "JSON array of tasks"
        }
      ]
    };
  }
};

// src/components/visualization/Chart.ts
var ChartComponent = class extends BaseComponent {
  constructor() {
    super(...arguments);
    this.type = "chart";
    this.name = "Chart";
    this.category = "visualization";
    this.icon = "bar-chart";
    this.description = "Data visualization chart";
  }
  render(props2) {
    const wrapper2 = this.createWrapper(props2);
    const container = document.createElement("div");
    container.className = "comp-chart";
    if (props2.title) {
      const title = document.createElement("h3");
      title.className = "comp-chart__title";
      title.textContent = props2.title;
      container.appendChild(title);
    }
    let data = { labels: [], values: [] };
    if (props2.data) {
      try {
        data = typeof props2.data === "string" ? JSON.parse(props2.data) : props2.data;
      } catch (e) {
        console.warn("Failed to parse chart data:", e);
      }
    }
    if (data.labels.length === 0 || data.values.length === 0) {
      data = {
        labels: ["Mon", "Tue", "Wed", "Thu", "Fri"],
        values: [65, 59, 80, 81, 56],
        colors: ["#7C3AED", "#3B82F6", "#10B981", "#F59E0B", "#EF4444"]
      };
    }
    const chartType = props2.chartType || "bar";
    if (chartType === "bar") {
      this.renderBarChart(container, data, props2);
    } else if (chartType === "line") {
      this.renderLineChart(container, data, props2);
    } else if (chartType === "pie") {
      this.renderPieChart(container, data, props2);
    }
    wrapper2.appendChild(container);
    return wrapper2;
  }
  renderBarChart(container, data, props2) {
    const maxValue = Math.max(...data.values);
    const colors = data.colors || this.getDefaultColors(data.values.length);
    const chartArea = document.createElement("div");
    chartArea.className = "comp-chart__area comp-chart__area--bar";
    const yAxis = document.createElement("div");
    yAxis.className = "comp-chart__y-axis";
    for (let i = 4; i >= 0; i--) {
      const label = document.createElement("span");
      label.textContent = Math.round(maxValue / 4 * i).toString();
      yAxis.appendChild(label);
    }
    chartArea.appendChild(yAxis);
    const barsContainer = document.createElement("div");
    barsContainer.className = "comp-chart__bars";
    for (let i = 0; i < data.values.length; i++) {
      const barWrapper = document.createElement("div");
      barWrapper.className = "comp-chart__bar-wrapper";
      const bar = document.createElement("div");
      bar.className = "comp-chart__bar";
      const height = data.values[i] / maxValue * 100;
      bar.style.height = `${height}%`;
      bar.style.backgroundColor = colors[i % colors.length];
      bar.title = `${data.labels[i]}: ${data.values[i]}`;
      const label = document.createElement("span");
      label.className = "comp-chart__label";
      label.textContent = data.labels[i];
      barWrapper.appendChild(bar);
      barWrapper.appendChild(label);
      barsContainer.appendChild(barWrapper);
    }
    chartArea.appendChild(barsContainer);
    container.appendChild(chartArea);
  }
  renderLineChart(container, data, props2) {
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("class", "comp-chart__svg");
    svg.setAttribute("viewBox", "0 0 400 200");
    const maxValue = Math.max(...data.values);
    const minValue = Math.min(...data.values);
    const range = maxValue - minValue || 1;
    const width = 400;
    const height = 180;
    const padding = 20;
    const points = [];
    const stepX = (width - padding * 2) / (data.values.length - 1 || 1);
    for (let i = 0; i < data.values.length; i++) {
      const x = padding + i * stepX;
      const y = height - padding - (data.values[i] - minValue) / range * (height - padding * 2);
      points.push(`${x},${y}`);
    }
    const polyline = document.createElementNS("http://www.w3.org/2000/svg", "polyline");
    polyline.setAttribute("points", points.join(" "));
    polyline.setAttribute("fill", "none");
    polyline.setAttribute("stroke", props2.lineColor || "#7C3AED");
    polyline.setAttribute("stroke-width", "2");
    svg.appendChild(polyline);
    for (let i = 0; i < points.length; i++) {
      const [x, y] = points[i].split(",");
      const circle = document.createElementNS("http://www.w3.org/2000/svg", "circle");
      circle.setAttribute("cx", x);
      circle.setAttribute("cy", y);
      circle.setAttribute("r", "4");
      circle.setAttribute("fill", props2.lineColor || "#7C3AED");
      svg.appendChild(circle);
    }
    container.appendChild(svg);
    const labels = document.createElement("div");
    labels.className = "comp-chart__labels";
    for (const label of data.labels) {
      const span = document.createElement("span");
      span.textContent = label;
      labels.appendChild(span);
    }
    container.appendChild(labels);
  }
  renderPieChart(container, data, props2) {
    const total = data.values.reduce((a, b) => a + b, 0);
    const colors = data.colors || this.getDefaultColors(data.values.length);
    const pieContainer = document.createElement("div");
    pieContainer.className = "comp-chart__pie-container";
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("class", "comp-chart__pie");
    svg.setAttribute("viewBox", "0 0 100 100");
    let currentAngle = -90;
    for (let i = 0; i < data.values.length; i++) {
      const percentage = data.values[i] / total * 100;
      const angle = percentage / 100 * 360;
      const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
      const x1 = 50 + 40 * Math.cos(currentAngle * Math.PI / 180);
      const y1 = 50 + 40 * Math.sin(currentAngle * Math.PI / 180);
      const x2 = 50 + 40 * Math.cos((currentAngle + angle) * Math.PI / 180);
      const y2 = 50 + 40 * Math.sin((currentAngle + angle) * Math.PI / 180);
      const largeArc = angle > 180 ? 1 : 0;
      const d = `M 50 50 L ${x1} ${y1} A 40 40 0 ${largeArc} 1 ${x2} ${y2} Z`;
      path.setAttribute("d", d);
      path.setAttribute("fill", colors[i % colors.length]);
      svg.appendChild(path);
      currentAngle += angle;
    }
    pieContainer.appendChild(svg);
    const legend = document.createElement("div");
    legend.className = "comp-chart__legend";
    for (let i = 0; i < data.labels.length; i++) {
      const item = document.createElement("div");
      item.className = "comp-chart__legend-item";
      const color = document.createElement("span");
      color.className = "comp-chart__legend-color";
      color.style.backgroundColor = colors[i % colors.length];
      const text = document.createElement("span");
      text.textContent = `${data.labels[i]} (${data.values[i]})`;
      item.appendChild(color);
      item.appendChild(text);
      legend.appendChild(item);
    }
    pieContainer.appendChild(legend);
    container.appendChild(pieContainer);
  }
  getDefaultColors(count) {
    const defaultColors = ["#7C3AED", "#3B82F6", "#10B981", "#F59E0B", "#EF4444", "#EC4899", "#6366F1", "#14B8A6"];
    const result = [];
    for (let i = 0; i < count; i++) {
      result.push(defaultColors[i % defaultColors.length]);
    }
    return result;
  }
  getEditorConfig() {
    return {
      properties: [
        {
          name: "title",
          type: "string",
          label: "Title",
          default: "",
          placeholder: "Chart title"
        },
        {
          name: "chartType",
          type: "select",
          label: "Chart Type",
          default: "bar",
          options: [
            { label: "Bar Chart", value: "bar" },
            { label: "Line Chart", value: "line" },
            { label: "Pie Chart", value: "pie" }
          ]
        },
        {
          name: "data",
          type: "code",
          label: "Data (JSON)",
          default: JSON.stringify({
            labels: ["Q1", "Q2", "Q3", "Q4"],
            values: [100, 150, 200, 180]
          }, null, 2),
          placeholder: '{"labels": [...], "values": [...]}'
        },
        {
          name: "lineColor",
          type: "color",
          label: "Line Color",
          default: "#7C3AED"
        }
      ]
    };
  }
};

// src/components/visualization/Table.ts
var TableComponent = class extends BaseComponent {
  constructor() {
    super(...arguments);
    this.type = "table";
    this.name = "Table";
    this.category = "visualization";
    this.icon = "table";
    this.description = "Data table component";
  }
  render(props2) {
    const wrapper2 = this.createWrapper(props2);
    const container = document.createElement("div");
    container.className = "comp-table-container";
    if (props2.title) {
      const title = document.createElement("h3");
      title.className = "comp-table__title";
      title.textContent = props2.title;
      container.appendChild(title);
    }
    let tableData = { headers: [], rows: [] };
    if (props2.data) {
      try {
        tableData = typeof props2.data === "string" ? JSON.parse(props2.data) : props2.data;
      } catch (e) {
        console.warn("Failed to parse table data:", e);
      }
    }
    if (tableData.headers.length === 0) {
      tableData = {
        headers: ["Column 1", "Column 2", "Column 3"],
        rows: [
          ["Row 1, Cell 1", "Row 1, Cell 2", "Row 1, Cell 3"],
          ["Row 2, Cell 1", "Row 2, Cell 2", "Row 2, Cell 3"]
        ]
      };
    }
    const table = document.createElement("table");
    table.className = "comp-table";
    if (props2.striped !== false) {
      table.classList.add("comp-table--striped");
    }
    if (props2.bordered) {
      table.classList.add("comp-table--bordered");
    }
    const thead = document.createElement("thead");
    const headerRow = document.createElement("tr");
    for (const header of tableData.headers) {
      const th = document.createElement("th");
      th.textContent = header;
      headerRow.appendChild(th);
    }
    thead.appendChild(headerRow);
    table.appendChild(thead);
    const tbody = document.createElement("tbody");
    for (const row of tableData.rows) {
      const tr = document.createElement("tr");
      for (let i = 0; i < tableData.headers.length; i++) {
        const td = document.createElement("td");
        const cellValue = row[i];
        if (cellValue !== void 0) {
          if (typeof cellValue === "object" && cellValue !== null) {
            if (cellValue.type === "badge") {
              const badge = document.createElement("span");
              badge.className = `comp-badge comp-badge--${cellValue.variant || "default"}`;
              badge.textContent = cellValue.text;
              td.appendChild(badge);
            } else if (cellValue.type === "link") {
              const link = document.createElement("a");
              link.href = cellValue.url || "#";
              link.textContent = cellValue.text || cellValue.url;
              td.appendChild(link);
            } else {
              td.textContent = JSON.stringify(cellValue);
            }
          } else {
            td.textContent = String(cellValue);
          }
        }
        tr.appendChild(td);
      }
      tbody.appendChild(tr);
    }
    table.appendChild(tbody);
    container.appendChild(table);
    wrapper2.appendChild(container);
    return wrapper2;
  }
  getEditorConfig() {
    return {
      properties: [
        {
          name: "title",
          type: "string",
          label: "Title",
          default: "",
          placeholder: "Table title"
        },
        {
          name: "striped",
          type: "boolean",
          label: "Striped Rows",
          default: true
        },
        {
          name: "bordered",
          type: "boolean",
          label: "Bordered",
          default: false
        },
        {
          name: "data",
          type: "code",
          label: "Data (JSON)",
          default: JSON.stringify({
            headers: ["Name", "Status", "Score"],
            rows: [
              ["Alice", { type: "badge", text: "Active", variant: "success" }, 95],
              ["Bob", { type: "badge", text: "Pending", variant: "warning" }, 78],
              ["Charlie", { type: "badge", text: "Inactive", variant: "danger" }, 62]
            ]
          }, null, 2),
          placeholder: '{"headers": [...], "rows": [[...], ...]}'
        }
      ]
    };
  }
};

// src/components/visualization/Stats.ts
var StatsComponent = class extends BaseComponent {
  constructor() {
    super(...arguments);
    this.type = "stats";
    this.name = "Stats";
    this.category = "visualization";
    this.icon = "trending-up";
    this.description = "Statistics display component";
  }
  render(props2) {
    const wrapper2 = this.createWrapper(props2);
    const container = document.createElement("div");
    container.className = `comp-stats comp-stats--${props2.layout || "grid"}`;
    let stats = [];
    if (props2.stats) {
      try {
        stats = typeof props2.stats === "string" ? JSON.parse(props2.stats) : props2.stats;
      } catch (e) {
        console.warn("Failed to parse stats:", e);
      }
    }
    if (stats.length === 0) {
      stats = [
        { label: "Total Users", value: "12,345", change: 12.5, icon: "\u{1F465}" },
        { label: "Revenue", value: "$45,678", change: -3.2, icon: "\u{1F4B0}" },
        { label: "Active Sessions", value: "1,234", change: 8.1, icon: "\u{1F4CA}" }
      ];
    }
    for (const stat of stats) {
      const card = document.createElement("div");
      card.className = "comp-stat-card";
      if (stat.color) {
        card.style.setProperty("--stat-color", stat.color);
      }
      if (stat.icon) {
        const iconEl = document.createElement("div");
        iconEl.className = "comp-stat-card__icon";
        iconEl.textContent = stat.icon;
        card.appendChild(iconEl);
      }
      const content = document.createElement("div");
      content.className = "comp-stat-card__content";
      const valueEl = document.createElement("div");
      valueEl.className = "comp-stat-card__value";
      if (stat.prefix) {
        const prefix = document.createElement("span");
        prefix.className = "comp-stat-card__prefix";
        prefix.textContent = stat.prefix;
        valueEl.appendChild(prefix);
      }
      const valueSpan = document.createElement("span");
      valueSpan.textContent = String(stat.value);
      valueEl.appendChild(valueSpan);
      if (stat.suffix) {
        const suffix = document.createElement("span");
        suffix.className = "comp-stat-card__suffix";
        suffix.textContent = stat.suffix;
        valueEl.appendChild(suffix);
      }
      content.appendChild(valueEl);
      const labelEl = document.createElement("div");
      labelEl.className = "comp-stat-card__label";
      labelEl.textContent = stat.label;
      content.appendChild(labelEl);
      if (stat.change !== void 0) {
        const changeEl = document.createElement("div");
        changeEl.className = `comp-stat-card__change comp-stat-card__change--${stat.change >= 0 ? "up" : "down"}`;
        const arrow = document.createElement("span");
        arrow.className = "comp-stat-card__arrow";
        arrow.textContent = stat.change >= 0 ? "\u2191" : "\u2193";
        const percent = document.createElement("span");
        percent.textContent = `${Math.abs(stat.change)}%`;
        changeEl.appendChild(arrow);
        changeEl.appendChild(percent);
        content.appendChild(changeEl);
      }
      card.appendChild(content);
      container.appendChild(card);
    }
    wrapper2.appendChild(container);
    return wrapper2;
  }
  getEditorConfig() {
    return {
      properties: [
        {
          name: "layout",
          type: "select",
          label: "Layout",
          default: "grid",
          options: [
            { label: "Grid", value: "grid" },
            { label: "Row", value: "row" }
          ]
        },
        {
          name: "stats",
          type: "code",
          label: "Stats (JSON)",
          default: JSON.stringify([
            { label: "Total Views", value: "24,589", change: 12.5, icon: "\u{1F441}" },
            { label: "Conversion Rate", value: "3.2", suffix: "%", change: -2.1, icon: "\u{1F4C8}" },
            { label: "Avg. Session", value: "4:32", icon: "\u23F1" }
          ], null, 2),
          placeholder: "JSON array of stat objects"
        }
      ]
    };
  }
};

// src/components/dashboard/Clock.ts
var ClockComponent = class extends BaseComponent {
  constructor() {
    super(...arguments);
    this.type = "clock";
    this.name = "Clock";
    this.category = "basic";
    this.icon = "clock";
    this.description = "Display current time and date";
    this.intervalId = null;
  }
  render(props2) {
    const wrapper2 = this.createWrapper(props2);
    const container = document.createElement("div");
    container.className = "widget-clock";
    const timeDisplay = document.createElement("div");
    timeDisplay.className = "widget-clock__time";
    const dateDisplay = document.createElement("div");
    dateDisplay.className = "widget-clock__date";
    const secondsDisplay = props2.showSeconds ? document.createElement("div") : null;
    if (secondsDisplay) {
      secondsDisplay.className = "widget-clock__seconds";
    }
    container.appendChild(timeDisplay);
    if (props2.showDate !== false) {
      container.appendChild(dateDisplay);
    }
    if (secondsDisplay) {
      container.appendChild(secondsDisplay);
    }
    const update = () => {
      const now = /* @__PURE__ */ new Date();
      let hours = now.getHours();
      let minutes = now.getMinutes();
      let seconds = now.getSeconds();
      if (props2.format === "12h") {
        const ampm = hours >= 12 ? "PM" : "AM";
        hours = hours % 12;
        hours = hours ? hours : 12;
        timeDisplay.textContent = `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;
        if (props2.showAmPm !== false) {
          const ampmSpan = document.createElement("span");
          ampmSpan.className = "widget-clock__ampm";
          ampmSpan.textContent = ampm;
          timeDisplay.appendChild(ampmSpan);
        }
      } else {
        timeDisplay.textContent = `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;
      }
      if (secondsDisplay) {
        secondsDisplay.textContent = `:${String(seconds).padStart(2, "0")}`;
      }
      if (props2.showDate !== false) {
        const dateFormat = props2.dateFormat || "long";
        if (dateFormat === "long") {
          dateDisplay.textContent = now.toLocaleDateString("en-US", {
            weekday: "long",
            year: "numeric",
            month: "long",
            day: "numeric"
          });
        } else if (dateFormat === "short") {
          dateDisplay.textContent = now.toLocaleDateString("en-US", {
            month: "short",
            day: "numeric",
            year: "numeric"
          });
        } else {
          dateDisplay.textContent = now.toLocaleDateString();
        }
      }
    };
    update();
    this.intervalId = setInterval(update, 1e3);
    const observer = new MutationObserver((mutations) => {
      if (!document.body.contains(wrapper2)) {
        if (this.intervalId) {
          clearInterval(this.intervalId);
          this.intervalId = null;
        }
        observer.disconnect();
      }
    });
    observer.observe(document.body, { childList: true, subtree: true });
    wrapper2.appendChild(container);
    if (props2.fontSize) {
      timeDisplay.style.fontSize = `${props2.fontSize}px`;
    }
    if (props2.fontFamily) {
      container.style.fontFamily = props2.fontFamily;
    }
    return wrapper2;
  }
  getEditorConfig() {
    return {
      properties: [
        {
          name: "format",
          type: "select",
          label: "Time Format",
          default: "24h",
          options: [
            { label: "24 Hour", value: "24h" },
            { label: "12 Hour", value: "12h" }
          ]
        },
        {
          name: "showSeconds",
          type: "boolean",
          label: "Show Seconds",
          default: false
        },
        {
          name: "showDate",
          type: "boolean",
          label: "Show Date",
          default: true
        },
        {
          name: "dateFormat",
          type: "select",
          label: "Date Format",
          default: "long",
          options: [
            { label: "Long (Monday, January 1, 2024)", value: "long" },
            { label: "Short (Jan 1, 2024)", value: "short" },
            { label: "Numeric", value: "numeric" }
          ]
        },
        {
          name: "showAmPm",
          type: "boolean",
          label: "Show AM/PM (12h only)",
          default: true
        },
        {
          name: "fontSize",
          type: "number",
          label: "Font Size (px)",
          default: 48
        }
      ]
    };
  }
};

// src/components/dashboard/QuickLinks.ts
var QuickLinksComponent = class extends BaseComponent {
  constructor() {
    super(...arguments);
    this.type = "quicklinks";
    this.name = "Quick Links";
    this.category = "links";
    this.icon = "link";
    this.description = "Quick navigation links";
    this.app = null;
  }
  setApp(app) {
    this.app = app;
  }
  render(props2) {
    const wrapper2 = this.createWrapper(props2);
    const container = document.createElement("div");
    container.className = "widget-quicklinks";
    if (props2.title) {
      const title = document.createElement("h3");
      title.className = "widget-quicklinks__title";
      title.textContent = props2.title;
      container.appendChild(title);
    }
    const linksContainer = document.createElement("div");
    linksContainer.className = "widget-quicklinks__grid";
    const layout = props2.layout || "grid";
    linksContainer.classList.add(`widget-quicklinks__grid--${layout}`);
    const links = props2.links || [
      { name: "Daily Note", path: "\u65E5\u8BB0/{{date}}.md", icon: "\u{1F4C5}" },
      { name: "Projects", path: "Projects/", icon: "\u{1F4C1}" },
      { name: "Tasks", path: "TODO.md", icon: "\u2705" },
      { name: "Inbox", path: "Inbox.md", icon: "\u{1F4E5}" }
    ];
    for (const link of links) {
      const linkEl = this.createLinkElement(link, props2);
      linksContainer.appendChild(linkEl);
    }
    container.appendChild(linksContainer);
    wrapper2.appendChild(container);
    return wrapper2;
  }
  createLinkElement(link, props2) {
    const linkEl = document.createElement("div");
    linkEl.className = "quicklink-item";
    if (link.color) {
      linkEl.style.setProperty("--link-color", link.color);
    }
    if (link.icon) {
      const icon = document.createElement("span");
      icon.className = "quicklink-item__icon";
      icon.textContent = link.icon;
      linkEl.appendChild(icon);
    }
    const name = document.createElement("span");
    name.className = "quicklink-item__name";
    name.textContent = link.name;
    linkEl.appendChild(name);
    linkEl.onclick = () => {
      this.navigateToLink(link.path);
    };
    return linkEl;
  }
  navigateToLink(path) {
    const today = /* @__PURE__ */ new Date();
    const processedPath = path.replace("{{date}}", today.toISOString().split("T")[0]).replace("{{year}}", String(today.getFullYear())).replace("{{month}}", String(today.getMonth() + 1).padStart(2, "0")).replace("{{day}}", String(today.getDate()).padStart(2, "0"));
    if (this.app) {
      this.app.workspace.openLinkText(processedPath, "", false);
    } else {
      const app = window.app;
      if (app?.workspace) {
        app.workspace.openLinkText(processedPath, "", false);
      }
    }
  }
  getEditorConfig() {
    return {
      properties: [
        {
          name: "title",
          type: "string",
          label: "Title",
          default: "Quick Links",
          placeholder: "Widget title"
        },
        {
          name: "layout",
          type: "select",
          label: "Layout",
          default: "grid",
          options: [
            { label: "Grid", value: "grid" },
            { label: "List", value: "list" }
          ]
        },
        {
          name: "links",
          type: "code",
          label: "Links (JSON)",
          default: JSON.stringify([
            { name: "Daily Note", path: "\u65E5\u8BB0/{{date}}.md", icon: "\u{1F4C5}" },
            { name: "Projects", path: "Projects/", icon: "\u{1F4C1}" },
            { name: "Tasks", path: "TODO.md", icon: "\u2705" }
          ], null, 2),
          placeholder: '[{"name": "...", "path": "...", "icon": "..."}]'
        }
      ]
    };
  }
};

// src/components/dashboard/RecentFiles.ts
var import_obsidian2 = require("obsidian");
var RecentFilesComponent = class extends BaseComponent {
  constructor() {
    super(...arguments);
    this.type = "recent";
    this.name = "Recent Files";
    this.category = "links";
    this.icon = "history";
    this.description = "Recently opened files";
    this.app = null;
  }
  setApp(app) {
    this.app = app;
  }
  render(props2) {
    const wrapper2 = this.createWrapper(props2);
    const container = document.createElement("div");
    container.className = "widget-recent-files";
    if (props2.title) {
      const title = document.createElement("h3");
      title.className = "widget-recent-files__title";
      title.textContent = props2.title;
      container.appendChild(title);
    }
    const listContainer = document.createElement("div");
    listContainer.className = "widget-recent-files__list";
    const files = this.getRecentFiles(props2.limit || 10);
    if (files.length === 0) {
      const empty = document.createElement("div");
      empty.className = "widget-recent-files__empty";
      empty.textContent = "No recent files";
      listContainer.appendChild(empty);
    } else {
      for (const file of files) {
        const fileEl = this.createFileElement(file, props2);
        listContainer.appendChild(fileEl);
      }
    }
    container.appendChild(listContainer);
    wrapper2.appendChild(container);
    return wrapper2;
  }
  getRecentFiles(limit) {
    if (!this.app) {
      this.app = window.app;
    }
    if (!this.app?.workspace) {
      return [];
    }
    const workspace = this.app.workspace;
    const lastOpenFiles = workspace.lastOpenFiles || [];
    const files = [];
    for (const path of lastOpenFiles) {
      if (files.length >= limit)
        break;
      const file = this.app.vault.getAbstractFileByPath(path);
      if (file instanceof import_obsidian2.TFile) {
        files.push(file);
      }
    }
    if (files.length < limit) {
      const allFiles = this.app.vault.getMarkdownFiles();
      allFiles.sort((a, b) => b.stat.mtime - a.stat.mtime);
      for (const file of allFiles) {
        if (files.length >= limit)
          break;
        if (!files.find((f) => f.path === file.path)) {
          files.push(file);
        }
      }
    }
    return files;
  }
  createFileElement(file, props2) {
    const fileEl = document.createElement("div");
    fileEl.className = "recent-file-item";
    const icon = document.createElement("span");
    icon.className = "recent-file-item__icon";
    icon.textContent = this.getFileIcon(file);
    fileEl.appendChild(icon);
    const info = document.createElement("div");
    info.className = "recent-file-item__info";
    const name = document.createElement("span");
    name.className = "recent-file-item__name";
    name.textContent = file.basename;
    info.appendChild(name);
    if (props2.showPath) {
      const path = document.createElement("span");
      path.className = "recent-file-item__path";
      path.textContent = file.parent?.path || "/";
      info.appendChild(path);
    }
    if (props2.showTime) {
      const time = document.createElement("span");
      time.className = "recent-file-item__time";
      time.textContent = this.formatTime(file.stat.mtime);
      info.appendChild(time);
    }
    fileEl.appendChild(info);
    fileEl.onclick = () => {
      if (this.app?.workspace) {
        this.app.workspace.openLinkText(file.path, "", false);
      }
    };
    return fileEl;
  }
  getFileIcon(file) {
    const ext = file.extension;
    const icons = {
      "md": "\u{1F4DD}",
      "canvas": "\u{1F3A8}",
      "pdf": "\u{1F4C4}",
      "png": "\u{1F5BC}\uFE0F",
      "jpg": "\u{1F5BC}\uFE0F",
      "jpeg": "\u{1F5BC}\uFE0F",
      "gif": "\u{1F5BC}\uFE0F",
      "svg": "\u{1F5BC}\uFE0F",
      "mp3": "\u{1F3B5}",
      "wav": "\u{1F3B5}"
    };
    return icons[ext] || "\u{1F4C4}";
  }
  formatTime(timestamp) {
    const now = Date.now();
    const diff = now - timestamp;
    const minutes = Math.floor(diff / 6e4);
    const hours = Math.floor(diff / 36e5);
    const days = Math.floor(diff / 864e5);
    if (minutes < 1)
      return "Just now";
    if (minutes < 60)
      return `${minutes}m ago`;
    if (hours < 24)
      return `${hours}h ago`;
    if (days < 7)
      return `${days}d ago`;
    return new Date(timestamp).toLocaleDateString();
  }
  getEditorConfig() {
    return {
      properties: [
        {
          name: "title",
          type: "string",
          label: "Title",
          default: "Recent Files"
        },
        {
          name: "limit",
          type: "number",
          label: "Number of Files",
          default: 10
        },
        {
          name: "showPath",
          type: "boolean",
          label: "Show Path",
          default: false
        },
        {
          name: "showTime",
          type: "boolean",
          label: "Show Time",
          default: true
        }
      ]
    };
  }
};

// src/components/dashboard/HabitTracker.ts
var HabitTrackerComponent = class extends BaseComponent {
  constructor() {
    super(...arguments);
    this.type = "habittracker";
    this.name = "Habit Tracker";
    this.category = "habits";
    this.icon = "target";
    this.description = "Daily habit tracking widget";
  }
  render(props2) {
    const wrapper2 = this.createWrapper(props2);
    const container = document.createElement("div");
    container.className = "widget-habit-tracker";
    const header = document.createElement("div");
    header.className = "widget-habit-tracker__header";
    const title = document.createElement("h3");
    title.className = "widget-habit-tracker__title";
    title.textContent = props2.title || "Today's Habits";
    header.appendChild(title);
    const dateEl = document.createElement("span");
    dateEl.className = "widget-habit-tracker__date";
    dateEl.textContent = (/* @__PURE__ */ new Date()).toLocaleDateString("en-US", {
      weekday: "long",
      month: "short",
      day: "numeric"
    });
    header.appendChild(dateEl);
    container.appendChild(header);
    const listContainer = document.createElement("div");
    listContainer.className = "widget-habit-tracker__list";
    const habits = props2.habits || this.getSampleHabits();
    if (habits.length === 0) {
      const empty = document.createElement("div");
      empty.className = "widget-habit-tracker__empty";
      empty.textContent = "No habits yet. Add your first habit!";
      listContainer.appendChild(empty);
    } else {
      for (const item of habits) {
        const habitEl = this.createHabitElement(item, props2);
        listContainer.appendChild(habitEl);
      }
    }
    container.appendChild(listContainer);
    if (props2.showSummary !== false && habits.length > 0) {
      const summary = this.createSummaryElement(habits);
      container.appendChild(summary);
    }
    wrapper2.appendChild(container);
    return wrapper2;
  }
  createHabitElement(item, props2) {
    const { habit, record, stats } = item;
    const habitEl = document.createElement("div");
    habitEl.className = "habit-item";
    if (record?.completed) {
      habitEl.classList.add("habit-item--completed");
    }
    const iconEl = document.createElement("div");
    iconEl.className = "habit-item__icon";
    iconEl.style.backgroundColor = habit.color;
    iconEl.textContent = habit.icon;
    habitEl.appendChild(iconEl);
    const content = document.createElement("div");
    content.className = "habit-item__content";
    const name = document.createElement("span");
    name.className = "habit-item__name";
    name.textContent = habit.name;
    content.appendChild(name);
    if (habit.target > 1) {
      const progress = document.createElement("div");
      progress.className = "habit-item__progress";
      const bar = document.createElement("div");
      bar.className = "habit-item__progress-bar";
      const percentage = record ? record.value / habit.target * 100 : 0;
      bar.style.width = `${Math.min(100, percentage)}%`;
      bar.style.backgroundColor = habit.color;
      progress.appendChild(bar);
      content.appendChild(progress);
      const valueText = document.createElement("span");
      valueText.className = "habit-item__value";
      valueText.textContent = `${record?.value || 0}/${habit.target} ${habit.unit || ""}`;
      content.appendChild(valueText);
    }
    if (props2.showStreak !== false && stats && stats.currentStreak > 0) {
      const streak = document.createElement("span");
      streak.className = "habit-item__streak";
      streak.innerHTML = `\u{1F525} ${stats.currentStreak}`;
      content.appendChild(streak);
    }
    habitEl.appendChild(content);
    const toggleBtn = document.createElement("button");
    toggleBtn.className = "habit-item__toggle";
    toggleBtn.textContent = record?.completed ? "\u2713" : "";
    toggleBtn.style.borderColor = habit.color;
    if (record?.completed) {
      toggleBtn.style.backgroundColor = habit.color;
    }
    if (props2.interactive !== false) {
      toggleBtn.onclick = (e) => {
        e.stopPropagation();
        habitEl.classList.toggle("habit-item--completed");
        const isCompleted = habitEl.classList.contains("habit-item--completed");
        toggleBtn.textContent = isCompleted ? "\u2713" : "";
        toggleBtn.style.backgroundColor = isCompleted ? habit.color : "";
        habitEl.dispatchEvent(new CustomEvent("habit-toggle", {
          bubbles: true,
          detail: { habitId: habit.id, completed: isCompleted }
        }));
      };
    }
    habitEl.appendChild(toggleBtn);
    return habitEl;
  }
  createSummaryElement(habits) {
    const summary = document.createElement("div");
    summary.className = "widget-habit-tracker__summary";
    const completed = habits.filter((h) => h.record?.completed).length;
    const total = habits.length;
    const percentage = total > 0 ? Math.round(completed / total * 100) : 0;
    const ring = document.createElement("div");
    ring.className = "habit-summary-ring";
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", "0 0 36 36");
    const bgCircle = document.createElementNS("http://www.w3.org/2000/svg", "circle");
    bgCircle.setAttribute("cx", "18");
    bgCircle.setAttribute("cy", "18");
    bgCircle.setAttribute("r", "15.9");
    bgCircle.setAttribute("fill", "none");
    bgCircle.setAttribute("stroke", "var(--background-modifier-border)");
    bgCircle.setAttribute("stroke-width", "3");
    const progressCircle = document.createElementNS("http://www.w3.org/2000/svg", "circle");
    progressCircle.setAttribute("cx", "18");
    progressCircle.setAttribute("cy", "18");
    progressCircle.setAttribute("r", "15.9");
    progressCircle.setAttribute("fill", "none");
    progressCircle.setAttribute("stroke", "var(--interactive-accent)");
    progressCircle.setAttribute("stroke-width", "3");
    progressCircle.setAttribute("stroke-linecap", "round");
    progressCircle.setAttribute("stroke-dasharray", `${percentage} 100`);
    progressCircle.setAttribute("transform", "rotate(-90 18 18)");
    svg.appendChild(bgCircle);
    svg.appendChild(progressCircle);
    const percentText = document.createElement("span");
    percentText.className = "habit-summary-percent";
    percentText.textContent = `${percentage}%`;
    ring.appendChild(svg);
    ring.appendChild(percentText);
    summary.appendChild(ring);
    const text = document.createElement("div");
    text.className = "habit-summary-text";
    const count = document.createElement("span");
    count.className = "habit-summary-count";
    count.textContent = `${completed}/${total}`;
    text.appendChild(count);
    const label = document.createElement("span");
    label.className = "habit-summary-label";
    label.textContent = "completed today";
    text.appendChild(label);
    summary.appendChild(text);
    return summary;
  }
  getSampleHabits() {
    return [
      {
        habit: {
          id: "sample_1",
          name: "Exercise",
          icon: "\u{1F3C3}",
          color: "#10B981",
          frequency: "daily",
          target: 1,
          startDate: "2024-01-01",
          archived: false,
          order: 0,
          createdAt: (/* @__PURE__ */ new Date()).toISOString()
        },
        record: {
          id: "r1",
          habitId: "sample_1",
          date: (/* @__PURE__ */ new Date()).toISOString().split("T")[0],
          value: 1,
          completed: true,
          timestamp: (/* @__PURE__ */ new Date()).toISOString()
        },
        stats: { habitId: "sample_1", currentStreak: 7, longestStreak: 14, totalCompleted: 45, totalDays: 50, completionRate: 90 }
      },
      {
        habit: {
          id: "sample_2",
          name: "Read 20 pages",
          icon: "\u{1F4DA}",
          color: "#3B82F6",
          frequency: "daily",
          target: 20,
          unit: "pages",
          startDate: "2024-01-01",
          archived: false,
          order: 1,
          createdAt: (/* @__PURE__ */ new Date()).toISOString()
        },
        record: {
          id: "r2",
          habitId: "sample_2",
          date: (/* @__PURE__ */ new Date()).toISOString().split("T")[0],
          value: 15,
          completed: false,
          timestamp: (/* @__PURE__ */ new Date()).toISOString()
        },
        stats: { habitId: "sample_2", currentStreak: 3, longestStreak: 10, totalCompleted: 30, totalDays: 50, completionRate: 60 }
      },
      {
        habit: {
          id: "sample_3",
          name: "Meditate",
          icon: "\u{1F9D8}",
          color: "#8B5CF6",
          frequency: "daily",
          target: 1,
          startDate: "2024-01-01",
          archived: false,
          order: 2,
          createdAt: (/* @__PURE__ */ new Date()).toISOString()
        },
        stats: { habitId: "sample_3", currentStreak: 0, longestStreak: 5, totalCompleted: 20, totalDays: 50, completionRate: 40 }
      }
    ];
  }
  getEditorConfig() {
    return {
      properties: [
        {
          name: "title",
          type: "string",
          label: "Title",
          default: "Today's Habits"
        },
        {
          name: "showStreak",
          type: "boolean",
          label: "Show Streak",
          default: true
        },
        {
          name: "showSummary",
          type: "boolean",
          label: "Show Summary",
          default: true
        },
        {
          name: "compact",
          type: "boolean",
          label: "Compact Mode",
          default: false
        }
      ]
    };
  }
};

// src/components/dashboard/Search.ts
var SearchComponent = class extends BaseComponent {
  constructor() {
    super(...arguments);
    this.type = "search";
    this.name = "Search";
    this.category = "info";
    this.icon = "search";
    this.description = "Quick search box";
  }
  render(props2) {
    const wrapper2 = this.createWrapper(props2);
    const container = document.createElement("div");
    container.className = "widget-search";
    const inputWrapper = document.createElement("div");
    inputWrapper.className = "widget-search__wrapper";
    const icon = document.createElement("span");
    icon.className = "widget-search__icon";
    icon.textContent = "\u{1F50D}";
    const input = document.createElement("input");
    input.type = "text";
    input.className = "widget-search__input";
    input.placeholder = props2.placeholder || "Search notes...";
    inputWrapper.appendChild(icon);
    inputWrapper.appendChild(input);
    input.onkeydown = (e) => {
      if (e.key === "Enter" && input.value.trim()) {
        this.performSearch(input.value.trim());
      }
    };
    container.appendChild(inputWrapper);
    if (props2.showQuickActions) {
      const actions = document.createElement("div");
      actions.className = "widget-search__actions";
      const newNote = document.createElement("button");
      newNote.className = "widget-search__action";
      newNote.textContent = "+ New Note";
      newNote.onclick = () => this.createNewNote();
      actions.appendChild(newNote);
      container.appendChild(actions);
    }
    wrapper2.appendChild(container);
    return wrapper2;
  }
  performSearch(query) {
    const app = window.app;
    if (app?.internalPlugins?.plugins?.["global-search"]) {
      const searchPlugin = app.internalPlugins.plugins["global-search"];
      if (searchPlugin?.instance) {
        searchPlugin.instance.openGlobalSearch(query);
      }
    }
  }
  createNewNote() {
    const app = window.app;
    if (app?.commands?.executeCommandById) {
      app.commands.executeCommandById("file-explorer:new-file");
    }
  }
  getEditorConfig() {
    return {
      properties: [
        {
          name: "placeholder",
          type: "string",
          label: "Placeholder",
          default: "Search notes..."
        },
        {
          name: "showQuickActions",
          type: "boolean",
          label: "Show Quick Actions",
          default: false
        }
      ]
    };
  }
};

// src/components/dashboard/Notes.ts
var NotesComponent = class extends BaseComponent {
  constructor() {
    super(...arguments);
    this.type = "notes";
    this.name = "Notes Preview";
    this.category = "info";
    this.icon = "file-text";
    this.description = "Preview a note";
  }
  render(props2) {
    const wrapper2 = this.createWrapper(props2);
    const container = document.createElement("div");
    container.className = "widget-notes";
    if (props2.title) {
      const title = document.createElement("h3");
      title.className = "widget-notes__title";
      title.textContent = props2.title;
      container.appendChild(title);
    }
    const content = document.createElement("div");
    content.className = "widget-notes__content";
    if (props2.content) {
      content.innerHTML = props2.content;
    } else if (props2.notePath) {
      this.loadNoteContent(props2.notePath, content);
    } else {
      content.innerHTML = `
                <div class="widget-notes__placeholder">
                    <span>\u{1F4DD}</span>
                    <span>Configure note path in widget settings</span>
                </div>
            `;
    }
    container.appendChild(content);
    if (props2.notePath) {
      container.style.cursor = "pointer";
      container.onclick = () => this.openNote(props2.notePath);
    }
    wrapper2.appendChild(container);
    return wrapper2;
  }
  loadNoteContent(path, container) {
    const app = window.app;
    if (!app?.vault) {
      container.textContent = "Unable to load note";
      return;
    }
    const file = app.vault.getAbstractFileByPath(path);
    if (!file) {
      container.innerHTML = `<div class="widget-notes__error">Note not found: ${path}</div>`;
      return;
    }
    app.vault.cachedRead(file).then((content) => {
      const lines = content.split("\n").slice(0, 20);
      container.innerHTML = this.renderMarkdown(lines.join("\n"));
    }).catch(() => {
      container.textContent = "Failed to load note";
    });
  }
  renderMarkdown(content) {
    return content.replace(/^### (.*$)/gm, "<h3>$1</h3>").replace(/^## (.*$)/gm, "<h2>$1</h2>").replace(/^# (.*$)/gm, "<h1>$1</h1>").replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>").replace(/\*(.*?)\*/g, "<em>$1</em>").replace(/`(.*?)`/g, "<code>$1</code>").replace(/^- (.*$)/gm, "<li>$1</li>").replace(/\n/g, "<br>");
  }
  openNote(path) {
    const app = window.app;
    if (app?.workspace) {
      app.workspace.openLinkText(path, "", false);
    }
  }
  getEditorConfig() {
    return {
      properties: [
        {
          name: "title",
          type: "string",
          label: "Title",
          default: ""
        },
        {
          name: "notePath",
          type: "string",
          label: "Note Path",
          default: "",
          placeholder: "e.g., Daily/2024-01-15.md"
        },
        {
          name: "content",
          type: "code",
          label: "Content (HTML)",
          default: "",
          placeholder: "Or enter content directly"
        }
      ]
    };
  }
};

// src/types/gallery.ts
var DEFAULT_GALLERY_SETTINGS = {
  folders: ["attachments", "images"],
  excludeFolders: [],
  thumbnailSize: 200,
  autoIndex: true,
  indexInterval: 300,
  columns: 4,
  gap: 8,
  showDate: true,
  showFilename: false
};

// src/components/dashboard/Gallery.ts
var GalleryComponent = class extends BaseComponent {
  constructor() {
    super(...arguments);
    this.type = "gallery";
    this.name = "Gallery";
    this.category = "gallery";
    this.icon = "image";
    this.description = "Image waterfall gallery";
  }
  render(props2) {
    const wrapper2 = this.createWrapper(props2);
    const container = document.createElement("div");
    container.className = "widget-gallery";
    const header = document.createElement("div");
    header.className = "widget-gallery__header";
    if (props2.title) {
      const title = document.createElement("h3");
      title.className = "widget-gallery__title";
      title.textContent = props2.title;
      header.appendChild(title);
    }
    const controls = document.createElement("div");
    controls.className = "widget-gallery__controls";
    const columns = props2.columns || DEFAULT_GALLERY_SETTINGS.columns;
    const gap = props2.gap || DEFAULT_GALLERY_SETTINGS.gap;
    container.appendChild(header);
    const grid = document.createElement("div");
    grid.className = "widget-gallery__grid";
    grid.style.setProperty("--gallery-columns", String(columns));
    grid.style.setProperty("--gallery-gap", `${gap}px`);
    const images = props2.images || this.getSampleImages(props2.limit || 12);
    if (images.length === 0) {
      const empty = document.createElement("div");
      empty.className = "widget-gallery__empty";
      empty.innerHTML = `
                <span class="widget-gallery__empty-icon">\u{1F5BC}\uFE0F</span>
                <span class="widget-gallery__empty-text">No images yet</span>
            `;
      grid.appendChild(empty);
    } else {
      const columns_el = [];
      for (let i = 0; i < columns; i++) {
        const col = document.createElement("div");
        col.className = "widget-gallery__column";
        columns_el.push(col);
        grid.appendChild(col);
      }
      for (let i = 0; i < images.length; i++) {
        const colIndex = i % columns;
        const imageEl = this.createImageElement(images[i], props2);
        columns_el[colIndex].appendChild(imageEl);
      }
    }
    container.appendChild(grid);
    if (props2.showLoadMore !== false && images.length >= (props2.limit || 12)) {
      const loadMore = document.createElement("button");
      loadMore.className = "widget-gallery__load-more";
      loadMore.textContent = "Load More";
      loadMore.onclick = () => {
        loadMore.dispatchEvent(new CustomEvent("gallery-load-more", { bubbles: true }));
      };
      container.appendChild(loadMore);
    }
    wrapper2.appendChild(container);
    return wrapper2;
  }
  createImageElement(image, props2) {
    const item = document.createElement("div");
    item.className = "gallery-item";
    item.setAttribute("data-image-id", image.id);
    const imgContainer = document.createElement("div");
    imgContainer.className = "gallery-item__image";
    const img = document.createElement("img");
    img.loading = "lazy";
    img.alt = image.filename;
    if (image.path.startsWith("http") || image.path.startsWith("data:")) {
      img.src = image.path;
    } else {
      const app = window.app;
      if (app?.vault) {
        const file = app.vault.getAbstractFileByPath(image.path);
        if (file) {
          img.src = app.vault.getResourcePath(file);
        } else {
          img.src = this.generatePlaceholder(image.filename);
        }
      } else {
        img.src = this.generatePlaceholder(image.filename);
      }
    }
    img.onerror = () => {
      img.src = this.generatePlaceholder(image.filename);
    };
    imgContainer.appendChild(img);
    item.appendChild(imgContainer);
    const overlay = document.createElement("div");
    overlay.className = "gallery-item__overlay";
    if (props2.showDate !== false && image.modifiedAt) {
      const date = document.createElement("span");
      date.className = "gallery-item__date";
      date.textContent = this.formatDate(image.modifiedAt);
      overlay.appendChild(date);
    }
    if (props2.showFilename) {
      const filename = document.createElement("span");
      filename.className = "gallery-item__filename";
      filename.textContent = image.filename;
      overlay.appendChild(filename);
    }
    if (overlay.children.length > 0) {
      item.appendChild(overlay);
    }
    item.onclick = () => {
      item.dispatchEvent(new CustomEvent("image-click", {
        bubbles: true,
        detail: { image }
      }));
    };
    return item;
  }
  generatePlaceholder(filename) {
    const colors = ["#7C3AED", "#3B82F6", "#10B981", "#F59E0B", "#EF4444"];
    const color = colors[Math.abs(this.hashCode(filename)) % colors.length];
    const svg = `
            <svg xmlns="http://www.w3.org/2000/svg" width="200" height="200" viewBox="0 0 200 200">
                <rect fill="${color}" width="200" height="200"/>
                <text x="50%" y="50%" fill="white" font-size="14" text-anchor="middle" dy=".3em" font-family="sans-serif">\u{1F4F7}</text>
            </svg>
        `;
    return `data:image/svg+xml,${encodeURIComponent(svg)}`;
  }
  hashCode(str) {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      hash = (hash << 5) - hash + str.charCodeAt(i);
      hash |= 0;
    }
    return hash;
  }
  formatDate(dateStr) {
    const date = new Date(dateStr);
    const now = /* @__PURE__ */ new Date();
    const diff = now.getTime() - date.getTime();
    const days = Math.floor(diff / 864e5);
    if (days === 0)
      return "Today";
    if (days === 1)
      return "Yesterday";
    if (days < 7)
      return `${days}d ago`;
    return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
  }
  getSampleImages(limit) {
    const samples = [];
    const colors = ["#7C3AED", "#3B82F6", "#10B981", "#F59E0B", "#EF4444", "#EC4899"];
    for (let i = 0; i < limit; i++) {
      const color = colors[i % colors.length];
      const height = 100 + i * 30 % 150;
      samples.push({
        id: `sample_${i}`,
        path: `data:image/svg+xml,${encodeURIComponent(`
                    <svg xmlns="http://www.w3.org/2000/svg" width="200" height="${height}">
                        <rect fill="${color}" width="200" height="${height}"/>
                        <text x="50%" y="50%" fill="white" font-size="24" text-anchor="middle" dy=".3em">\u{1F4F7}</text>
                    </svg>
                `)}`,
        filename: `image_${i + 1}.jpg`,
        extension: "jpg",
        size: 1e5 + i * 1e4,
        createdAt: new Date(Date.now() - i * 864e5).toISOString(),
        modifiedAt: new Date(Date.now() - i * 864e5).toISOString(),
        tags: []
      });
    }
    return samples;
  }
  getEditorConfig() {
    return {
      properties: [
        {
          name: "title",
          type: "string",
          label: "Title",
          default: "Gallery"
        },
        {
          name: "columns",
          type: "number",
          label: "Columns",
          default: 4
        },
        {
          name: "gap",
          type: "number",
          label: "Gap (px)",
          default: 8
        },
        {
          name: "limit",
          type: "number",
          label: "Max Images",
          default: 12
        },
        {
          name: "showDate",
          type: "boolean",
          label: "Show Date",
          default: true
        },
        {
          name: "showFilename",
          type: "boolean",
          label: "Show Filename",
          default: false
        },
        {
          name: "showLoadMore",
          type: "boolean",
          label: "Show Load More",
          default: true
        }
      ]
    };
  }
};

// src/components/dashboard/Weather.ts
var WeatherComponent = class extends BaseComponent {
  constructor() {
    super(...arguments);
    this.type = "weather";
    this.name = "Weather";
    this.category = "info";
    this.icon = "cloud";
    this.description = "Weather information display";
  }
  render(props2) {
    const wrapper2 = this.createWrapper(props2);
    const container = document.createElement("div");
    container.className = "widget-weather";
    const weather = props2.weather || this.getSampleWeather();
    const main = document.createElement("div");
    main.className = "widget-weather__main";
    const iconEl = document.createElement("div");
    iconEl.className = "widget-weather__icon";
    iconEl.textContent = weather.icon;
    main.appendChild(iconEl);
    const tempContainer = document.createElement("div");
    tempContainer.className = "widget-weather__temp-container";
    const temp = document.createElement("div");
    temp.className = "widget-weather__temp";
    const unit = props2.unit || "celsius";
    temp.textContent = `${Math.round(weather.temp)}\xB0`;
    tempContainer.appendChild(temp);
    const condition = document.createElement("div");
    condition.className = "widget-weather__condition";
    condition.textContent = weather.condition;
    tempContainer.appendChild(condition);
    const location = document.createElement("div");
    location.className = "widget-weather__location";
    location.textContent = weather.location;
    tempContainer.appendChild(location);
    main.appendChild(tempContainer);
    container.appendChild(main);
    if (props2.showDetails !== false) {
      const details = document.createElement("div");
      details.className = "widget-weather__details";
      if (weather.humidity) {
        const humidity = document.createElement("div");
        humidity.className = "widget-weather__detail";
        humidity.innerHTML = `<span class="detail-icon">\u{1F4A7}</span><span class="detail-value">${weather.humidity}%</span><span class="detail-label">Humidity</span>`;
        details.appendChild(humidity);
      }
      if (weather.wind) {
        const wind = document.createElement("div");
        wind.className = "widget-weather__detail";
        wind.innerHTML = `<span class="detail-icon">\u{1F4A8}</span><span class="detail-value">${weather.wind} km/h</span><span class="detail-label">Wind</span>`;
        details.appendChild(wind);
      }
      container.appendChild(details);
    }
    if (props2.showForecast && weather.forecast) {
      const forecast = document.createElement("div");
      forecast.className = "widget-weather__forecast";
      for (const day of weather.forecast) {
        const dayEl = document.createElement("div");
        dayEl.className = "widget-weather__forecast-day";
        dayEl.innerHTML = `
                    <span class="forecast-day-name">${day.day}</span>
                    <span class="forecast-day-icon">${day.icon}</span>
                    <span class="forecast-day-temps">${day.high}\xB0 / ${day.low}\xB0</span>
                `;
        forecast.appendChild(dayEl);
      }
      container.appendChild(forecast);
    }
    wrapper2.appendChild(container);
    return wrapper2;
  }
  getSampleWeather() {
    const conditions = [
      { condition: "Sunny", icon: "\u2600\uFE0F" },
      { condition: "Partly Cloudy", icon: "\u26C5" },
      { condition: "Cloudy", icon: "\u2601\uFE0F" },
      { condition: "Rainy", icon: "\u{1F327}\uFE0F" },
      { condition: "Snowy", icon: "\u2744\uFE0F" }
    ];
    const random = Math.floor(Math.random() * conditions.length);
    return {
      temp: 18 + Math.random() * 15,
      condition: conditions[random].condition,
      icon: conditions[random].icon,
      location: "Your Location",
      humidity: 45 + Math.floor(Math.random() * 30),
      wind: 5 + Math.floor(Math.random() * 20),
      forecast: [
        { day: "Mon", high: 25, low: 18, icon: "\u2600\uFE0F" },
        { day: "Tue", high: 23, low: 16, icon: "\u26C5" },
        { day: "Wed", high: 20, low: 14, icon: "\u{1F327}\uFE0F" },
        { day: "Thu", high: 22, low: 15, icon: "\u26C5" },
        { day: "Fri", high: 26, low: 18, icon: "\u2600\uFE0F" }
      ]
    };
  }
  getEditorConfig() {
    return {
      properties: [
        {
          name: "unit",
          type: "select",
          label: "Temperature Unit",
          default: "celsius",
          options: [
            { label: "Celsius", value: "celsius" },
            { label: "Fahrenheit", value: "fahrenheit" }
          ]
        },
        {
          name: "showDetails",
          type: "boolean",
          label: "Show Details",
          default: true
        },
        {
          name: "showForecast",
          type: "boolean",
          label: "Show 5-Day Forecast",
          default: false
        },
        {
          name: "location",
          type: "string",
          label: "Location",
          default: "",
          placeholder: "City name"
        }
      ]
    };
  }
};

// src/components/dashboard/Quote.ts
var QuoteComponent = class extends BaseComponent {
  constructor() {
    super(...arguments);
    this.type = "quote";
    this.name = "Quote";
    this.category = "basic";
    this.icon = "quote";
    this.description = "Daily inspirational quote";
    this.quotes = [
      { text: "The only way to do great work is to love what you do.", author: "Steve Jobs" },
      { text: "Innovation distinguishes between a leader and a follower.", author: "Steve Jobs" },
      { text: "Stay hungry, stay foolish.", author: "Steve Jobs" },
      { text: "The future belongs to those who believe in the beauty of their dreams.", author: "Eleanor Roosevelt" },
      { text: "It is during our darkest moments that we must focus to see the light.", author: "Aristotle" },
      { text: "The only impossible journey is the one you never begin.", author: "Tony Robbins" },
      { text: "Success is not final, failure is not fatal: it is the courage to continue that counts.", author: "Winston Churchill" },
      { text: "Believe you can and you're halfway there.", author: "Theodore Roosevelt" },
      { text: "The best time to plant a tree was 20 years ago. The second best time is now.", author: "Chinese Proverb" },
      { text: "Your time is limited, don't waste it living someone else's life.", author: "Steve Jobs" },
      { text: "The only limit to our realization of tomorrow is our doubts of today.", author: "Franklin D. Roosevelt" },
      { text: "Do what you can, with what you have, where you are.", author: "Theodore Roosevelt" },
      { text: "Act as if what you do makes a difference. It does.", author: "William James" },
      { text: "What you get by achieving your goals is not as important as what you become by achieving your goals.", author: "Zig Ziglar" },
      { text: "The mind is everything. What you think you become.", author: "Buddha" }
    ];
  }
  render(props2) {
    const wrapper2 = this.createWrapper(props2);
    const container = document.createElement("div");
    container.className = "widget-quote";
    const quote = this.getQuote(props2);
    const quoteIcon = document.createElement("div");
    quoteIcon.className = "widget-quote__icon";
    quoteIcon.textContent = '"';
    container.appendChild(quoteIcon);
    const text = document.createElement("p");
    text.className = "widget-quote__text";
    text.textContent = quote.text;
    container.appendChild(text);
    const author = document.createElement("div");
    author.className = "widget-quote__author";
    author.textContent = `\u2014 ${quote.author}`;
    container.appendChild(author);
    if (props2.showRefresh !== false) {
      const refreshBtn = document.createElement("button");
      refreshBtn.className = "widget-quote__refresh";
      refreshBtn.textContent = "\u21BB";
      refreshBtn.title = "New Quote";
      refreshBtn.onclick = () => {
        const newQuote = this.getRandomQuote();
        text.textContent = newQuote.text;
        author.textContent = `\u2014 ${newQuote.author}`;
      };
      container.appendChild(refreshBtn);
    }
    wrapper2.appendChild(container);
    return wrapper2;
  }
  getQuote(props2) {
    if (props2.quote && props2.author) {
      return {
        text: props2.quote,
        author: props2.author,
        category: props2.category
      };
    }
    if (props2.mode === "daily") {
      return this.getDailyQuote();
    }
    return this.getRandomQuote();
  }
  getRandomQuote() {
    return this.quotes[Math.floor(Math.random() * this.quotes.length)];
  }
  getDailyQuote() {
    const today = /* @__PURE__ */ new Date();
    const seed = today.getFullYear() * 1e4 + (today.getMonth() + 1) * 100 + today.getDate();
    const index = seed % this.quotes.length;
    return this.quotes[index];
  }
  getEditorConfig() {
    return {
      properties: [
        {
          name: "mode",
          type: "select",
          label: "Quote Mode",
          default: "random",
          options: [
            { label: "Random", value: "random" },
            { label: "Daily (Same quote each day)", value: "daily" }
          ]
        },
        {
          name: "quote",
          type: "string",
          label: "Custom Quote",
          default: "",
          placeholder: "Enter a custom quote"
        },
        {
          name: "author",
          type: "string",
          label: "Author",
          default: "",
          placeholder: "Author name"
        },
        {
          name: "showRefresh",
          type: "boolean",
          label: "Show Refresh Button",
          default: true
        }
      ]
    };
  }
};

// src/components/dashboard/Progress.ts
var ProgressComponent = class extends BaseComponent {
  constructor() {
    super(...arguments);
    this.type = "progress";
    this.name = "Progress";
    this.category = "charts";
    this.icon = "activity";
    this.description = "Progress indicator";
  }
  render(props2) {
    const wrapper2 = this.createWrapper(props2);
    const container = document.createElement("div");
    container.className = "widget-progress";
    if (props2.title) {
      const title = document.createElement("div");
      title.className = "widget-progress__title";
      title.textContent = props2.title;
      container.appendChild(title);
    }
    const progressContainer = document.createElement("div");
    progressContainer.className = "widget-progress__container";
    const progressTrack = document.createElement("div");
    progressTrack.className = "widget-progress__track";
    const progressFill = document.createElement("div");
    progressFill.className = "widget-progress__fill";
    const value = props2.value || 0;
    const max = props2.max || 100;
    const percentage = Math.min(100, Math.max(0, value / max * 100));
    progressFill.style.width = `${percentage}%`;
    const color = props2.color || this.getProgressColor(percentage);
    progressFill.style.backgroundColor = color;
    progressTrack.appendChild(progressFill);
    progressContainer.appendChild(progressTrack);
    if (props2.showPercentage !== false) {
      const percentText = document.createElement("div");
      percentText.className = "widget-progress__percent";
      percentText.textContent = `${Math.round(percentage)}%`;
      progressContainer.appendChild(percentText);
    }
    container.appendChild(progressContainer);
    if (props2.showValue) {
      const valueText = document.createElement("div");
      valueText.className = "widget-progress__value";
      valueText.textContent = `${value} / ${max} ${props2.unit || ""}`;
      container.appendChild(valueText);
    }
    if (props2.description) {
      const desc = document.createElement("div");
      desc.className = "widget-progress__description";
      desc.textContent = props2.description;
      container.appendChild(desc);
    }
    wrapper2.appendChild(container);
    return wrapper2;
  }
  getProgressColor(percentage) {
    if (percentage < 30)
      return "#EF4444";
    if (percentage < 60)
      return "#F59E0B";
    if (percentage < 90)
      return "#10B981";
    return "#7C3AED";
  }
  getEditorConfig() {
    return {
      properties: [
        {
          name: "title",
          type: "string",
          label: "Title",
          default: "Progress"
        },
        {
          name: "value",
          type: "number",
          label: "Current Value",
          default: 65
        },
        {
          name: "max",
          type: "number",
          label: "Max Value",
          default: 100
        },
        {
          name: "unit",
          type: "string",
          label: "Unit",
          default: "",
          placeholder: "e.g., tasks, pages"
        },
        {
          name: "color",
          type: "color",
          label: "Color",
          default: ""
        },
        {
          name: "showPercentage",
          type: "boolean",
          label: "Show Percentage",
          default: true
        },
        {
          name: "showValue",
          type: "boolean",
          label: "Show Value",
          default: false
        },
        {
          name: "description",
          type: "string",
          label: "Description",
          default: ""
        }
      ]
    };
  }
};

// src/components/dashboard/StreakCalendar.ts
var StreakCalendarComponent = class extends BaseComponent {
  constructor() {
    super(...arguments);
    this.type = "streak";
    this.name = "Streak Calendar";
    this.category = "habits";
    this.icon = "flame";
    this.description = "Habit streak heatmap calendar";
  }
  render(props2) {
    const wrapper2 = this.createWrapper(props2);
    const container = document.createElement("div");
    container.className = "widget-streak-calendar";
    const header = document.createElement("div");
    header.className = "widget-streak-calendar__header";
    if (props2.title) {
      const title = document.createElement("h3");
      title.className = "widget-streak-calendar__title";
      title.textContent = props2.title;
      header.appendChild(title);
    }
    const nav = document.createElement("div");
    nav.className = "widget-streak-calendar__nav";
    let currentDate = /* @__PURE__ */ new Date();
    let displayYear = currentDate.getFullYear();
    let displayMonth = currentDate.getMonth();
    const prevBtn = document.createElement("button");
    prevBtn.className = "streak-nav-btn";
    prevBtn.textContent = "\u25C0";
    prevBtn.onclick = () => {
      displayMonth--;
      if (displayMonth < 0) {
        displayMonth = 11;
        displayYear--;
      }
      this.renderMonth(container, displayYear, displayMonth, props2);
    };
    const monthLabel = document.createElement("span");
    monthLabel.className = "streak-month-label";
    monthLabel.textContent = this.formatMonth(displayYear, displayMonth);
    const nextBtn = document.createElement("button");
    nextBtn.className = "streak-nav-btn";
    nextBtn.textContent = "\u25B6";
    nextBtn.onclick = () => {
      displayMonth++;
      if (displayMonth > 11) {
        displayMonth = 0;
        displayYear++;
      }
      this.renderMonth(container, displayYear, displayMonth, props2);
    };
    nav.appendChild(prevBtn);
    nav.appendChild(monthLabel);
    nav.appendChild(nextBtn);
    header.appendChild(nav);
    container.appendChild(header);
    this.renderMonth(container, displayYear, displayMonth, props2);
    if (props2.showLegend !== false) {
      const legend = this.createLegend();
      container.appendChild(legend);
    }
    if (props2.showStats !== false) {
      const stats = this.createStats(props2);
      container.appendChild(stats);
    }
    wrapper2.appendChild(container);
    return wrapper2;
  }
  renderMonth(container, year, month, props2) {
    const existing = container.querySelector(".widget-streak-calendar__grid");
    if (existing)
      existing.remove();
    const label = container.querySelector(".streak-month-label");
    if (label)
      label.textContent = this.formatMonth(year, month);
    const grid = document.createElement("div");
    grid.className = "widget-streak-calendar__grid";
    const weekdays = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
    for (const day of weekdays) {
      const dayHeader = document.createElement("div");
      dayHeader.className = "streak-weekday";
      dayHeader.textContent = day;
      grid.appendChild(dayHeader);
    }
    const streakData = this.getStreakData(year, month, props2);
    const firstDay = new Date(year, month, 1);
    const startingDay = firstDay.getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    for (let i = 0; i < startingDay; i++) {
      const empty = document.createElement("div");
      empty.className = "streak-day streak-day--empty";
      grid.appendChild(empty);
    }
    for (let day = 1; day <= daysInMonth; day++) {
      const dateStr = `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
      const dayData = streakData[dateStr];
      const dayEl = document.createElement("div");
      dayEl.className = "streak-day";
      const level = this.getIntensityLevel(dayData, props2);
      dayEl.classList.add(`streak-day--level-${level}`);
      const dayNum = document.createElement("span");
      dayNum.className = "streak-day__num";
      dayNum.textContent = String(day);
      dayEl.appendChild(dayNum);
      if (dayData) {
        dayEl.title = `${dateStr}: ${dayData.value || 0}/${props2.target || 1}`;
      }
      grid.appendChild(dayEl);
    }
    container.appendChild(grid);
  }
  getIntensityLevel(dayData, props2) {
    if (!dayData || !dayData.completed)
      return 0;
    if (!dayData.value || dayData.value === 0)
      return 0;
    const target = props2.target || 1;
    const ratio = dayData.value / target;
    if (ratio >= 1)
      return 4;
    if (ratio >= 0.75)
      return 3;
    if (ratio >= 0.5)
      return 2;
    if (ratio >= 0.25)
      return 1;
    return 1;
  }
  getStreakData(year, month, props2) {
    if (props2.streakData) {
      return props2.streakData;
    }
    const data = {};
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const today = /* @__PURE__ */ new Date();
    for (let day = 1; day <= daysInMonth; day++) {
      const date = new Date(year, month, day);
      const dateStr = `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
      if (date > today)
        continue;
      const daysAgo = Math.floor((today.getTime() - date.getTime()) / 864e5);
      const probability = Math.max(0.4, 0.9 - daysAgo * 0.02);
      const completed = Math.random() < probability;
      data[dateStr] = {
        date: dateStr,
        completed,
        value: completed ? props2.target || 1 : 0
      };
    }
    return data;
  }
  createLegend() {
    const legend = document.createElement("div");
    legend.className = "widget-streak-calendar__legend";
    const levels = ["Less", "1", "2", "3", "4", "More"];
    for (let i = 0; i < 5; i++) {
      const item = document.createElement("div");
      item.className = `streak-legend-item streak-day--level-${i}`;
      if (i === 0)
        item.textContent = levels[0];
      else if (i === 4)
        item.textContent = levels[5];
      legend.appendChild(item);
    }
    return legend;
  }
  createStats(props2) {
    const stats = document.createElement("div");
    stats.className = "widget-streak-calendar__stats";
    const streakData = props2.streakData || {};
    const values = Object.values(streakData);
    const completed = values.filter((d) => d.completed).length;
    const total = values.length;
    const rate = total > 0 ? Math.round(completed / total * 100) : 0;
    let currentStreak = 0;
    const today = /* @__PURE__ */ new Date();
    for (let i = 0; i < 365; i++) {
      const date = new Date(today);
      date.setDate(date.getDate() - i);
      const dateStr = date.toISOString().split("T")[0];
      if (streakData[dateStr]?.completed) {
        currentStreak++;
      } else {
        break;
      }
    }
    const statItems = [
      { label: "Current Streak", value: `${currentStreak} days`, icon: "\u{1F525}" },
      { label: "Completion", value: `${rate}%`, icon: "\u{1F4CA}" },
      { label: "Total Days", value: String(completed), icon: "\u2705" }
    ];
    for (const item of statItems) {
      const stat = document.createElement("div");
      stat.className = "streak-stat";
      stat.innerHTML = `
                <span class="streak-stat__icon">${item.icon}</span>
                <span class="streak-stat__value">${item.value}</span>
                <span class="streak-stat__label">${item.label}</span>
            `;
      stats.appendChild(stat);
    }
    return stats;
  }
  formatMonth(year, month) {
    const months = [
      "January",
      "February",
      "March",
      "April",
      "May",
      "June",
      "July",
      "August",
      "September",
      "October",
      "November",
      "December"
    ];
    return `${months[month]} ${year}`;
  }
  getEditorConfig() {
    return {
      properties: [
        {
          name: "title",
          type: "string",
          label: "Title",
          default: "Habit Streak"
        },
        {
          name: "target",
          type: "number",
          label: "Daily Target",
          default: 1
        },
        {
          name: "showLegend",
          type: "boolean",
          label: "Show Legend",
          default: true
        },
        {
          name: "showStats",
          type: "boolean",
          label: "Show Statistics",
          default: true
        }
      ]
    };
  }
};

// src/components/dashboard/WeeklyStats.ts
var WeeklyStatsComponent = class extends BaseComponent {
  constructor() {
    super(...arguments);
    this.type = "weeklystats";
    this.name = "Weekly Stats";
    this.category = "habits";
    this.icon = "bar-chart-2";
    this.description = "Weekly habit statistics";
  }
  render(props2) {
    const wrapper2 = this.createWrapper(props2);
    const container = document.createElement("div");
    container.className = "widget-weekly-stats";
    const header = document.createElement("div");
    header.className = "widget-weekly-stats__header";
    if (props2.title) {
      const title = document.createElement("h3");
      title.className = "widget-weekly-stats__title";
      title.textContent = props2.title;
      header.appendChild(title);
    }
    const weekRange = document.createElement("span");
    weekRange.className = "widget-weekly-stats__range";
    weekRange.textContent = this.getWeekRange();
    header.appendChild(weekRange);
    container.appendChild(header);
    const stats = props2.stats || this.getSampleStats();
    const chartContainer = document.createElement("div");
    chartContainer.className = "widget-weekly-stats__chart";
    const yAxis = document.createElement("div");
    yAxis.className = "weekly-stats__y-axis";
    for (let i = 100; i >= 0; i -= 25) {
      const label = document.createElement("span");
      label.textContent = `${i}%`;
      yAxis.appendChild(label);
    }
    chartContainer.appendChild(yAxis);
    const barsContainer = document.createElement("div");
    barsContainer.className = "weekly-stats__bars";
    for (const dayStats of stats) {
      const barGroup = document.createElement("div");
      barGroup.className = "weekly-stats__bar-group";
      const bar = document.createElement("div");
      bar.className = "weekly-stats__bar";
      const fill = document.createElement("div");
      fill.className = "weekly-stats__bar-fill";
      fill.style.height = `${dayStats.percentage}%`;
      fill.style.backgroundColor = this.getBarColor(dayStats.percentage, props2);
      bar.appendChild(fill);
      barGroup.appendChild(bar);
      const dayLabel = document.createElement("span");
      dayLabel.className = "weekly-stats__day-label";
      dayLabel.textContent = dayStats.day;
      barGroup.appendChild(dayLabel);
      bar.title = `${dayStats.day}: ${dayStats.completed}/${dayStats.total} (${dayStats.percentage}%)`;
      barsContainer.appendChild(barGroup);
    }
    chartContainer.appendChild(barsContainer);
    container.appendChild(chartContainer);
    const summary = document.createElement("div");
    summary.className = "widget-weekly-stats__summary";
    const totalCompleted = stats.reduce((sum, d) => sum + d.completed, 0);
    const totalPossible = stats.reduce((sum, d) => sum + d.total, 0);
    const avgRate = totalPossible > 0 ? Math.round(totalCompleted / totalPossible * 100) : 0;
    const summaryItems = [
      { label: "Completed", value: String(totalCompleted), color: "#10B981" },
      { label: "Total", value: String(totalPossible), color: "#3B82F6" },
      { label: "Average", value: `${avgRate}%`, color: "#7C3AED" }
    ];
    for (const item of summaryItems) {
      const stat = document.createElement("div");
      stat.className = "weekly-stats__summary-item";
      stat.innerHTML = `
                <span class="summary-value" style="color: ${item.color}">${item.value}</span>
                <span class="summary-label">${item.label}</span>
            `;
      summary.appendChild(stat);
    }
    container.appendChild(summary);
    if (props2.showTrend !== false) {
      const trend = this.calculateTrend(stats);
      const trendEl = document.createElement("div");
      trendEl.className = `widget-weekly-stats__trend trend--${trend.direction}`;
      trendEl.innerHTML = `
                <span class="trend-icon">${trend.direction === "up" ? "\u{1F4C8}" : trend.direction === "down" ? "\u{1F4C9}" : "\u27A1\uFE0F"}</span>
                <span class="trend-text">${trend.text}</span>
            `;
      container.appendChild(trendEl);
    }
    wrapper2.appendChild(container);
    return wrapper2;
  }
  getBarColor(percentage, props2) {
    if (props2.color)
      return props2.color;
    if (percentage >= 80)
      return "#10B981";
    if (percentage >= 60)
      return "#3B82F6";
    if (percentage >= 40)
      return "#F59E0B";
    return "#EF4444";
  }
  getSampleStats() {
    const days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
    return days.map((day) => {
      const completed = Math.floor(Math.random() * 5);
      const total = 5;
      return {
        day,
        completed,
        total,
        percentage: Math.round(completed / total * 100)
      };
    });
  }
  getWeekRange() {
    const today = /* @__PURE__ */ new Date();
    const dayOfWeek = today.getDay();
    const startOfWeek = new Date(today);
    startOfWeek.setDate(today.getDate() - dayOfWeek);
    const endOfWeek = new Date(startOfWeek);
    endOfWeek.setDate(startOfWeek.getDate() + 6);
    const format = (d) => d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
    return `${format(startOfWeek)} - ${format(endOfWeek)}`;
  }
  calculateTrend(stats) {
    if (stats.length < 2) {
      return { direction: "stable", text: "Not enough data" };
    }
    const firstHalf = stats.slice(0, Math.floor(stats.length / 2));
    const secondHalf = stats.slice(Math.floor(stats.length / 2));
    const firstAvg = firstHalf.reduce((sum, d) => sum + d.percentage, 0) / firstHalf.length;
    const secondAvg = secondHalf.reduce((sum, d) => sum + d.percentage, 0) / secondHalf.length;
    const diff = secondAvg - firstAvg;
    if (diff > 10) {
      return { direction: "up", text: `+${Math.round(diff)}% this half` };
    } else if (diff < -10) {
      return { direction: "down", text: `${Math.round(diff)}% this half` };
    } else {
      return { direction: "stable", text: "Consistent performance" };
    }
  }
  getEditorConfig() {
    return {
      properties: [
        {
          name: "title",
          type: "string",
          label: "Title",
          default: "Weekly Stats"
        },
        {
          name: "color",
          type: "color",
          label: "Bar Color (auto if empty)",
          default: ""
        },
        {
          name: "showTrend",
          type: "boolean",
          label: "Show Trend",
          default: true
        }
      ]
    };
  }
};

// src/editor/ComponentEditor.ts
var import_obsidian3 = require("obsidian");

// src/editor/ComponentPalette.ts
var ComponentPalette = class {
  constructor(onDragStart) {
    this.filter = "";
    this.category = "all";
    this.onDragStart = onDragStart;
    this.container = this.createContainer();
  }
  createContainer() {
    const container = document.createElement("div");
    container.className = "component-palette";
    return container;
  }
  render() {
    this.container.innerHTML = "";
    const searchContainer = document.createElement("div");
    searchContainer.className = "component-palette__search";
    const searchInput = document.createElement("input");
    searchInput.type = "text";
    searchInput.placeholder = "Search components...";
    searchInput.className = "component-palette__search-input";
    searchInput.value = this.filter;
    searchInput.oninput = (e) => {
      this.filter = e.target.value;
      this.renderComponentList();
    };
    searchContainer.appendChild(searchInput);
    this.container.appendChild(searchContainer);
    const categoryFilter = document.createElement("div");
    categoryFilter.className = "component-palette__categories";
    const categories = [
      { label: "All", value: "all" },
      { label: "UI", value: "ui" },
      { label: "Content", value: "content" },
      { label: "Charts", value: "visualization" },
      { label: "Custom", value: "custom" }
    ];
    for (const cat of categories) {
      const btn = document.createElement("button");
      btn.className = `component-palette__category-btn ${this.category === cat.value ? "active" : ""}`;
      btn.textContent = cat.label;
      btn.onclick = () => {
        this.category = cat.value;
        this.renderComponentList();
        categoryFilter.querySelectorAll(".component-palette__category-btn").forEach((b) => {
          b.classList.toggle("active", b === btn);
        });
      };
      categoryFilter.appendChild(btn);
    }
    this.container.appendChild(categoryFilter);
    const listContainer = document.createElement("div");
    listContainer.className = "component-palette__list";
    listContainer.setAttribute("data-list", "true");
    this.container.appendChild(listContainer);
    this.renderComponentList();
    return this.container;
  }
  renderComponentList() {
    const listContainer = this.container.querySelector('[data-list="true"]');
    if (!listContainer)
      return;
    listContainer.innerHTML = "";
    let components = ComponentRegistry.getAllMeta();
    if (this.category !== "all") {
      components = components.filter((c) => c.category === this.category);
    }
    if (this.filter) {
      const filterLower = this.filter.toLowerCase();
      components = components.filter(
        (c) => c.name.toLowerCase().includes(filterLower) || c.description.toLowerCase().includes(filterLower)
      );
    }
    const grouped = this.groupByCategory(components);
    for (const [category, items] of Object.entries(grouped)) {
      if (items.length === 0)
        continue;
      const categoryEl = document.createElement("div");
      categoryEl.className = "component-palette__group";
      const categoryTitle = document.createElement("div");
      categoryTitle.className = "component-palette__group-title";
      categoryTitle.textContent = this.formatCategory(category);
      categoryEl.appendChild(categoryTitle);
      for (const meta of items) {
        const item = this.createPaletteItem(meta);
        categoryEl.appendChild(item);
      }
      listContainer.appendChild(categoryEl);
    }
    if (components.length === 0) {
      const empty = document.createElement("div");
      empty.className = "component-palette__empty";
      empty.textContent = "No components found";
      listContainer.appendChild(empty);
    }
  }
  createPaletteItem(meta) {
    const item = document.createElement("div");
    item.className = "component-palette__item";
    item.draggable = true;
    item.setAttribute("data-component-type", meta.type);
    const icon = document.createElement("span");
    icon.className = "component-palette__item-icon";
    icon.textContent = this.getIcon(meta.icon);
    const info = document.createElement("div");
    info.className = "component-palette__item-info";
    const name = document.createElement("span");
    name.className = "component-palette__item-name";
    name.textContent = meta.name;
    const desc = document.createElement("span");
    desc.className = "component-palette__item-desc";
    desc.textContent = meta.description;
    info.appendChild(name);
    info.appendChild(desc);
    item.appendChild(icon);
    item.appendChild(info);
    item.addEventListener("dragstart", (e) => {
      e.dataTransfer?.setData("component-type", meta.type);
      this.onDragStart(meta);
      item.classList.add("dragging");
    });
    item.addEventListener("dragend", () => {
      item.classList.remove("dragging");
    });
    return item;
  }
  groupByCategory(components) {
    return components.reduce((acc, comp) => {
      const cat = comp.category;
      if (!acc[cat])
        acc[cat] = [];
      acc[cat].push(comp);
      return acc;
    }, {});
  }
  formatCategory(category) {
    const names = {
      ui: "UI Components",
      content: "Content Blocks",
      visualization: "Data Visualization",
      custom: "Custom Components"
    };
    return names[category] || category;
  }
  getIcon(iconName) {
    const icons = {
      click: "\u{1F518}",
      layout: "\u{1F4C4}",
      maximize: "\u2B1C",
      calendar: "\u{1F4C5}",
      clock: "\u23F0",
      "check-square": "\u2611\uFE0F",
      "bar-chart": "\u{1F4CA}",
      table: "\u{1F4CB}",
      "trending-up": "\u{1F4C8}",
      puzzle: "\u{1F9E9}"
    };
    return icons[iconName] || "\u{1F4E6}";
  }
};

// src/editor/PropertyPanel.ts
var PropertyPanel = class {
  constructor(onChange, onDelete) {
    this.currentProps = null;
    this.config = null;
    this.onChange = onChange;
    this.onDelete = onDelete;
    this.container = this.createContainer();
  }
  createContainer() {
    const container = document.createElement("div");
    container.className = "property-panel";
    return container;
  }
  setComponent(props2) {
    this.currentProps = { ...props2 };
    const component = ComponentRegistry.get(props2.type);
    this.config = component?.getEditorConfig() || null;
    this.render();
  }
  clear() {
    this.currentProps = null;
    this.config = null;
    this.render();
  }
  render() {
    this.container.innerHTML = "";
    if (!this.currentProps || !this.config) {
      const empty = document.createElement("div");
      empty.className = "property-panel__empty";
      empty.innerHTML = `
                <div class="property-panel__empty-icon">\u2699\uFE0F</div>
                <div class="property-panel__empty-text">Select a component to edit its properties</div>
            `;
      this.container.appendChild(empty);
      return this.container;
    }
    const header = document.createElement("div");
    header.className = "property-panel__header";
    const title = document.createElement("h3");
    title.className = "property-panel__title";
    title.textContent = ComponentRegistry.get(this.currentProps.type)?.name || "Properties";
    const deleteBtn = document.createElement("button");
    deleteBtn.className = "property-panel__delete-btn";
    deleteBtn.textContent = "\u{1F5D1}\uFE0F";
    deleteBtn.title = "Delete component";
    deleteBtn.onclick = () => {
      if (confirm("Delete this component?")) {
        this.onDelete();
      }
    };
    header.appendChild(title);
    header.appendChild(deleteBtn);
    this.container.appendChild(header);
    const form = document.createElement("div");
    form.className = "property-panel__form";
    for (const prop of this.config.properties) {
      const field = this.createField(prop);
      form.appendChild(field);
    }
    this.container.appendChild(form);
    const idSection = document.createElement("div");
    idSection.className = "property-panel__id";
    idSection.innerHTML = `
            <span class="property-panel__id-label">ID:</span>
            <code class="property-panel__id-value">${this.currentProps.id}</code>
        `;
    this.container.appendChild(idSection);
    return this.container;
  }
  createField(prop) {
    const field = document.createElement("div");
    field.className = `property-panel__field property-panel__field--${prop.type}`;
    const label = document.createElement("label");
    label.className = "property-panel__label";
    label.textContent = prop.label;
    field.appendChild(label);
    let input;
    switch (prop.type) {
      case "string":
        input = this.createTextInput(prop);
        break;
      case "number":
        input = this.createNumberInput(prop);
        break;
      case "boolean":
        input = this.createCheckbox(prop);
        break;
      case "select":
        input = this.createSelect(prop);
        break;
      case "color":
        input = this.createColorInput(prop);
        break;
      case "code":
        input = this.createCodeEditor(prop);
        break;
      default:
        input = this.createTextInput(prop);
    }
    field.appendChild(input);
    return field;
  }
  createTextInput(prop) {
    const input = document.createElement("input");
    input.type = "text";
    input.className = "property-panel__input";
    input.value = this.currentProps?.[prop.name] ?? prop.default ?? "";
    if (prop.placeholder)
      input.placeholder = prop.placeholder;
    input.oninput = () => {
      this.updateProp(prop.name, input.value);
    };
    return input;
  }
  createNumberInput(prop) {
    const input = document.createElement("input");
    input.type = "number";
    input.className = "property-panel__input";
    input.value = String(this.currentProps?.[prop.name] ?? prop.default ?? 0);
    input.oninput = () => {
      this.updateProp(prop.name, parseFloat(input.value) || 0);
    };
    return input;
  }
  createCheckbox(prop) {
    const wrapper2 = document.createElement("div");
    wrapper2.className = "property-panel__checkbox-wrapper";
    const input = document.createElement("input");
    input.type = "checkbox";
    input.className = "property-panel__checkbox";
    input.checked = this.currentProps?.[prop.name] ?? prop.default ?? false;
    input.onchange = () => {
      this.updateProp(prop.name, input.checked);
    };
    wrapper2.appendChild(input);
    return wrapper2;
  }
  createSelect(prop) {
    const select = document.createElement("select");
    select.className = "property-panel__select";
    for (const option of prop.options || []) {
      const optEl = document.createElement("option");
      optEl.value = option.value;
      optEl.textContent = option.label;
      optEl.selected = this.currentProps?.[prop.name] === option.value;
      select.appendChild(optEl);
    }
    select.onchange = () => {
      this.updateProp(prop.name, select.value);
    };
    return select;
  }
  createColorInput(prop) {
    const wrapper2 = document.createElement("div");
    wrapper2.className = "property-panel__color-wrapper";
    const input = document.createElement("input");
    input.type = "color";
    input.className = "property-panel__color";
    input.value = this.currentProps?.[prop.name] ?? prop.default ?? "#000000";
    const textInput = document.createElement("input");
    textInput.type = "text";
    textInput.className = "property-panel__color-text";
    textInput.value = input.value;
    input.oninput = () => {
      textInput.value = input.value;
      this.updateProp(prop.name, input.value);
    };
    textInput.oninput = () => {
      if (/^#[0-9A-Fa-f]{6}$/.test(textInput.value)) {
        input.value = textInput.value;
        this.updateProp(prop.name, textInput.value);
      }
    };
    wrapper2.appendChild(input);
    wrapper2.appendChild(textInput);
    return wrapper2;
  }
  createCodeEditor(prop) {
    const textarea = document.createElement("textarea");
    textarea.className = "property-panel__textarea";
    textarea.value = this.currentProps?.[prop.name] ?? prop.default ?? "";
    if (prop.placeholder)
      textarea.placeholder = prop.placeholder;
    textarea.rows = 6;
    textarea.oninput = () => {
      this.updateProp(prop.name, textarea.value);
    };
    return textarea;
  }
  updateProp(name, value) {
    if (!this.currentProps)
      return;
    this.currentProps[name] = value;
    this.onChange({ ...this.currentProps });
  }
  getContainer() {
    return this.container;
  }
};

// src/editor/DragDropManager.ts
var DragDropManager = class {
  constructor(canvas, onComponentDrop) {
    this.dragData = null;
    this.dropIndicator = null;
    this.canvas = canvas;
    this.onComponentDrop = onComponentDrop;
    this.setupDropZone();
  }
  setupDropZone() {
    this.canvas.addEventListener("dragover", (e) => {
      e.preventDefault();
      e.dataTransfer.dropEffect = "copy";
      this.showDropIndicator(e);
    });
    this.canvas.addEventListener("dragleave", (e) => {
      if (!this.canvas.contains(e.relatedTarget)) {
        this.hideDropIndicator();
      }
    });
    this.canvas.addEventListener("drop", (e) => {
      e.preventDefault();
      this.hideDropIndicator();
      const componentType = e.dataTransfer?.getData("component-type");
      if (componentType && ComponentRegistry.has(componentType)) {
        const rect = this.canvas.getBoundingClientRect();
        const position = {
          x: e.clientX - rect.left,
          y: e.clientY - rect.top
        };
        this.onComponentDrop(componentType, position);
      }
    });
  }
  showDropIndicator(e) {
    if (!this.dropIndicator) {
      this.dropIndicator = document.createElement("div");
      this.dropIndicator.className = "drop-indicator";
    }
    const rect = this.canvas.getBoundingClientRect();
    const y = e.clientY - rect.top;
    this.dropIndicator.style.top = `${y}px`;
    this.dropIndicator.style.left = "0";
    this.dropIndicator.style.right = "0";
    if (!this.canvas.contains(this.dropIndicator)) {
      this.canvas.appendChild(this.dropIndicator);
    }
  }
  hideDropIndicator() {
    if (this.dropIndicator && this.dropIndicator.parentNode) {
      this.dropIndicator.parentNode.removeChild(this.dropIndicator);
    }
  }
  // Enable reordering of existing components
  enableReordering(container, onReorder) {
    const items = container.querySelectorAll("[data-component-id]");
    items.forEach((item, index) => {
      const el = item;
      el.draggable = true;
      el.classList.add("reorderable");
      el.addEventListener("dragstart", (e) => {
        e.dataTransfer?.setData("reorder-index", String(index));
        el.classList.add("dragging");
      });
      el.addEventListener("dragend", () => {
        el.classList.remove("dragging");
      });
      el.addEventListener("dragover", (e) => {
        e.preventDefault();
        const draggingEl = container.querySelector(".dragging");
        if (draggingEl && draggingEl !== el) {
          const rect = el.getBoundingClientRect();
          const midY = rect.top + rect.height / 2;
          if (e.clientY < midY) {
            el.parentNode?.insertBefore(draggingEl, el);
          } else {
            el.parentNode?.insertBefore(draggingEl, el.nextSibling);
          }
        }
      });
      el.addEventListener("drop", (e) => {
        e.preventDefault();
        const fromIndex = parseInt(e.dataTransfer?.getData("reorder-index") || "-1");
        const toIndex = Array.from(container.children).indexOf(el);
        if (fromIndex !== -1 && fromIndex !== toIndex) {
          onReorder(fromIndex, toIndex);
        }
      });
    });
  }
  destroy() {
    this.hideDropIndicator();
  }
};

// src/editor/ComponentEditor.ts
var VIEW_TYPE_COMPONENT_EDITOR = "component-editor-view";
var ComponentEditorView = class extends import_obsidian3.ItemView {
  constructor(leaf, plugin) {
    super(leaf);
    this.dragDropManager = null;
    this.canvas = null;
    this.currentFile = null;
    this.plugin = plugin;
    this.state = {
      components: [],
      selectedId: null,
      canvasZoom: 1
    };
    this.palette = new ComponentPalette(this.handleDragStart.bind(this));
    this.propertyPanel = new PropertyPanel(
      this.handlePropertyChange.bind(this),
      this.handleDeleteComponent.bind(this)
    );
  }
  getViewType() {
    return VIEW_TYPE_COMPONENT_EDITOR;
  }
  getDisplayText() {
    return "Component Editor";
  }
  getIcon() {
    return "layout";
  }
  async onOpen() {
    this.containerEl.addClass("component-editor-container");
    this.render();
  }
  async onClose() {
    this.dragDropManager?.destroy();
  }
  setFile(file) {
    this.currentFile = file;
    this.loadComponentsFromFile();
  }
  async loadComponentsFromFile() {
    if (!this.currentFile)
      return;
    try {
      const content = await this.app.vault.read(this.currentFile);
      this.parseComponentsFromMarkdown(content);
      this.renderCanvas();
    } catch (e) {
      console.error("Failed to load components:", e);
    }
  }
  parseComponentsFromMarkdown(content) {
    this.state.components = [];
    const regex = /```component\n([\s\S]*?)```/g;
    let match;
    while ((match = regex.exec(content)) !== null) {
      const parsed = ComponentParser.parse(match[1]);
      if (parsed) {
        const component = ComponentRegistry.get(parsed.type);
        if (component) {
          this.state.components.push({
            id: component.generateId(),
            type: parsed.type,
            ...component.getDefaultProps(),
            ...parsed.props
          });
        }
      }
    }
  }
  render() {
    this.containerEl.empty();
    const layout = document.createElement("div");
    layout.className = "component-editor-layout";
    const sidebar = document.createElement("div");
    sidebar.className = "component-editor-sidebar";
    sidebar.appendChild(this.palette.render());
    const mainArea = document.createElement("div");
    mainArea.className = "component-editor-main";
    const toolbar = this.createToolbar();
    mainArea.appendChild(toolbar);
    this.canvas = document.createElement("div");
    this.canvas.className = "component-editor-canvas";
    this.dragDropManager = new DragDropManager(this.canvas, this.handleDrop.bind(this));
    mainArea.appendChild(this.canvas);
    const rightSidebar = document.createElement("div");
    rightSidebar.className = "component-editor-properties";
    rightSidebar.appendChild(this.propertyPanel.render());
    layout.appendChild(sidebar);
    layout.appendChild(mainArea);
    layout.appendChild(rightSidebar);
    this.containerEl.appendChild(layout);
    this.renderCanvas();
  }
  createToolbar() {
    const toolbar = document.createElement("div");
    toolbar.className = "component-editor-toolbar";
    if (this.currentFile) {
      const fileInfo = document.createElement("div");
      fileInfo.className = "component-editor-file-info";
      fileInfo.textContent = this.currentFile.basename;
      toolbar.appendChild(fileInfo);
    }
    const spacer = document.createElement("div");
    spacer.className = "component-editor-toolbar-spacer";
    toolbar.appendChild(spacer);
    const zoomOut = document.createElement("button");
    zoomOut.className = "component-editor-toolbar-btn";
    zoomOut.textContent = "\u2212";
    zoomOut.title = "Zoom Out";
    zoomOut.onclick = () => this.zoom(-0.1);
    toolbar.appendChild(zoomOut);
    const zoomReset = document.createElement("button");
    zoomReset.className = "component-editor-toolbar-btn";
    zoomReset.textContent = "100%";
    zoomReset.title = "Reset Zoom";
    zoomReset.onclick = () => this.zoomReset();
    toolbar.appendChild(zoomReset);
    const zoomIn = document.createElement("button");
    zoomIn.className = "component-editor-toolbar-btn";
    zoomIn.textContent = "+";
    zoomIn.title = "Zoom In";
    zoomIn.onclick = () => this.zoom(0.1);
    toolbar.appendChild(zoomIn);
    const saveBtn = document.createElement("button");
    saveBtn.className = "component-editor-toolbar-btn component-editor-toolbar-btn--primary";
    saveBtn.textContent = "\u{1F4BE} Save";
    saveBtn.onclick = () => this.saveToFile();
    toolbar.appendChild(saveBtn);
    const previewBtn = document.createElement("button");
    previewBtn.className = "component-editor-toolbar-btn";
    previewBtn.textContent = "\u{1F441} Preview";
    previewBtn.onclick = () => this.preview();
    toolbar.appendChild(previewBtn);
    return toolbar;
  }
  renderCanvas() {
    if (!this.canvas)
      return;
    this.canvas.innerHTML = "";
    if (this.state.components.length === 0) {
      const empty = document.createElement("div");
      empty.className = "component-editor-canvas-empty";
      empty.innerHTML = `
                <div class="component-editor-canvas-empty-icon">\u{1F4E6}</div>
                <div class="component-editor-canvas-empty-text">Drag components here to build your page</div>
            `;
      this.canvas.appendChild(empty);
      return;
    }
    for (const props2 of this.state.components) {
      const componentEl = this.renderComponentPreview(props2);
      this.canvas.appendChild(componentEl);
    }
    this.dragDropManager?.enableReordering(this.canvas, this.handleReorder.bind(this));
  }
  renderComponentPreview(props2) {
    const component = ComponentRegistry.get(props2.type);
    if (!component)
      return document.createElement("div");
    const wrapper2 = document.createElement("div");
    wrapper2.className = "component-editor-preview";
    wrapper2.setAttribute("data-component-id", props2.id);
    if (props2.id === this.state.selectedId) {
      wrapper2.classList.add("selected");
    }
    const rendered = component.render(props2);
    wrapper2.appendChild(rendered);
    wrapper2.onclick = (e) => {
      e.stopPropagation();
      this.selectComponent(props2.id);
    };
    return wrapper2;
  }
  selectComponent(id) {
    this.state.selectedId = id;
    this.canvas?.querySelectorAll(".component-editor-preview").forEach((el) => {
      el.classList.toggle("selected", el.getAttribute("data-component-id") === id);
    });
    const props2 = this.state.components.find((c) => c.id === id);
    if (props2) {
      this.propertyPanel.setComponent(props2);
    }
  }
  handleDragStart(meta) {
  }
  handleDrop(type, position) {
    const component = ComponentRegistry.get(type);
    if (!component)
      return;
    const newProps = {
      id: component.generateId(),
      type,
      ...component.getDefaultProps()
    };
    this.state.components.push(newProps);
    this.renderCanvas();
    this.selectComponent(newProps.id);
  }
  handlePropertyChange(props2) {
    const index = this.state.components.findIndex((c) => c.id === props2.id);
    if (index !== -1) {
      this.state.components[index] = props2;
      this.renderCanvas();
    }
  }
  handleDeleteComponent() {
    if (!this.state.selectedId)
      return;
    this.state.components = this.state.components.filter((c) => c.id !== this.state.selectedId);
    this.state.selectedId = null;
    this.propertyPanel.clear();
    this.renderCanvas();
  }
  handleReorder(fromIndex, toIndex) {
    const items = [...this.state.components];
    const [removed] = items.splice(fromIndex, 1);
    items.splice(toIndex, 0, removed);
    this.state.components = items;
  }
  zoom(delta) {
    this.state.canvasZoom = Math.max(0.5, Math.min(2, this.state.canvasZoom + delta));
    if (this.canvas) {
      this.canvas.style.transform = `scale(${this.state.canvasZoom})`;
    }
  }
  zoomReset() {
    this.state.canvasZoom = 1;
    if (this.canvas) {
      this.canvas.style.transform = "scale(1)";
    }
  }
  async saveToFile() {
    if (!this.currentFile) {
      new import_obsidian3.Notice("No file selected");
      return;
    }
    try {
      let content = await this.app.vault.read(this.currentFile);
      content = content.replace(/```component\n[\s\S]*?```/g, "").trim();
      const componentBlocks = this.state.components.map(
        (props2) => "```component\n" + ComponentParser.serialize(props2) + "\n```"
      ).join("\n\n");
      if (componentBlocks) {
        content = content ? `${content}

${componentBlocks}` : componentBlocks;
      }
      await this.app.vault.modify(this.currentFile, content);
      new import_obsidian3.Notice("Components saved!");
    } catch (e) {
      console.error("Failed to save:", e);
      new import_obsidian3.Notice("Failed to save components");
    }
  }
  preview() {
    if (this.currentFile) {
      this.app.workspace.openLinkText(this.currentFile.path, "", true);
    }
  }
  async loadFile(file) {
    this.currentFile = file;
    await this.loadComponentsFromFile();
  }
};

// src/views/DashboardView.ts
var import_obsidian4 = require("obsidian");

// src/services/GridLayoutEngine.ts
var GridLayoutEngine = class {
  constructor(layout, containerWidth = 1200) {
    this.widgets = [];
    this.layout = layout;
    this.containerWidth = containerWidth;
  }
  // Update layout settings
  setLayout(layout) {
    this.layout = layout;
  }
  // Update container width
  setContainerWidth(width) {
    this.containerWidth = width;
  }
  // Set widgets
  setWidgets(widgets) {
    this.widgets = widgets;
  }
  // Calculate column width
  getColumnWidth() {
    const { columns, gap } = this.layout;
    const totalGap = (columns - 1) * gap;
    return (this.containerWidth - totalGap) / columns;
  }
  // Convert grid position to pixel rect
  gridToPixel(position) {
    const { gap, rowHeight } = this.layout;
    const colWidth = this.getColumnWidth();
    return {
      left: position.x * (colWidth + gap),
      top: position.y * (rowHeight + gap),
      width: position.w * colWidth + (position.w - 1) * gap,
      height: position.h * rowHeight + (position.h - 1) * gap
    };
  }
  // Convert pixel position to grid position
  pixelToGrid(left, top, width, height) {
    const { gap, rowHeight, columns } = this.layout;
    const colWidth = this.getColumnWidth();
    const x = Math.round(left / (colWidth + gap));
    const y = Math.round(top / (rowHeight + gap));
    let w = 1;
    let h = 1;
    if (width !== void 0) {
      w = Math.round((width + gap) / (colWidth + gap));
    }
    if (height !== void 0) {
      h = Math.round((height + gap) / (rowHeight + gap));
    }
    return {
      x: Math.max(0, Math.min(x, columns - 1)),
      y: Math.max(0, y),
      w: Math.max(1, Math.min(w, columns)),
      h: Math.max(1, h)
    };
  }
  // Check if position is valid (no overlap)
  isValidPosition(widgetId, position) {
    const { columns } = this.layout;
    if (position.x < 0 || position.y < 0)
      return false;
    if (position.x + position.w > columns)
      return false;
    if (position.w < 1 || position.h < 1)
      return false;
    for (const widget of this.widgets) {
      if (widget.id === widgetId)
        continue;
      if (this.overlaps(position, widget.position)) {
        return false;
      }
    }
    return true;
  }
  // Check if two positions overlap
  overlaps(a, b) {
    return !(a.x + a.w <= b.x || b.x + b.w <= a.x || a.y + a.h <= b.y || b.y + b.h <= a.y);
  }
  // Find first available position for a widget
  findAvailablePosition(width, height, excludeId) {
    const { columns, maxRows } = this.layout;
    const maxY = maxRows > 0 ? maxRows : 100;
    for (let y = 0; y < maxY; y++) {
      for (let x = 0; x <= columns - width; x++) {
        const position = { x, y, w: width, h: height };
        if (this.isValidPosition(excludeId || "", position)) {
          return position;
        }
      }
    }
    return null;
  }
  // Auto-arrange widgets to fill gaps
  autoArrange() {
    const { columns } = this.layout;
    const arranged = [];
    const grid = [];
    const sorted = [...this.widgets].sort((a, b) => {
      if (a.position.y !== b.position.y)
        return a.position.y - b.position.y;
      return a.position.x - b.position.x;
    });
    for (const widget of sorted) {
      let placed = false;
      for (let y = 0; y < 100 && !placed; y++) {
        for (let x = 0; x <= columns - widget.position.w && !placed; x++) {
          const newPos = {
            x,
            y,
            w: widget.position.w,
            h: widget.position.h
          };
          if (this.canPlaceInGrid(grid, newPos)) {
            arranged.push({
              ...widget,
              position: newPos
            });
            this.markGrid(grid, newPos);
            placed = true;
          }
        }
      }
      if (!placed) {
        arranged.push(widget);
      }
    }
    return arranged;
  }
  canPlaceInGrid(grid, pos) {
    for (let y = pos.y; y < pos.y + pos.h; y++) {
      for (let x = pos.x; x < pos.x + pos.w; x++) {
        if (grid[y]?.[x])
          return false;
      }
    }
    return true;
  }
  markGrid(grid, pos) {
    for (let y = pos.y; y < pos.y + pos.h; y++) {
      if (!grid[y])
        grid[y] = [];
      for (let x = pos.x; x < pos.x + pos.w; x++) {
        grid[y][x] = true;
      }
    }
  }
  // Move widget to new position with collision handling
  moveWidget(widgetId, newPosition) {
    const { columns } = this.layout;
    let x = Math.max(0, newPosition.x);
    let y = Math.max(0, newPosition.y);
    let w = Math.max(1, Math.min(newPosition.w, columns));
    let h = Math.max(1, newPosition.h);
    if (x + w > columns) {
      x = columns - w;
    }
    const position = { x, y, w, h };
    if (this.isValidPosition(widgetId, position)) {
      return position;
    }
    const validPos = this.findAvailablePosition(w, h, widgetId);
    return validPos || position;
  }
  // Resize widget
  resizeWidget(widgetId, newPosition) {
    return this.moveWidget(widgetId, newPosition);
  }
  // Get total height needed for all widgets
  getTotalHeight() {
    if (this.widgets.length === 0)
      return 0;
    let maxY = 0;
    let maxHeight = 0;
    for (const widget of this.widgets) {
      const bottom = widget.position.y + widget.position.h;
      if (bottom > maxY) {
        maxY = bottom;
        maxHeight = widget.position.h;
      }
    }
    const { gap, rowHeight } = this.layout;
    return maxY * (rowHeight + gap) - gap;
  }
  // Get next available Y position
  getNextY() {
    if (this.widgets.length === 0)
      return 0;
    let maxY = 0;
    for (const widget of this.widgets) {
      const bottom = widget.position.y + widget.position.h;
      if (bottom > maxY)
        maxY = bottom;
    }
    return maxY;
  }
  // Snap position to grid
  snapToGrid(left, top) {
    const { gap, rowHeight } = this.layout;
    const colWidth = this.getColumnWidth();
    return {
      x: Math.round(left / (colWidth + gap)) * (colWidth + gap),
      y: Math.round(top / (rowHeight + gap)) * (rowHeight + gap)
    };
  }
  // Compact layout (remove empty rows)
  compact() {
    return this.autoArrange();
  }
};

// src/views/DashboardView.ts
var VIEW_TYPE_DASHBOARD = "dashboard-view";
var DashboardView = class extends import_obsidian4.ItemView {
  constructor(leaf, plugin) {
    super(leaf);
    this.dragState = null;
    this.selectedWidgetId = null;
    this.isEditMode = true;
    this.resizeObserver = null;
    this.plugin = plugin;
    this.dashboardService = plugin.dashboardService;
    this.gridEngine = new GridLayoutEngine(DEFAULT_GRID_LAYOUT, 1200);
  }
  getViewType() {
    return VIEW_TYPE_DASHBOARD;
  }
  getDisplayText() {
    const dashboard = this.dashboardService.getActiveDashboard();
    return dashboard?.name || "Dashboard";
  }
  getIcon() {
    const dashboard = this.dashboardService.getActiveDashboard();
    return dashboard?.icon || "layout-dashboard";
  }
  async onOpen() {
    this.containerEl.addClass("dashboard-view-container");
    await this.render();
    this.setupResizeObserver();
  }
  async onClose() {
    this.resizeObserver?.disconnect();
  }
  async render() {
    this.containerEl.empty();
    const dashboard = this.dashboardService.getActiveDashboard();
    if (!dashboard) {
      this.renderEmpty();
      return;
    }
    this.container = this.containerEl.createDiv({ cls: "dashboard-container" });
    this.renderToolbar();
    const canvasWrapper = this.container.createDiv({ cls: "dashboard-canvas-wrapper" });
    this.gridOverlay = canvasWrapper.createDiv({ cls: "dashboard-grid-overlay" });
    this.canvas = canvasWrapper.createDiv({ cls: "dashboard-canvas" });
    this.gridEngine.setLayout(dashboard.layout);
    this.gridEngine.setWidgets(dashboard.widgets);
    this.renderGridOverlay();
    this.renderWidgets();
    this.setupDragAndDrop();
    this.applyDashboardSettings(dashboard);
  }
  renderEmpty() {
    this.containerEl.empty();
    const empty = this.containerEl.createDiv({ cls: "dashboard-empty" });
    empty.createEl("h2", { text: "No Dashboard" });
    empty.createEl("p", { text: "Create a new dashboard to get started." });
    const btn = empty.createEl("button", { text: "Create Dashboard" });
    btn.onclick = async () => {
      const dashboard = this.dashboardService.createDashboard("My Dashboard");
      await this.dashboardService.addDashboard(dashboard);
      await this.render();
    };
  }
  renderToolbar() {
    this.toolbar = this.container.createDiv({ cls: "dashboard-toolbar" });
    const left = this.toolbar.createDiv({ cls: "dashboard-toolbar-left" });
    this.renderDashboardSelector(left);
    const center = this.toolbar.createDiv({ cls: "dashboard-toolbar-center" });
    const dashboard = this.dashboardService.getActiveDashboard();
    if (dashboard) {
      const title = center.createEl("input", {
        cls: "dashboard-title-input",
        attr: { type: "text", value: dashboard.name }
      });
      title.onchange = async () => {
        await this.dashboardService.updateDashboard(dashboard.id, { name: title.value });
      };
    }
    const right = this.toolbar.createDiv({ cls: "dashboard-toolbar-right" });
    const editText = this.isEditMode ? "\u{1F512} Lock" : "\u{1F513} Edit";
    const editBtn = right.createEl("button", { cls: "dashboard-btn", text: editText });
    editBtn.onclick = () => {
      this.isEditMode = !this.isEditMode;
      editBtn.textContent = this.isEditMode ? "\u{1F512} Lock" : "\u{1F513} Edit";
      this.canvas.toggleClass("edit-mode", this.isEditMode);
      this.gridOverlay.toggleClass("visible", this.isEditMode);
    };
    const settingsBtn = right.createEl("button", { cls: "dashboard-btn", text: "\u2699\uFE0F" });
    settingsBtn.onclick = () => this.showLayoutSettings();
    const addBtn = right.createEl("button", { cls: "dashboard-btn dashboard-btn-primary", text: "+ Add" });
    addBtn.onclick = () => this.showWidgetPicker();
  }
  renderDashboardSelector(container) {
    this.dashboardSelector = container.createDiv({ cls: "dashboard-selector" });
    const dashboards = this.dashboardService.getDashboards();
    const active = this.dashboardService.getActiveDashboard();
    const btn = this.dashboardSelector.createEl("button", { cls: "dashboard-selector-btn" });
    btn.createSpan({ text: active?.icon || "\u{1F4CA}" });
    btn.createSpan({ text: active?.name || "Select Dashboard" });
    btn.createSpan({ cls: "dashboard-selector-arrow", text: "\u25BC" });
    btn.onclick = () => {
      const menu = new import_obsidian4.Menu();
      for (const dashboard of dashboards) {
        menu.addItem((item) => {
          item.setTitle(`${dashboard.icon || "\u{1F4CA}"} ${dashboard.name}`);
          item.onClick(async () => {
            await this.dashboardService.setActiveDashboard(dashboard.id);
            await this.render();
          });
        });
      }
      menu.addSeparator();
      menu.addItem((item) => {
        item.setTitle("+ New Dashboard");
        item.onClick(async () => {
          const name = await this.promptForName();
          if (name) {
            const dashboard = this.dashboardService.createDashboard(name);
            await this.dashboardService.addDashboard(dashboard);
            await this.dashboardService.setActiveDashboard(dashboard.id);
            await this.render();
          }
        });
      });
      menu.showAtMouseEvent({ clientX: btn.getBoundingClientRect().left, clientY: btn.getBoundingClientRect().bottom });
    };
  }
  async promptForName() {
    return new Promise((resolve) => {
      const modal = this.app.workspace.openPopoutLeaf();
      const name = prompt("Dashboard name:");
      resolve(name);
    });
  }
  renderGridOverlay() {
    this.gridOverlay.empty();
    const dashboard = this.dashboardService.getActiveDashboard();
    if (!dashboard)
      return;
    const { columns, gap, rowHeight } = dashboard.layout;
    const colWidth = (this.canvas.clientWidth - (columns - 1) * gap) / columns;
    for (let i = 0; i <= columns; i++) {
      const line = this.gridOverlay.createDiv({ cls: "grid-line grid-line-v" });
      line.style.left = `${i * (colWidth + gap) - gap / 2}px`;
    }
    const rows = Math.ceil(this.canvas.clientHeight / rowHeight) + 5;
    for (let i = 0; i <= rows; i++) {
      const line = this.gridOverlay.createDiv({ cls: "grid-line grid-line-h" });
      line.style.top = `${i * (rowHeight + gap) - gap / 2}px`;
    }
  }
  renderWidgets() {
    this.canvas.empty();
    const dashboard = this.dashboardService.getActiveDashboard();
    if (!dashboard)
      return;
    this.gridEngine.setWidgets(dashboard.widgets);
    for (const widget of dashboard.widgets) {
      const widgetEl = this.renderWidget(widget);
      this.canvas.appendChild(widgetEl);
    }
  }
  renderWidget(widget) {
    const dashboard = this.dashboardService.getActiveDashboard();
    if (!dashboard)
      return document.createElement("div");
    const rect = this.gridEngine.gridToPixel(widget.position);
    const wrapper2 = document.createElement("div");
    wrapper2.className = "dashboard-widget";
    wrapper2.setAttribute("data-widget-id", widget.id);
    wrapper2.style.left = `${rect.left}px`;
    wrapper2.style.top = `${rect.top}px`;
    wrapper2.style.width = `${rect.width}px`;
    wrapper2.style.height = `${rect.height}px`;
    if (widget.style) {
      if (widget.style.background)
        wrapper2.style.background = widget.style.background;
      if (widget.style.borderRadius)
        wrapper2.style.borderRadius = `${widget.style.borderRadius}px`;
      if (widget.style.border)
        wrapper2.style.border = widget.style.border;
    }
    if (this.isEditMode) {
      const header = wrapper2.createDiv({ cls: "widget-header" });
      header.createSpan({ cls: "widget-title", text: widget.title || widget.type });
      header.createSpan({ cls: "widget-drag-handle", text: "\u22EE\u22EE" });
      const handles = ["n", "s", "e", "w", "ne", "nw", "se", "sw"];
      for (const handle of handles) {
        const resizeHandle = wrapper2.createDiv({
          cls: `resize-handle resize-handle-${handle}`,
          attr: { "data-resize": handle }
        });
      }
    }
    const content = wrapper2.createDiv({ cls: "widget-content" });
    this.renderWidgetContent(content, widget);
    if (widget.id === this.selectedWidgetId) {
      wrapper2.addClass("selected");
    }
    return wrapper2;
  }
  renderWidgetContent(container, widget) {
    const component = ComponentRegistry.get(widget.type);
    if (component) {
      const props2 = {
        id: widget.id,
        type: widget.type,
        ...component.getDefaultProps(),
        ...widget.props
      };
      const rendered = component.render(props2);
      container.appendChild(rendered);
    } else {
      const placeholder = container.createDiv({ cls: "widget-placeholder" });
      placeholder.createEl("span", { cls: "widget-placeholder-icon", text: "\u{1F4E6}" });
      placeholder.createEl("span", { cls: "widget-placeholder-text", text: widget.type });
    }
  }
  setupDragAndDrop() {
    this.canvas.addEventListener("mousedown", this.handleMouseDown.bind(this));
    document.addEventListener("mousemove", this.handleMouseMove.bind(this));
    document.addEventListener("mouseup", this.handleMouseUp.bind(this));
  }
  handleMouseDown(e) {
    if (!this.isEditMode)
      return;
    const target = e.target;
    const widgetEl = target.closest(".dashboard-widget");
    if (!widgetEl)
      return;
    const widgetId = widgetEl.getAttribute("data-widget-id") || "";
    this.selectedWidgetId = widgetId;
    const resizeHandle = target.closest(".resize-handle");
    if (resizeHandle) {
      const resize = resizeHandle.getAttribute("data-resize") || "";
      this.startDrag(e, widgetId, "resize", resize);
      return;
    }
    const dragHandle = target.closest(".widget-drag-handle");
    if (dragHandle) {
      this.startDrag(e, widgetId, "move");
      return;
    }
    this.renderWidgets();
  }
  startDrag(e, widgetId, mode, resizeHandle) {
    const widget = this.dashboardService.getWidget(widgetId);
    if (!widget)
      return;
    const widgetEl = this.canvas.querySelector(`[data-widget-id="${widgetId}"]`);
    const rect = widgetEl.getBoundingClientRect();
    this.dragState = {
      isDragging: true,
      widgetId,
      startX: e.clientX,
      startY: e.clientY,
      offsetX: e.clientX - rect.left,
      offsetY: e.clientY - rect.top,
      mode,
      resizeHandle
    };
    widgetEl.addClass("dragging");
    e.preventDefault();
  }
  handleMouseMove(e) {
    if (!this.dragState || !this.dragState.isDragging)
      return;
    const widget = this.dashboardService.getWidget(this.dragState.widgetId);
    if (!widget)
      return;
    const dashboard = this.dashboardService.getActiveDashboard();
    if (!dashboard)
      return;
    const widgetEl = this.canvas.querySelector(`[data-widget-id="${this.dragState.widgetId}"]`);
    if (!widgetEl)
      return;
    const canvasRect = this.canvas.getBoundingClientRect();
    const { gap, rowHeight, columns } = dashboard.layout;
    const colWidth = (canvasRect.width - (columns - 1) * gap) / columns;
    if (this.dragState.mode === "move") {
      const newLeft = e.clientX - canvasRect.left - this.dragState.offsetX;
      const newTop = e.clientY - canvasRect.top - this.dragState.offsetY;
      const gridPos = this.gridEngine.pixelToGrid(newLeft, newTop);
      const rect = this.gridEngine.gridToPixel(gridPos);
      widgetEl.style.left = `${rect.left}px`;
      widgetEl.style.top = `${rect.top}px`;
    } else if (this.dragState.mode === "resize") {
      const deltaX = e.clientX - this.dragState.startX;
      const deltaY = e.clientY - this.dragState.startY;
      const originalRect = this.gridEngine.gridToPixel(widget.position);
      let newWidth = originalRect.width;
      let newHeight = originalRect.height;
      let newLeft = originalRect.left;
      let newTop = originalRect.top;
      const handle = this.dragState.resizeHandle;
      if (handle?.includes("e"))
        newWidth += deltaX;
      if (handle?.includes("w")) {
        newWidth -= deltaX;
        newLeft += deltaX;
      }
      if (handle?.includes("s"))
        newHeight += deltaY;
      if (handle?.includes("n")) {
        newHeight -= deltaY;
        newTop += deltaY;
      }
      newWidth = Math.max(colWidth, newWidth);
      newHeight = Math.max(rowHeight, newHeight);
      widgetEl.style.width = `${newWidth}px`;
      widgetEl.style.height = `${newHeight}px`;
      widgetEl.style.left = `${newLeft}px`;
      widgetEl.style.top = `${newTop}px`;
    }
  }
  handleMouseUp(e) {
    if (!this.dragState || !this.dragState.isDragging)
      return;
    const widget = this.dashboardService.getWidget(this.dragState.widgetId);
    if (!widget) {
      this.dragState = null;
      return;
    }
    const widgetEl = this.canvas.querySelector(`[data-widget-id="${this.dragState.widgetId}"]`);
    if (widgetEl) {
      widgetEl.removeClass("dragging");
    }
    const dashboard = this.dashboardService.getActiveDashboard();
    if (!dashboard) {
      this.dragState = null;
      return;
    }
    const left = parseFloat(widgetEl.style.left);
    const top = parseFloat(widgetEl.style.top);
    const width = parseFloat(widgetEl.style.width);
    const height = parseFloat(widgetEl.style.height);
    const newPosition = this.gridEngine.pixelToGrid(left, top, width, height);
    const validPosition = this.gridEngine.moveWidget(this.dragState.widgetId, newPosition);
    this.dashboardService.updateWidgetPosition(this.dragState.widgetId, validPosition);
    this.dragState = null;
    this.renderWidgets();
  }
  showWidgetPicker() {
    const menu = new import_obsidian4.Menu();
    const categories = [
      { name: "Basic", category: "basic" },
      { name: "Links", category: "links" },
      { name: "Info", category: "info" },
      { name: "Content", category: "content" },
      { name: "Charts", category: "charts" },
      { name: "Habits", category: "habits" },
      { name: "Gallery", category: "gallery" }
    ];
    for (const { name, category } of categories) {
      const widgets = WIDGET_DEFINITIONS.filter((w) => w.category === category);
      if (widgets.length === 0)
        continue;
      menu.addItem((item) => {
        item.setTitle(name);
        const submenu = item.setSubmenu();
        for (const widgetDef of widgets) {
          submenu.addItem((subItem) => {
            subItem.setTitle(`${widgetDef.icon} ${widgetDef.name}`);
            subItem.onClick(() => this.addWidget(widgetDef));
          });
        }
      });
    }
    menu.showAtMouseEvent({ clientX: this.toolbar.getBoundingClientRect().right - 100, clientY: this.toolbar.getBoundingClientRect().bottom });
  }
  async addWidget(widgetDef) {
    const dashboard = this.dashboardService.getActiveDashboard();
    if (!dashboard)
      return;
    const position = this.gridEngine.findAvailablePosition(
      widgetDef.defaultSize.w,
      widgetDef.defaultSize.h
    );
    if (!position) {
      new import_obsidian4.Notice("No space available for new widget");
      return;
    }
    const widget = {
      id: `widget_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      type: widgetDef.type,
      title: widgetDef.name,
      position,
      props: widgetDef.defaultProps || {}
    };
    await this.dashboardService.addWidget(widget);
    this.gridEngine.setWidgets(dashboard.widgets);
    this.renderWidgets();
    new import_obsidian4.Notice(`Added ${widgetDef.name}`);
  }
  showLayoutSettings() {
    const dashboard = this.dashboardService.getActiveDashboard();
    if (!dashboard)
      return;
    const modal = document.createElement("div");
    modal.className = "dashboard-settings-modal";
    const content = modal.createDiv({ cls: "dashboard-settings-content" });
    content.createEl("h3", { text: "Layout Settings" });
    const colField = content.createDiv({ cls: "settings-field" });
    colField.createEl("label", { text: "Columns" });
    const colInput = colField.createEl("input", {
      attr: { type: "number", min: "1", max: "12", value: String(dashboard.layout.columns) }
    });
    const rowField = content.createDiv({ cls: "settings-field" });
    rowField.createEl("label", { text: "Row Height (px)" });
    const rowInput = rowField.createEl("input", {
      attr: { type: "number", min: "40", max: "200", value: String(dashboard.layout.rowHeight) }
    });
    const gapField = content.createDiv({ cls: "settings-field" });
    gapField.createEl("label", { text: "Gap (px)" });
    const gapInput = gapField.createEl("input", {
      attr: { type: "number", min: "0", max: "40", value: String(dashboard.layout.gap) }
    });
    const buttons = content.createDiv({ cls: "settings-buttons" });
    const cancelBtn = buttons.createEl("button", { text: "Cancel" });
    cancelBtn.onclick = () => modal.remove();
    const saveBtn = buttons.createEl("button", { text: "Save", cls: "mod-cta" });
    saveBtn.onclick = async () => {
      await this.dashboardService.updateLayout({
        columns: parseInt(colInput.value),
        rowHeight: parseInt(rowInput.value),
        gap: parseInt(gapInput.value)
      });
      modal.remove();
      await this.render();
    };
    document.body.appendChild(modal);
    modal.onclick = (e) => {
      if (e.target === modal)
        modal.remove();
    };
  }
  applyDashboardSettings(dashboard) {
    if (dashboard.settings?.background) {
      this.canvas.style.background = dashboard.settings.background;
    }
  }
  setupResizeObserver() {
    this.resizeObserver = new ResizeObserver(() => {
      this.gridEngine.setContainerWidth(this.canvas.clientWidth);
      this.renderGridOverlay();
      this.renderWidgets();
    });
    this.resizeObserver.observe(this.canvas);
  }
  // Refresh view
  async refresh() {
    await this.render();
  }
  // Handle keyboard shortcuts
  onkeydown(e) {
    if (!this.isEditMode || !this.selectedWidgetId)
      return;
    if (e.key === "Delete" || e.key === "Backspace") {
      this.dashboardService.deleteWidget(this.selectedWidgetId);
      this.selectedWidgetId = null;
      this.renderWidgets();
    }
  }
};

// src/views/DashboardManager.ts
var import_obsidian5 = require("obsidian");
var DashboardManagerModal = class extends import_obsidian5.Modal {
  constructor(app, dashboardService, onSave) {
    super(app);
    this.dashboardService = dashboardService;
    this.onSave = onSave;
  }
  onOpen() {
    const { contentEl } = this;
    contentEl.addClass("dashboard-manager-modal");
    contentEl.createEl("h2", { text: "Manage Dashboards" });
    const listContainer = contentEl.createDiv({ cls: "dashboard-manager-list" });
    this.renderDashboardList(listContainer);
    const addSection = contentEl.createDiv({ cls: "dashboard-manager-add" });
    new import_obsidian5.Setting(addSection).setName("Create New Dashboard").addText(
      (text) => text.setPlaceholder("Dashboard name").setValue("")
    ).addButton((btn) => btn.setButtonText("Create").setCta().onClick(async () => {
      const input = addSection.querySelector("input");
      const name = input.value.trim();
      if (name) {
        const dashboard = this.dashboardService.createDashboard(name);
        await this.dashboardService.addDashboard(dashboard);
        new import_obsidian5.Notice(`Dashboard "${name}" created`);
        this.renderDashboardList(listContainer);
        input.value = "";
      }
    }));
    const actionsSection = contentEl.createDiv({ cls: "dashboard-manager-actions" });
    new import_obsidian5.Setting(actionsSection).setName("Import/Export").addButton((btn) => btn.setButtonText("Export All").onClick(() => this.exportAll())).addButton((btn) => btn.setButtonText("Import").onClick(() => this.importDashboard()));
    const footer = contentEl.createDiv({ cls: "dashboard-manager-footer" });
    footer.createEl("button", { text: "Close" }).addEventListener("click", () => this.close());
  }
  renderDashboardList(container) {
    container.empty();
    const dashboards = this.dashboardService.getDashboards();
    const activeId = this.dashboardService.getActiveDashboard()?.id;
    const defaultId = this.dashboardService.getDashboards().find(
      (d) => d.id === this.app.plugin?.settings?.defaultDashboardId
    )?.id;
    for (const dashboard of dashboards) {
      const item = container.createDiv({ cls: "dashboard-manager-item" });
      if (dashboard.id === activeId) {
        item.addClass("is-active");
      }
      const info = item.createDiv({ cls: "dashboard-item-info" });
      info.createEl("span", { cls: "dashboard-item-icon", text: dashboard.icon || "\u{1F4CA}" });
      info.createEl("span", { cls: "dashboard-item-name", text: dashboard.name });
      if (dashboard.id === defaultId) {
        info.createEl("span", { cls: "dashboard-item-badge", text: "Default" });
      }
      const actions = item.createDiv({ cls: "dashboard-item-actions" });
      actions.createEl("button", { cls: "clickable-icon", attr: { "aria-label": "Open" } }).innerHTML = "\u{1F4C2}";
      actions.lastChild.onclick = async () => {
        await this.dashboardService.setActiveDashboard(dashboard.id);
        this.onSave();
        this.renderDashboardList(container);
      };
      actions.createEl("button", { cls: "clickable-icon", attr: { "aria-label": "Set as default" } }).innerHTML = "\u2B50";
      actions.lastChild.onclick = () => {
        new import_obsidian5.Notice(`"${dashboard.name}" set as default`);
      };
      actions.createEl("button", { cls: "clickable-icon", attr: { "aria-label": "Duplicate" } }).innerHTML = "\u{1F4CB}";
      actions.lastChild.onclick = async () => {
        await this.dashboardService.duplicateDashboard(dashboard.id);
        new import_obsidian5.Notice(`Dashboard duplicated`);
        this.renderDashboardList(container);
      };
      if (dashboards.length > 1) {
        actions.createEl("button", { cls: "clickable-icon", attr: { "aria-label": "Delete" } }).innerHTML = "\u{1F5D1}\uFE0F";
        actions.lastChild.onclick = async () => {
          if (confirm(`Delete "${dashboard.name}"?`)) {
            await this.dashboardService.deleteDashboard(dashboard.id);
            new import_obsidian5.Notice(`Dashboard deleted`);
            this.renderDashboardList(container);
          }
        };
      }
    }
  }
  exportAll() {
    const data = {
      version: "1.0.0",
      dashboards: this.dashboardService.getDashboards(),
      exportedAt: (/* @__PURE__ */ new Date()).toISOString()
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `dashboards-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    new import_obsidian5.Notice("Dashboards exported");
  }
  importDashboard() {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = ".json";
    input.onchange = async (e) => {
      const file = e.target.files?.[0];
      if (!file)
        return;
      const reader = new FileReader();
      reader.onload = async (e2) => {
        try {
          const content = e2.target?.result;
          const data = JSON.parse(content);
          if (data.dashboards && Array.isArray(data.dashboards)) {
            for (const dash of data.dashboards) {
              await this.dashboardService.addDashboard({
                ...dash,
                id: `dash_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
                name: `${dash.name} (Imported)`
              });
            }
            new import_obsidian5.Notice(`Imported ${data.dashboards.length} dashboards`);
            this.onSave();
            const listContainer = this.contentEl.querySelector(".dashboard-manager-list");
            if (listContainer)
              this.renderDashboardList(listContainer);
          }
        } catch (err) {
          new import_obsidian5.Notice("Failed to import: Invalid file format");
        }
      };
      reader.readAsText(file);
    };
    input.click();
  }
  onClose() {
    const { contentEl } = this;
    contentEl.empty();
  }
};

// main.ts
var ObsidianComponentsPlugin = class extends import_obsidian6.Plugin {
  async onload() {
    await this.loadSettings();
    this.dashboardService = new DashboardService(this.app, this);
    await this.dashboardService.initialize();
    this.habitService = new HabitService(this.app, this);
    await this.habitService.initialize();
    this.registerComponents();
    this.registerMarkdownCodeBlockProcessor("component", this.processComponentBlock.bind(this));
    this.registerView(VIEW_TYPE_DASHBOARD, (leaf) => {
      return new DashboardView(leaf, this);
    });
    this.registerView(VIEW_TYPE_COMPONENT_EDITOR, (leaf) => {
      return new ComponentEditorView(leaf, this);
    });
    this.addRibbonIcon("layout-dashboard", "Open Dashboard", (evt) => {
      this.openDashboard();
    });
    this.addCommand({
      id: "open-dashboard",
      name: "Open Dashboard",
      callback: () => {
        this.openDashboard();
      }
    });
    this.addCommand({
      id: "open-component-editor",
      name: "Open Component Editor",
      callback: () => {
        this.openEditor();
      }
    });
    this.addCommand({
      id: "insert-component",
      name: "Insert Component",
      callback: () => {
        this.showComponentPicker();
      }
    });
    this.addCommand({
      id: "create-custom-component",
      name: "Create Custom Component",
      callback: () => {
        this.showCustomComponentCreator();
      }
    });
    this.addCommand({
      id: "manage-dashboards",
      name: "Manage Dashboards",
      callback: () => {
        this.showDashboardManager();
      }
    });
    this.addSettingTab(new ComponentsSettingTab(this.app, this));
    await this.loadCustomComponents();
  }
  onunload() {
    this.app.workspace.detachLeavesOfType(VIEW_TYPE_DASHBOARD);
    this.app.workspace.detachLeavesOfType(VIEW_TYPE_COMPONENT_EDITOR);
  }
  async loadSettings() {
    this.settings = Object.assign({}, DEFAULT_SETTINGS, await this.loadData());
  }
  async saveSettings() {
    await this.saveData(this.settings);
  }
  registerComponents() {
    ComponentRegistry.register(new ButtonComponent());
    ComponentRegistry.register(new CardComponent());
    ComponentRegistry.register(new ModalComponent());
    ComponentRegistry.register(new CalendarComponent());
    ComponentRegistry.register(new TimelineComponent());
    ComponentRegistry.register(new TaskListComponent());
    ComponentRegistry.register(new ChartComponent());
    ComponentRegistry.register(new TableComponent());
    ComponentRegistry.register(new StatsComponent());
    ComponentRegistry.register(new ClockComponent());
    ComponentRegistry.register(new QuickLinksComponent());
    ComponentRegistry.register(new RecentFilesComponent());
    ComponentRegistry.register(new HabitTrackerComponent());
    ComponentRegistry.register(new SearchComponent());
    ComponentRegistry.register(new NotesComponent());
    ComponentRegistry.register(new GalleryComponent());
    ComponentRegistry.register(new WeatherComponent());
    ComponentRegistry.register(new QuoteComponent());
    ComponentRegistry.register(new ProgressComponent());
    ComponentRegistry.register(new StreakCalendarComponent());
    ComponentRegistry.register(new WeeklyStatsComponent());
  }
  processComponentBlock(source, el, ctx) {
    const parsed = ComponentParser.parse(source);
    if (!parsed) {
      el.createEl("div", { cls: "component-error", text: "Invalid component definition" });
      return;
    }
    const rendered = ComponentParser.render(parsed);
    if (rendered) {
      el.appendChild(rendered);
    } else {
      el.createEl("div", { cls: "component-error", text: `Unknown component: ${parsed.type}` });
    }
  }
  // Open Dashboard
  async openDashboard() {
    const leaf = this.app.workspace.getLeaf("tab");
    await leaf.setViewState({ type: VIEW_TYPE_DASHBOARD, active: true });
  }
  // Show Dashboard Manager
  showDashboardManager() {
    const modal = new DashboardManagerModal(
      this.app,
      this.dashboardService,
      () => {
        const leaves = this.app.workspace.getLeavesOfType(VIEW_TYPE_DASHBOARD);
        for (const leaf of leaves) {
          const view = leaf.view;
          view.refresh();
        }
      }
    );
    modal.open();
  }
  async openEditor() {
    const leaf = this.app.workspace.getLeaf("tab");
    await leaf.setViewState({ type: VIEW_TYPE_COMPONENT_EDITOR, active: true });
    const activeFile = this.app.workspace.getActiveFile();
    if (activeFile && activeFile.extension === "md") {
      const view = leaf.view;
      view.setFile(activeFile);
    }
  }
  showComponentPicker() {
    const components = ComponentRegistry.getAllMeta();
    const modal = new ComponentPickerModal(this.app, components, (type) => {
      const component = ComponentRegistry.get(type);
      if (component) {
        const props2 = {
          id: component.generateId(),
          type,
          ...component.getDefaultProps()
        };
        const serialized = ComponentParser.serialize(props2);
        const block = `\`\`\`component
${serialized}
\`\`\``;
        const activeView = this.app.workspace.getActiveViewOfType(import_obsidian6.MarkdownView);
        if (activeView) {
          const editor = activeView.editor;
          const cursor = editor.getCursor();
          editor.replaceRange(block, cursor);
        } else {
          navigator.clipboard.writeText(block);
          new import_obsidian6.Notice("Component copied to clipboard");
        }
      }
    });
    modal.open();
  }
  showCustomComponentCreator() {
    const modal = new CustomComponentCreatorModal(this.app, async (yaml) => {
      const component = CustomComponent.fromYaml(yaml);
      if (component) {
        ComponentRegistry.register(component);
        new import_obsidian6.Notice(`Custom component "${component.name}" created!`);
        await this.saveCustomComponent(yaml, component.name);
      } else {
        new import_obsidian6.Notice("Invalid component definition");
      }
    });
    modal.open();
  }
  async loadCustomComponents() {
    const folder = this.settings.customComponentsPath;
    const adapter = this.app.vault.adapter;
    try {
      const exists = await adapter.exists(folder);
      if (!exists) {
        await adapter.mkdir(folder);
        return;
      }
      const files = await adapter.list(folder);
      for (const file of files.files) {
        if (file.endsWith(".yaml") || file.endsWith(".yml")) {
          const content = await adapter.read(file);
          const component = CustomComponent.fromYaml(content);
          if (component) {
            ComponentRegistry.register(component);
          }
        }
      }
    } catch (e) {
      console.warn("Failed to load custom components:", e);
    }
  }
  async saveCustomComponent(yaml, name) {
    const folder = this.settings.customComponentsPath;
    const filename = `${folder}/${name.toLowerCase().replace(/\s+/g, "-")}.yaml`;
    try {
      await this.app.vault.adapter.write(filename, yaml);
    } catch (e) {
      console.error("Failed to save custom component:", e);
    }
  }
};
var ComponentPickerModal = class extends import_obsidian6.Modal {
  constructor(app, components, onSelect) {
    super(app);
    this.components = components;
    this.onSelect = onSelect;
  }
  onOpen() {
    const { contentEl } = this;
    contentEl.addClass("component-picker-modal");
    contentEl.createEl("h2", { text: "Insert Component" });
    const search = contentEl.createEl("input", {
      type: "text",
      placeholder: "Search components..."
    });
    search.addClass("component-picker-search");
    const list = contentEl.createDiv({ cls: "component-picker-list" });
    const renderList = (filter) => {
      list.empty();
      const filtered = this.components.filter(
        (c) => c.name.toLowerCase().includes(filter.toLowerCase()) || c.description.toLowerCase().includes(filter.toLowerCase())
      );
      for (const comp of filtered) {
        const item = list.createDiv({ cls: "component-picker-item" });
        item.createEl("span", { cls: "component-picker-item-name", text: comp.name });
        item.createEl("span", { cls: "component-picker-item-desc", text: comp.description });
        item.onclick = () => {
          this.onSelect(comp.type);
          this.close();
        };
      }
    };
    search.oninput = () => renderList(search.value);
    renderList("");
  }
  onClose() {
    const { contentEl } = this;
    contentEl.empty();
  }
};
var CustomComponentCreatorModal = class extends import_obsidian6.Modal {
  constructor(app, onSave) {
    super(app);
    this.onSave = onSave;
  }
  onOpen() {
    const { contentEl } = this;
    contentEl.addClass("custom-component-modal");
    contentEl.createEl("h2", { text: "Create Custom Component" });
    const form = contentEl.createDiv({ cls: "custom-component-form" });
    const nameField = form.createDiv({ cls: "custom-component-field" });
    nameField.createEl("label", { text: "Component Name" });
    const nameInput = nameField.createEl("input", { type: "text", placeholder: "MyButton" });
    const templateField = form.createDiv({ cls: "custom-component-field" });
    templateField.createEl("label", { text: "Template (HTML with {{prop}} placeholders)" });
    const templateInput = templateField.createEl("textarea", {
      placeholder: '<button class="my-btn">{{text}}</button>',
      attr: { rows: "5" }
    });
    const propsField = form.createDiv({ cls: "custom-component-field" });
    propsField.createEl("label", { text: "Properties (YAML list)" });
    const propsInput = propsField.createEl("textarea", {
      placeholder: '- name: text\n  type: string\n  default: "Button"',
      attr: { rows: "4" }
    });
    const stylesField = form.createDiv({ cls: "custom-component-field" });
    stylesField.createEl("label", { text: "CSS Styles (optional)" });
    const stylesInput = stylesField.createEl("textarea", {
      placeholder: ".my-btn { background: blue; color: white; }",
      attr: { rows: "3" }
    });
    const buttons = form.createDiv({ cls: "custom-component-buttons" });
    const cancelBtn = buttons.createEl("button", { text: "Cancel" });
    cancelBtn.onclick = () => this.close();
    const createBtn = buttons.createEl("button", { text: "Create", cls: "mod-cta" });
    createBtn.onclick = () => {
      const yaml = this.buildYaml(
        nameInput.value,
        templateInput.value,
        propsInput.value,
        stylesInput.value
      );
      this.onSave(yaml);
      this.close();
    };
  }
  buildYaml(name, template, props2, styles) {
    let yaml = `name: ${name}
`;
    yaml += `template: |
  ${template.replace(/\n/g, "\n  ")}
`;
    yaml += `props:
${props2}`;
    if (styles.trim()) {
      yaml += `
styles: |
  ${styles.replace(/\n/g, "\n  ")}`;
    }
    return yaml;
  }
  onClose() {
    const { contentEl } = this;
    contentEl.empty();
  }
};
var ComponentsSettingTab = class extends import_obsidian6.PluginSettingTab {
  constructor(app, plugin) {
    super(app, plugin);
    this.plugin = plugin;
  }
  display() {
    const { containerEl } = this;
    containerEl.empty();
    containerEl.createEl("h2", { text: "Dashboard & Components Settings" });
    containerEl.createEl("h3", { text: "Dashboard" });
    new import_obsidian6.Setting(containerEl).setName("Show Dashboard on Startup").setDesc("Automatically open the dashboard when Obsidian starts").addToggle((toggle) => toggle.setValue(this.plugin.settings.showOnStartup || false).onChange(async (value) => {
      this.plugin.settings.showOnStartup = value;
      await this.plugin.saveSettings();
    }));
    new import_obsidian6.Setting(containerEl).setName("Dashboard Columns").setDesc("Number of columns in the dashboard grid (1-12)").addSlider((slider) => slider.setLimits(1, 12, 1).setValue(this.plugin.settings.dashboardColumns || 4).setDynamicTooltip().onChange(async (value) => {
      this.plugin.settings.dashboardColumns = value;
      await this.plugin.saveSettings();
    }));
    containerEl.createEl("h3", { text: "Components" });
    new import_obsidian6.Setting(containerEl).setName("Enable Visual Editor").setDesc("Enable the visual component editor").addToggle((toggle) => toggle.setValue(this.plugin.settings.enableVisualEditor).onChange(async (value) => {
      this.plugin.settings.enableVisualEditor = value;
      await this.plugin.saveSettings();
    }));
    new import_obsidian6.Setting(containerEl).setName("Default Component Style").setDesc("Default style theme for components").addDropdown((dropdown) => dropdown.addOption("auto", "Auto (follow theme)").addOption("light", "Light").addOption("dark", "Dark").setValue(this.plugin.settings.defaultComponentStyle).onChange(async (value) => {
      this.plugin.settings.defaultComponentStyle = value;
      await this.plugin.saveSettings();
    }));
    new import_obsidian6.Setting(containerEl).setName("Custom Components Path").setDesc("Folder path for custom component definitions").addText((text) => text.setPlaceholder("components").setValue(this.plugin.settings.customComponentsPath).onChange(async (value) => {
      this.plugin.settings.customComponentsPath = value;
      await this.plugin.saveSettings();
    }));
  }
};
