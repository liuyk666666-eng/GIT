- # 电碳交易市场分析平台

  这是一个基于React、TypeScript和Tailwind CSS开发的电碳交易市场分析平台，提供数据可视化和市场分析功能。

  ## 项目功能

  - 数据总览：电力/电价复合图表、REC买入卖出总览、CCER买入卖出总览、碳排放权买入卖出总览
  - 数据异常检测：监控和分析电力数据异常
  - 企业数据分析：购电企业、火力发电企业、风力发电企业、光伏发电企业的详细数据分析

  ## 技术栈

  - 前端框架：React 18+
  - 编程语言：TypeScript
  - 构建工具：Vite
  - 样式框架：Tailwind CSS
  - 图表库：Recharts
  - 路由管理：React Router
  - 状态管理：React Context API
  - 图标库：Font Awesome

  ## 本地部署指南

  由于这是一个基于Vite构建的React应用，**不能直接通过双击index.html文件运行**。请按照以下步骤进行本地部署：

  ### 前提条件

  在开始之前，请确保您的系统上安装了以下软件：

  - Node.js (建议版本 16.0 或更高)
  - 包管理器：pnpm（推荐）、npm 或 yarn

  ### 安装依赖

  1. 克隆或下载项目代码到本地
  2. 打开终端，进入项目根目录
  3. 执行以下命令安装项目依赖：

  **如果使用 pnpm：**
  ```bash
  pnpm install
  ```

  **如果使用 npm：**
  ```bash
  npm install
  ```

  **如果使用 yarn：**
  ```bash
  yarn install
  ```

  ### 启动开发服务器

  安装完成后，执行以下命令启动开发服务器：

  **如果使用 pnpm（推荐）：**
  ```bash
  pnpm dev
  ```

  **如果使用 npm：**
  ```bash
  npm run dev
  ```

  **如果使用 yarn：**
  ```bash
  yarn dev
  ```

  **注意**：
  - ❌ 错误命令：`npx run dev` （这是错误的命令格式）
  - ✅ 正确命令：`pnpm dev` 或 `npm run dev`
  - 如果提示 pnpm 未安装，可以运行 `npm install -g pnpm` 安装，或直接使用 `npm run dev`

  这将启动一个本地开发服务器，默认端口为3000。服务器启动后，您可以在浏览器中访问 `http://localhost:3000` 来查看应用。

  ### 构建生产版本

  如果需要构建生产版本的代码，请执行以下命令：

  ```bash
  pnpm build
  ```

  构建后的文件将位于 `dist/static` 目录中，可以部署到任何静态文件服务器上。

  ## 项目结构说明

  ```
  ├── src/                # 源代码目录
  │   ├── components/     # 可复用组件
  │   ├── contexts/       # React Context
  │   ├── data/           # 数据文件
  │   ├── hooks/          # 自定义钩子
  │   ├── lib/            # 工具函数
  │   ├── pages/          # 页面组件
  │   ├── App.tsx         # 应用入口组件
  │   ├── index.css       # 全局样式
  │   └── main.tsx        # 渲染入口
  ├── index.html          # HTML入口文件
  ├── package.json        # 项目配置和依赖
  ├── pnpm-lock.yaml      # 依赖锁定文件
  ├── tailwind.config.js  # Tailwind配置
  ├── tsconfig.json       # TypeScript配置
  └── vite.config.ts      # Vite配置
  ```

  ## 开发和修改指南

  ### 修改代码

  1. 启动开发服务器 (`pnpm dev`)
  2. 在您喜欢的代码编辑器中打开项目
  3. 对代码进行修改，保存后浏览器会自动刷新以反映更改

  ### 添加新页面

  1. 在 `src/pages/` 目录下创建新的页面组件
  2. 在 `src/App.tsx` 中添加对应的路由配置

  ### 修改数据源

  数据位于 `src/data/systemData.ts` 文件中，您可以修改此文件来更新图表和分析的数据。

  ### 自定义主题

  项目支持浅色和深色两种主题模式，可以在 `src/hooks/useTheme.ts` 中修改主题相关逻辑。

  ## 常见问题解决

  ### 浏览器打开index.html后没有显示内容

  这是因为Vite构建的项目需要通过HTTP服务器提供服务，而不是直接打开HTML文件。请按照上面的部署指南，使用 `pnpm dev` 或构建后使用静态文件服务器来运行项目。

  ### 依赖安装失败

  如果遇到依赖安装问题，请尝试：
  1. 更新Node.js和pnpm到最新版本
  2. 删除 `node_modules` 目录和 `pnpm-lock.yaml` 文件后重新安装
  3. 检查网络连接是否正常

  ### 开发服务器无法启动

  确保您没有在其他程序中占用了3000端口，或者可以在 `package.json` 中修改 `dev:client` 脚本的端口号。

  ## 许可证

  本项目仅供学习和参考使用。
