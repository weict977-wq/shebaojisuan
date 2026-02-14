# 五险一金计算器 - 项目上下文管理中枢

> 本文件作为项目的"单一真相来源"，记录所有关键决策、数据结构和开发任务。后续开发过程中将始终参考此文件。

---

## 1. 项目概述

### 1.1 项目目标
构建一个迷你"五险一金"计算器 Web 应用，根据员工工资数据和城市社保标准，计算公司为每位员工应缴纳的社保公积金费用。

### 1.2 核心流程
```
用户上传Excel → 数据存入Supabase → 选择城市/年份 → 执行计算 → 查看结果
```

---

## 2. 技术栈

| 层级 | 技术 | 版本/说明 |
|------|------|----------|
| 前端框架 | Next.js | 14.x + App Router |
| UI/样式 | Tailwind CSS | 3.x |
| 数据库/后端 | Supabase | PostgreSQL + REST API |
| Excel解析 | xlsx / SheetJS | 前端解析Excel文件 |

---

## 3. 数据库设计 (Supabase)

### 3.1 cities 表 - 城市社保标准
| 字段名 | 类型 | 说明 |
|--------|------|------|
| id | int | 主键，自增 |
| city_name | text | 城市名（如：佛山、广州） |
| year | text | 年份（如：2024） |
| base_min | int | 社保基数下限 |
| base_max | int | 社保基数上限 |
| rate | float | 综合缴纳比例（如：0.15 表示 15%） |

### 3.2 salaries 表 - 员工工资记录
| 字段名 | 类型 | 说明 |
|--------|------|------|
| id | int | 主键，自增 |
| employee_id | text | 员工工号 |
| employee_name | text | 员工姓名 |
| month | text | 年份月份（格式：YYYYMM，如：202401） |
| salary_amount | int | 该月工资金额 |

### 3.3 results 表 - 计算结果
| 字段名 | 类型 | 说明 |
|--------|------|------|
| id | int | 主键，自增 |
| employee_name | text | 员工姓名 |
| avg_salary | float | 年度月平均工资 |
| contribution_base | float | 最终缴费基数 |
| company_fee | float | 公司缴纳金额 |

### 3.4 Supabase 配置（用户提供）
```
SUPABASE_URL=您的Supabase项目URL
SUPABASE_ANON_KEY=您的Supabase匿名密钥
```

---

## 4. 核心业务逻辑

### 4.1 计算函数执行步骤
```plaintext
输入: 用户选择的城市名称 + 年份

步骤1: 从 salaries 表读取所有工资数据
步骤2: 按 employee_name 分组，计算每位员工的"年度月平均工资"
       公式: avg_salary = SUM(salary_amount) / COUNT(records)
步骤3: 从 cities 表获取指定城市和年份的 base_min, base_max, rate
步骤4: 确定每位员工的"最终缴费基数"
       - 若 avg_salary < base_min，则 contribution_base = base_min
       - 若 avg_salary > base_max，则 contribution_base = base_max
       - 否则 contribution_base = avg_salary
步骤5: 计算公司应缴纳金额
       公式: company_fee = contribution_base * rate
步骤6: 将结果存入 results 表（先清空旧数据）
```

### 4.2 边界情况处理
- 员工工资记录为空：提示用户先上传工资数据
- 城市标准不存在：提示用户先上传城市标准数据
- 除零保护：计算平均工资时检查记录数 > 0

---

## 5. 前端页面设计

### 5.1 页面结构
```
/                    → 主页（导航入口）
/upload              → 数据上传与操作页
/results             → 结果查询与展示页
```

### 5.2 主页 (/)
**布局：** 两个功能卡片并排或垂直排列

| 卡片 | 标题 | 说明 | 点击跳转 |
|------|------|------|----------|
| 卡片一 | 数据上传 | 上传城市标准和员工工资数据 | /upload |
| 卡片二 | 结果查询 | 查看五险一金计算结果 | /results |

**样式参考：** 简洁卡片设计，hover效果，居中布局

### 5.3 数据上传页 (/upload)
**功能组件：**

| 组件 | 功能 |
|------|------|
| 城市/年份选择器 | 下拉框选择城市和年份 |
| 上传城市标准按钮 | 选择Excel文件 → 解析 → 写入cities表 |
| 上传员工工资按钮 | 选择Excel文件 → 解析 → 写入salaries表 |
| 执行计算按钮 | 触发核心计算逻辑 → 写入results表 |

**Excel文件格式要求：**
- 城市标准Excel：列名需包含 city_name, year, base_min, base_max, rate
- 员工工资Excel：列名需包含 employee_id, employee_name, month, salary_amount

### 5.4 结果查询页 (/results)
**功能：**
- 页面加载时自动从 results 表获取数据
- 使用 Tailwind CSS 表格展示
- 支持按城市/年份筛选（可选增强）

**表格列：**
| 员工姓名 | 月平均工资 | 缴费基数 | 公司应缴金额 |
|----------|------------|----------|--------------|

---

## 6. 项目目录结构（Next.js 14 App Router）

```
shebaojisuan/
├── app/
│   ├── layout.tsx          # 全局布局
│   ├── page.tsx            # 主页 (/)
│   ├── upload/
│   │   └── page.tsx        # 数据上传页 (/upload)
│   └── results/
│       └── page.tsx        # 结果查询页 (/results)
├── lib/
│   └── supabase.ts         # Supabase 客户端配置
├── utils/
│   ├── excelParser.ts      # Excel 解析工具
│   └── calculator.ts       # 核心计算逻辑
├── types/
│   └── index.ts            # TypeScript 类型定义
├── .env.local              # 环境变量（Supabase配置）
├── claude.md               # 本文件
├── tailwind.config.ts      # Tailwind 配置
├── next.config.js          # Next.js 配置
└── package.json
```

---

## 7. 开发任务清单 (TodoList)

### Phase 1: 环境搭建
- [ ] 1.1 初始化 Next.js 14 项目（App Router）
- [ ] 1.2 安装 Tailwind CSS 并配置
- [ ] 1.3 安装 Supabase 客户端库 (@supabase/supabase-js)
- [ ] 1.4 安装 Excel 解析库 (xlsx)
- [ ] 1.5 创建 .env.local 文件，配置 Supabase 连接信息
- [ ] 1.6 创建 lib/supabase.ts，初始化 Supabase 客户端

### Phase 2: 数据库准备
- [ ] 2.1 在 Supabase 中创建 cities 表
- [ ] 2.2 在 Supabase 中创建 salaries 表
- [ ] 2.3 在 Supabase 中创建 results 表
- [ ] 2.4 配置 RLS 策略（允许匿名读写，因为是公开应用）

### Phase 3: 类型定义与工具函数
- [ ] 3.1 创建 types/index.ts，定义 City, Salary, Result 类型
- [ ] 3.2 创建 utils/excelParser.ts，实现 Excel 解析函数
- [ ] 3.3 创建 utils/calculator.ts，实现核心计算逻辑

### Phase 4: 主页开发
- [ ] 4.1 创建 app/layout.tsx 全局布局
- [ ] 4.2 创建 app/page.tsx 主页
- [ ] 4.3 实现两个导航卡片的 UI 和跳转逻辑

### Phase 5: 数据上传页开发
- [ ] 5.1 创建 app/upload/page.tsx 页面框架
- [ ] 5.2 实现城市/年份下拉选择器
- [ ] 5.3 实现"上传城市标准"功能（选文件 → 解析 → 写入Supabase）
- [ ] 5.4 实现"上传员工工资"功能（选文件 → 解析 → 写入Supabase）
- [ ] 5.5 实现"执行计算并存储结果"按钮功能
- [ ] 5.6 添加操作反馈（成功/失败提示）

### Phase 6: 结果查询页开发
- [ ] 6.1 创建 app/results/page.tsx 页面框架
- [ ] 6.2 实现 Supabase 数据获取（useEffect + fetch）
- [ ] 6.3 使用 Tailwind CSS 实现结果表格 UI
- [ ] 6.4 添加加载状态和空数据提示

### Phase 7: 测试与优化
- [ ] 7.1 准备测试用 Excel 文件（城市标准 + 员工工资）
- [ ] 7.2 端到端测试：上传 → 计算 → 查看结果
- [ ] 7.3 UI 细节优化（响应式布局、错误处理）
- [ ] 7.4 代码清理和注释补充

### Phase 8: 部署（可选）
- [ ] 8.1 部署到 Vercel
- [ ] 8.2 验证生产环境功能

---

## 8. 关键决策记录

| 决策项 | 选择 | 原因 |
|--------|------|------|
| Excel上传方式 | 两个独立文件 | 更灵活，用户可单独更新 |
| 城市选择 | 支持多城市切换 | 扩展性好，满足多地办公需求 |
| 年份处理 | 用户手动选择 | 明确计算依据，避免歧义 |
| Next.js版本 | 14 + App Router | 最新稳定版，更好的性能和开发体验 |
| 认证 | 无需登录 | 简化应用，适合内部工具场景 |

---

## 9. 更新日志

| 日期 | 更新内容 |
|------|----------|
| 2024-XX-XX | 初始版本，项目规划完成 |

---

*本文件将在开发过程中持续更新。*
