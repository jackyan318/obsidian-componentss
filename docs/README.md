# Obsidian Dashboard Components - 产品文档

> 把 Obsidian 变成"个人仪表盘"—— 一个可拖拽、可定制的首页，集成习惯追踪、数据统计、附件瀑布流、快捷入口。

---

## 文档目录

### 1. [产品定义](./PRODUCT_DEFINITION.md)
- 产品名称与定位
- 核心功能模块
- 目标用户分析
- 竞品对比
- 成功指标

### 2. [数据模型与存储规范](./DATA_SCHEMA.md)
- JSON Schema 定义
- Dashboard 配置结构
- 习惯追踪数据模型
- 图片缓存索引
- 设置与迁移策略

### 3. [UI 线框图](./UI_WIREFRAMES.md)
- Dashboard 编辑器主界面
- 属性面板设计
- 习惯追踪页面
- 图片瀑布流布局
- 移动端适配方案

### 4. [开发计划](./DEVELOPMENT_PLAN.md)
- 8 周 Sprint 规划
- 每周任务清单
- QA 验收用例
- 风险评估
- 里程碑节点

---

## 快速概览

### 核心功能

| 模块 | 功能 | 状态 |
|------|------|------|
| Dashboard | 多仪表盘、网格布局、拖拽编辑 | 规划中 |
| 组件库 | 15+ 内置组件、自定义组件 | 部分完成 |
| 习惯追踪 | 打卡、Streak、统计图表 | 规划中 |
| 图片瀑布流 | 瀑布布局、筛选、预览 | 规划中 |

### 组件清单

```
基础 UI
├── Button      按钮
├── Card        卡片
├── Modal       弹窗
└── Divider     分隔线

快捷入口
├── QuickLinks  快捷链接
├── RecentFiles 最近文件
├── Favorites   收藏夹
└── Search      搜索框

信息展示
├── Clock       时钟
├── Weather     天气
├── Quote       每日名言
└── Notes       笔记预览

内容块
├── Calendar    日历
├── Timeline    时间轴
├── TaskList    任务列表
└── Markdown    Markdown 渲染

数据可视化
├── Chart       图表 (Bar/Line/Pie)
├── Table       表格
├── Stats       统计卡片
└── Progress    进度条

习惯追踪
├── HabitTracker  习惯打卡
├── StreakCalendar 热力图
├── WeeklyStats    周统计
└── MonthlyStats   月统计

附件管理
├── Gallery     图片瀑布流
├── Attachments 附件列表
└── RecentImages 最近图片
```

### 技术栈

- **语言**: TypeScript 5.0+
- **运行时**: Obsidian API
- **UI**: 原生 DOM + CSS
- **数据**: JSON 文件存储
- **构建**: esbuild

---

## 项目结构

```
obsidian-components/
├── main.ts                    # 插件入口
├── styles.css                 # 全局样式
├── manifest.json              # 插件清单
├── package.json               # 依赖配置
├── src/
│   ├── types/                 # TypeScript 类型定义
│   ├── components/            # 组件实现
│   │   ├── ui/               # UI 组件
│   │   ├── content/          # 内容组件
│   │   ├── visualization/    # 可视化组件
│   │   ├── dashboard/        # Dashboard 组件 (新增)
│   │   ├── habits/           # 习惯追踪组件 (新增)
│   │   └── gallery/          # 图片组件 (新增)
│   ├── editor/               # 可视化编辑器
│   ├── framework/            # 核心框架
│   ├── services/             # 服务层 (新增)
│   │   ├── DashboardService.ts
│   │   ├── HabitService.ts
│   │   └── GalleryService.ts
│   └── utils/                # 工具函数
├── docs/                      # 文档
└── data/                      # 数据文件 (运行时)
    ├── dashboards.json
    ├── habits.json
    ├── habit-records.json
    └── gallery-cache.json
```

---

## 开发进度

```
████████░░░░░░░░░░░░░░░░░░░░░░░░░░  25% Sprint 1 完成

当前: Sprint 1 - 基础架构
下一步: Dashboard 网格布局系统
```

---

## 开始开发

```bash
# 安装依赖
npm install

# 开发模式
npm run dev

# 构建
npm run build

# 在 Obsidian 中测试
# 将项目复制到 .obsidian/plugins/obsidian-components/
```

---

## 贡献指南

1. Fork 项目
2. 创建功能分支 (`git checkout -b feature/amazing-feature`)
3. 提交更改 (`git commit -m 'Add amazing feature'`)
4. 推送分支 (`git push origin feature/amazing-feature`)
5. 创建 Pull Request

---

## 许可证

MIT License
