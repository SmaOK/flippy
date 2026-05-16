# 🚀 部署到GitHub指南

## 方式一：使用GitHub CLI (推荐)

### 1. 安装 GitHub CLI
```powershell
# Windows (使用 winget)
winget install GitHub.cli

# 或者使用 chocolatey
choco install gh
```

### 2. 登录 GitHub
```powershell
gh auth login
# 按提示操作:
# - 选择 GitHub.com
# - 登录验证方式选择 HTTPS
# - 浏览器弹窗登录
```

### 3. 创建仓库并推送
```powershell
cd F:\WorkBuddySP\2026-05-16-task-6\translator-extension
gh repo create anne-translator --source=. --public --push
# 仓库名: anne-translator
# 描述: 🧠 Anne翻译 - 免费AI双语网页翻译Chrome插件
```

## 方式二：手动操作

### 1. 在 GitHub 创建新仓库
1. 打开 https://github.com/new
2. Repository name: `anne-translator`
3. 选择 Public
4. 不初始化README (我们已有)
5. 点击 "Create repository"

### 2. 关联并推送
```powershell
cd F:\WorkBuddySP\2026-05-16-task-6\translator-extension
git remote add origin https://github.com/YOUR_USERNAME/anne-translator.git
git branch -M main
git push -u origin main
# 替换 YOUR_USERNAME 为你的GitHub用户名
```

---

# 📦 安装到Chrome浏览器

## 方法1：开发者模式安装 (推荐测试用)

1. 打开 Chrome，输入 `chrome://extensions/`
2. 开启右上角的 **「开发者模式)」**
3. 点击 **「加载已解压的扩展程序」**
4. 选择文件夹: `F:\WorkBuddySP\2026-05-16-task-6\translator-extension`
5. 安装成功！插件图标会出现在右上角

## 方法2：打包成 .crx 安装

1. 打开 `chrome://extensions/`
2. 点击右上角 **「开发者模式)」**
3. 点击 **「打包扩展程序」**
4. 扩展程序根目录: 选择 `translator-extension` 文件夹
5. 点击 **「打包扩展程序」**
6. 会生成 `.crx` 文件和 `.pem` 私钥
7. 将 crx 文件拖入 Chrome 窗口即可安装

## 方法3：发布到 Chrome Web Store

### 准备材料
- 开发者账号 ($5一次性)
- 商店图标 (至少128x128)
- 截图 (至少1张，1280x800)

### 发布步骤
1. 打开 https://chrome.google.com/webstore/devconsole
2. 登录开发者账号
3. 点击「新建项目」
4. 上传扩展程序打包的 .zip 文件
5. 填写商店信息（名称、描述、截图）
6. 提交审核（通常1-3天）

---

# 🔧 自定义配置

## 修改插件名称
编辑 `manifest.json` 中的:
- `name`: 插件显示名称
- `description`: 描述信息

## 添加更多翻译引擎
编辑 `content.js` 中的 `API_ENDPOINTS` 对象添加新的API。

## 修改快捷键
编辑 `manifest.json` 中的 `commands` 部分。

---

# 📝 更新日志

## v1.0.0 (2026-05-16)
- ✅ 初始版本发布
- ✅ 网页双语翻译
- ✅ Ctrl+悬停翻译
- ✅ 空格即时翻译
- ✅ 选词翻译
- ✅ 支持多种免费翻译引擎