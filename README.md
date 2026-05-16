# 🧠 Anne翻译 - Chrome 扩展

> 免费的 AI 双语网页翻译插件，支持选词翻译、悬浮翻译、输入框即时翻译

## ✨ 功能特性

| 功能 | 说明 |
|------|------|
| 🌐 网页双语翻译 | 整页翻译，双语对照阅读 |
| 👆 Ctrl+悬停翻译 | 按住Ctrl键悬停在文字上即时翻译 |
| ⌨️ 空格即时翻译 | 输入框按三下空格触发翻译 |
| 🎯 选词翻译 | 选中文本右键或快捷键翻译 |
| 🤖 免费AI翻译 | 支持 LibreTranslate / 腾讯混元 / DeepSeek / 硅基流动 |

## 🚀 安装方法

### 方法1：从源码安装（开发者模式）

1. 克隆或下载本仓库到本地
2. 打开 Chrome 浏览器，输入 `chrome://extensions/`
3. 开启右上角的「开发者模式」
4. 点击「加载已解压的扩展程序」
5. 选择本项目的 `translator-extension` 文件夹

### 方法2：打包安装

1. 打开 `chrome://extensions/`
2. 点击「打包扩展程序」
3. 选择扩展程序根目录（`translator-extension`）
4. 会在同目录生成 `.crx` 文件
5. 拖拽 crx 文件到 Chrome 窗口安装

## 📖 使用说明

### 快捷键

| 快捷键 | 功能 |
|--------|------|
| `Ctrl+Shift+T` | 翻译选中文本 |
| `Ctrl+Shift+P` | 翻译整个页面 |
| `Ctrl + 鼠标悬停` | 悬浮翻译 |

### 配置翻译引擎

1. 点击浏览器右上角插件图标
2. 选择翻译引擎：
   - **LibreTranslate** - 免费开源，无需API Key
   - **腾讯混元** - 免费API额度，需配置Key
   - **DeepSeek** - 免费API额度，需配置Key
   - **硅基流动** - 免费额度，需配置Key
3. 设置源语言和目标语言
4. 点击「保存设置」

### 空格即时翻译

在网页输入框中输入文本，连续按 3 下空格键即可触发翻译。

## 🔧 技术栈

- **Manifest V3** - 最新Chrome扩展规范
- **纯原生JS** - 无需框架，体积小
- **免费API** - LibreTranslate开源引擎

## 📁 项目结构

```
translator-extension/
├── manifest.json      # 扩展配置文件
├── popup.html         # 弹出界面
├── popup.js           # 弹出界面逻辑
├── content.js         # 网页内容脚本
├── background.js      # 后台脚本
├── styles.css         # 样式文件
├── welcome.html       # 欢迎页面
├── icons/             # 图标文件夹
└── README.md          # 说明文档
```

## 📜 开源协议

MIT License - 欢迎Fork和Star！

---

**Made with ❤️ by AnneBuddy**