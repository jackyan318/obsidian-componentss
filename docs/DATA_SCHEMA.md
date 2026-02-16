# Data Models & JSON Schema

## 核心数据文件

```
.obsidian/
└── plugins/
    └── obsidian-components/
        └── data/
            ├── dashboards.json      # 仪表盘配置
            ├── habits.json          # 习惯定义
            ├── habit-records.json   # 习惯记录
            ├── gallery-cache.json   # 图片缓存索引
            └── settings.json        # 插件设置
```

---

## 1. Dashboard Schema

```json
{
  "$schema": "http://json-schema.org/draft-07/schema#",
  "$id": "dashboard",
  "title": "Dashboard Configuration",
  "type": "object",
  "properties": {
    "version": {
      "type": "string",
      "description": "Schema version",
      "default": "1.0.0"
    },
    "dashboards": {
      "type": "array",
      "items": {
        "$ref": "#/definitions/Dashboard"
      }
    },
    "activeDashboard": {
      "type": "string",
      "description": "Currently active dashboard ID"
    },
    "defaultDashboard": {
      "type": "string",
      "description": "Default dashboard to show on startup"
    }
  },
  "definitions": {
    "Dashboard": {
      "type": "object",
      "required": ["id", "name", "widgets"],
      "properties": {
        "id": {
          "type": "string",
          "pattern": "^dash_[a-z0-9_]+$"
        },
        "name": {
          "type": "string",
          "minLength": 1,
          "maxLength": 50
        },
        "icon": {
          "type": "string",
          "description": "Lucide icon name"
        },
        "layout": {
          "type": "object",
          "properties": {
            "columns": { "type": "integer", "minimum": 1, "maximum": 12, "default": 3 },
            "rowHeight": { "type": "integer", "default": 100 },
            "gap": { "type": "integer", "default": 16 }
          }
        },
        "widgets": {
          "type": "array",
          "items": {
            "$ref": "#/definitions/Widget"
          }
        },
        "settings": {
          "type": "object",
          "properties": {
            "showTitle": { "type": "boolean", "default": true },
            "background": { "type": "string" },
            "autoRefresh": { "type": "integer", "description": "Refresh interval in seconds" }
          }
        },
        "createdAt": { "type": "string", "format": "date-time" },
        "updatedAt": { "type": "string", "format": "date-time" }
      }
    },
    "Widget": {
      "type": "object",
      "required": ["id", "type"],
      "properties": {
        "id": {
          "type": "string",
          "pattern": "^widget_[a-z0-9_]+$"
        },
        "type": {
          "type": "string",
          "enum": [
            "clock", "weather", "quote", "calendar", "tasks",
            "habits", "stats", "chart", "links", "notes",
            "gallery", "timeline", "progress", "markdown", "iframe"
          ]
        },
        "title": { "type": "string" },
        "position": {
          "type": "object",
          "properties": {
            "x": { "type": "integer", "minimum": 0 },
            "y": { "type": "integer", "minimum": 0 },
            "w": { "type": "integer", "minimum": 1, "maximum": 12 },
            "h": { "type": "integer", "minimum": 1 }
          },
          "required": ["x", "y", "w", "h"]
        },
        "props": {
          "type": "object",
          "description": "Widget-specific properties"
        },
        "style": {
          "type": "object",
          "properties": {
            "background": { "type": "string" },
            "borderRadius": { "type": "integer" },
            "shadow": { "type": "string" }
          }
        }
      }
    }
  }
}
```

### Example Dashboard Data

```json
{
  "version": "1.0.0",
  "dashboards": [
    {
      "id": "dash_home",
      "name": "首页",
      "icon": "home",
      "layout": {
        "columns": 4,
        "rowHeight": 80,
        "gap": 12
      },
      "widgets": [
        {
          "id": "widget_clock_1",
          "type": "clock",
          "title": "",
          "position": { "x": 0, "y": 0, "w": 2, "h": 2 },
          "props": {
            "format": "HH:mm",
            "showDate": true,
            "timezone": "local"
          }
        },
        {
          "id": "widget_habits_1",
          "type": "habits",
          "title": "今日习惯",
          "position": { "x": 2, "y": 0, "w": 2, "h": 3 },
          "props": {
            "showStreak": true,
            "compact": false
          }
        },
        {
          "id": "widget_links_1",
          "type": "links",
          "title": "快捷入口",
          "position": { "x": 0, "y": 2, "w": 2, "h": 2 },
          "props": {
            "links": [
              { "name": "每日笔记", "path": "日记/{{date}}.md", "icon": "calendar" },
              { "name": "项目", "path": "Projects/", "icon": "folder" },
              { "name": "待办", "path": "TODO.md", "icon": "check-square" }
            ]
          }
        },
        {
          "id": "widget_gallery_1",
          "type": "gallery",
          "title": "最近图片",
          "position": { "x": 0, "y": 4, "w": 4, "h": 4 },
          "props": {
            "source": "recent",
            "limit": 12,
            "columns": 4,
            "showDate": true
          }
        }
      ],
      "settings": {
        "showTitle": true,
        "background": "var(--background-primary)"
      },
      "createdAt": "2024-01-01T00:00:00Z",
      "updatedAt": "2024-01-15T12:00:00Z"
    }
  ],
  "activeDashboard": "dash_home",
  "defaultDashboard": "dash_home"
}
```

---

## 2. Habits Schema

```json
{
  "$schema": "http://json-schema.org/draft-07/schema#",
  "$id": "habits",
  "title": "Habits Configuration",
  "type": "object",
  "properties": {
    "version": { "type": "string" },
    "habits": {
      "type": "array",
      "items": {
        "$ref": "#/definitions/Habit"
      }
    }
  },
  "definitions": {
    "Habit": {
      "type": "object",
      "required": ["id", "name"],
      "properties": {
        "id": {
          "type": "string",
          "pattern": "^habit_[a-z0-9_]+$"
        },
        "name": {
          "type": "string",
          "minLength": 1,
          "maxLength": 50
        },
        "description": { "type": "string" },
        "icon": { "type": "string" },
        "color": {
          "type": "string",
          "pattern": "^#[0-9A-Fa-f]{6}$"
        },
        "frequency": {
          "type": "string",
          "enum": ["daily", "weekly", "custom"],
          "default": "daily"
        },
        "customDays": {
          "type": "array",
          "items": { "type": "integer", "minimum": 0, "maximum": 6 },
          "description": "0=Sunday, 6=Saturday"
        },
        "target": {
          "type": "integer",
          "minimum": 1,
          "default": 1,
          "description": "Target count per period"
        },
        "unit": { "type": "string" },
        "reminder": {
          "type": "object",
          "properties": {
            "enabled": { "type": "boolean" },
            "time": { "type": "string", "pattern": "^([01]?[0-9]|2[0-3]):[0-5][0-9]$" }
          }
        },
        "startDate": { "type": "string", "format": "date" },
        "archived": { "type": "boolean", "default": false },
        "order": { "type": "integer" },
        "createdAt": { "type": "string", "format": "date-time" }
      }
    }
  }
}
```

### Example Habits Data

```json
{
  "version": "1.0.0",
  "habits": [
    {
      "id": "habit_exercise",
      "name": "运动",
      "description": "每天运动30分钟",
      "icon": "activity",
      "color": "#10B981",
      "frequency": "daily",
      "target": 1,
      "unit": "次",
      "reminder": {
        "enabled": true,
        "time": "07:00"
      },
      "startDate": "2024-01-01",
      "archived": false,
      "order": 0,
      "createdAt": "2024-01-01T00:00:00Z"
    },
    {
      "id": "habit_reading",
      "name": "阅读",
      "description": "每天阅读20页",
      "icon": "book-open",
      "color": "#3B82F6",
      "frequency": "daily",
      "target": 20,
      "unit": "页",
      "reminder": {
        "enabled": true,
        "time": "21:00"
      },
      "startDate": "2024-01-01",
      "archived": false,
      "order": 1,
      "createdAt": "2024-01-01T00:00:00Z"
    },
    {
      "id": "habit_meditation",
      "name": "冥想",
      "description": "每天冥想10分钟",
      "icon": "brain",
      "color": "#8B5CF6",
      "frequency": "daily",
      "target": 10,
      "unit": "分钟",
      "reminder": {
        "enabled": false,
        "time": "06:00"
      },
      "startDate": "2024-01-01",
      "archived": false,
      "order": 2,
      "createdAt": "2024-01-01T00:00:00Z"
    }
  ]
}
```

---

## 3. Habit Records Schema

```json
{
  "$schema": "http://json-schema.org/draft-07/schema#",
  "$id": "habitRecords",
  "title": "Habit Records",
  "type": "object",
  "properties": {
    "version": { "type": "string" },
    "records": {
      "type": "array",
      "items": {
        "$ref": "#/definitions/Record"
      }
    }
  },
  "definitions": {
    "Record": {
      "type": "object",
      "required": ["habitId", "date", "value"],
      "properties": {
        "habitId": { "type": "string" },
        "date": { "type": "string", "format": "date" },
        "value": { "type": "integer", "minimum": 0 },
        "completed": { "type": "boolean" },
        "note": { "type": "string" },
        "timestamp": { "type": "string", "format": "date-time" }
      }
    }
  }
}
```

### Example Records Data

```json
{
  "version": "1.0.0",
  "records": [
    { "habitId": "habit_exercise", "date": "2024-01-15", "value": 1, "completed": true, "timestamp": "2024-01-15T07:30:00Z" },
    { "habitId": "habit_reading", "date": "2024-01-15", "value": 25, "completed": true, "note": "读完了第三章", "timestamp": "2024-01-15T22:00:00Z" },
    { "habitId": "habit_meditation", "date": "2024-01-15", "value": 10, "completed": true, "timestamp": "2024-01-15T06:15:00Z" },
    { "habitId": "habit_exercise", "date": "2024-01-16", "value": 1, "completed": true, "timestamp": "2024-01-16T07:00:00Z" }
  ]
}
```

---

## 4. Gallery Cache Schema

```json
{
  "$schema": "http://json-schema.org/draft-07/schema#",
  "$id": "galleryCache",
  "title": "Gallery Cache Index",
  "type": "object",
  "properties": {
    "version": { "type": "string" },
    "lastIndexed": { "type": "string", "format": "date-time" },
    "images": {
      "type": "array",
      "items": {
        "$ref": "#/definitions/Image"
      }
    },
    "folders": {
      "type": "object",
      "additionalProperties": {
        "type": "array",
        "items": { "type": "string" }
      }
    },
    "tags": {
      "type": "object",
      "additionalProperties": {
        "type": "array",
        "items": { "type": "string" }
      }
    }
  },
  "definitions": {
    "Image": {
      "type": "object",
      "required": ["id", "path"],
      "properties": {
        "id": { "type": "string" },
        "path": { "type": "string" },
        "filename": { "type": "string" },
        "extension": { "type": "string" },
        "size": { "type": "integer" },
        "width": { "type": "integer" },
        "height": { "type": "integer" },
        "createdAt": { "type": "string", "format": "date-time" },
        "modifiedAt": { "type": "string", "format": "date-time" },
        "thumbnail": { "type": "string", "description": "Base64 or cache path" },
        "metadata": {
          "type": "object",
          "properties": {
            "camera": { "type": "string" },
            "takenAt": { "type": "string", "format": "date-time" },
            "location": {
              "type": "object",
              "properties": {
                "lat": { "type": "number" },
                "lng": { "type": "number" }
              }
            }
          }
        },
        "tags": {
          "type": "array",
          "items": { "type": "string" }
        },
        "notePath": {
          "type": "string",
          "description": "Linked note path if embedded"
        }
      }
    }
  }
}
```

### Example Gallery Cache

```json
{
  "version": "1.0.0",
  "lastIndexed": "2024-01-15T12:00:00Z",
  "images": [
    {
      "id": "img_001",
      "path": "attachments/photos/2024-01-15.jpg",
      "filename": "2024-01-15.jpg",
      "extension": "jpg",
      "size": 2456789,
      "width": 4000,
      "height": 3000,
      "createdAt": "2024-01-15T10:30:00Z",
      "modifiedAt": "2024-01-15T10:30:00Z",
      "thumbnail": "cache/img_001_thumb.jpg",
      "metadata": {
        "camera": "iPhone 15 Pro",
        "takenAt": "2024-01-15T10:25:00Z"
      },
      "tags": ["旅行", "风景"],
      "notePath": "日记/2024-01-15.md"
    }
  ],
  "folders": {
    "attachments/photos": ["img_001"],
    "attachments/screenshots": []
  },
  "tags": {
    "旅行": ["img_001"],
    "风景": ["img_001"]
  }
}
```

---

## 5. Settings Schema

```json
{
  "$schema": "http://json-schema.org/draft-07/schema#",
  "$id": "settings",
  "title": "Plugin Settings",
  "type": "object",
  "properties": {
    "version": { "type": "string" },
    "general": {
      "type": "object",
      "properties": {
        "showOnStartup": { "type": "boolean", "default": true },
        "defaultDashboard": { "type": "string" },
        "sidebarPosition": { "type": "string", "enum": ["left", "right"], "default": "left" },
        "compactMode": { "type": "boolean", "default": false }
      }
    },
    "editor": {
      "type": "object",
      "properties": {
        "snapToGrid": { "type": "boolean", "default": true },
        "gridSize": { "type": "integer", "default": 8 },
        "showGridLines": { "type": "boolean", "default": false },
        "undoLimit": { "type": "integer", "default": 50 }
      }
    },
    "habits": {
      "type": "object",
      "properties": {
        "weekStartsOn": { "type": "integer", "minimum": 0, "maximum": 6, "default": 1 },
        "showArchived": { "type": "boolean", "default": false },
        "defaultView": { "type": "string", "enum": ["daily", "weekly", "monthly"], "default": "daily" },
        "enableNotifications": { "type": "boolean", "default": true }
      }
    },
    "gallery": {
      "type": "object",
      "properties": {
        "folders": {
          "type": "array",
          "items": { "type": "string" },
          "description": "Folders to include in gallery"
        },
        "excludeFolders": { "type": "array", "items": { "type": "string" } },
        "thumbnailSize": { "type": "integer", "default": 200 },
        "autoIndex": { "type": "boolean", "default": true },
        "indexInterval": { "type": "integer", "default": 300, "description": "Seconds" }
      }
    },
    "components": {
      "type": "object",
      "properties": {
        "customPath": { "type": "string", "default": "components" },
        "defaultStyle": { "type": "string", "enum": ["auto", "light", "dark"], "default": "auto" }
      }
    }
  }
}
```

---

## 数据迁移策略

### 版本升级
```typescript
interface Migration {
  version: string;
  migrate: (data: any) => any;
}

const migrations: Migration[] = [
  {
    version: "0.9.0",
    migrate: (data) => {
      // Convert old widget format to new format
      return data;
    }
  },
  {
    version: "1.0.0",
    migrate: (data) => {
      // Add missing fields with defaults
      return data;
    }
  }
];
```

### 备份策略
- 每次保存前自动备份到 `.obsidian/plugins/obsidian-components/backups/`
- 保留最近 10 个备份
- 用户可手动导出配置
