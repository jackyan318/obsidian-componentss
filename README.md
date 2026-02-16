# Obsidian Components Plugin

A comprehensive component plugin for Obsidian with a visual editor, built-in UI components, content blocks, and data visualization.

## Features

### Built-in Components

#### UI Components
- **Button** - Interactive buttons with variants (primary, success, warning, danger) and sizes
- **Card** - Card containers with header, image, content, and footer sections
- **Modal** - Modal dialogs with customizable triggers and content

#### Content Components
- **Calendar** - Interactive calendar with event support
- **Timeline** - Vertical/horizontal timeline for displaying events
- **Task List** - Interactive task list with progress tracking and priorities

#### Visualization Components
- **Chart** - Bar, line, and pie charts for data visualization
- **Table** - Data tables with badges and styled cells
- **Stats** - Statistics cards with change indicators

### Visual Editor
- Drag-and-drop component placement
- Real-time preview
- Property editing panel
- Save to markdown with code blocks

### Custom Components
- Define your own components using YAML
- Template syntax with `{{property}}` placeholders
- Automatic registration and persistence

## Installation

1. Copy the plugin folder to your Obsidian vault's `.obsidian/plugins/` directory
2. Enable the plugin in Obsidian's Community Plugins settings
3. The component editor can be accessed via the ribbon icon or command palette

## Usage

### Using Components in Markdown

Components are defined using code blocks:

```markdown
```component
type: button
props:
  text: "Click Me"
  variant: "primary"
  onClick: "alert('Hello!')"
```
```

### Visual Editor

1. Open the Component Editor from the ribbon or command palette (`Ctrl/Cmd + P` → "Open Component Editor")
2. Drag components from the left panel to the canvas
3. Select components to edit their properties in the right panel
4. Click "Save" to write components to the current file

### Creating Custom Components

1. Run the "Create Custom Component" command
2. Enter a name, template, and properties
3. The component will be saved and available in the palette

Example custom component:

```yaml
name: MyButton
template: |
  <button class="my-btn" style="background: {{color}}">{{text}}</button>
props:
  - name: text
    type: string
    default: "Button"
  - name: color
    type: color
    default: "#7C3AED"
styles: |
  .my-btn {
    padding: 8px 16px;
    border: none;
    border-radius: 4px;
    color: white;
    cursor: pointer;
  }
```

## Component Examples

### Button

```component
type: button
props:
  text: "Save Changes"
  variant: "primary"
  size: "large"
```

### Calendar with Events

```component
type: calendar
props:
  events: '[{"date": "2024-01-15", "title": "Meeting", "color": "#7C3AED"}]'
```

### Task List

```component
type: tasklist
props:
  title: "Project Tasks"
  tasks: '[{"id": "1", "text": "Design mockups", "completed": false, "priority": "high"}]'
```

### Chart

```component
type: chart
props:
  chartType: "bar"
  title: "Monthly Sales"
  data: '{"labels": ["Jan", "Feb", "Mar"], "values": [100, 150, 200]}'
```

## Settings

- **Enable Visual Editor** - Toggle the visual editor functionality
- **Default Component Style** - Set default theme (auto, light, dark)
- **Custom Components Path** - Folder for custom component definitions

## Development

### Building

```bash
npm install
npm run build
```

### Development Mode

```bash
npm run dev
```

## License

MIT
