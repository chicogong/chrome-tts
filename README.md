# 简易 TTS 朗读 v2.0

> 极简设计，专注核心功能的 Chrome TTS 扩展

## 🎯 核心特性

- ✅ **选中即读** - 选中文字后右键点击即可朗读
- ✅ **一键阅读** - 智能提取页面内容并朗读
- ✅ **快捷键支持** - `Ctrl+Shift+S` (Mac: `⌘+Shift+S`)
- ✅ **迷你播放器** - 页面右下角显示播放控制
- ✅ **零配置** - 只需 API Key 即可使用

## 📦 安装方法

### 1. 加载扩展
```bash
1. 打开 Chrome 浏览器
2. 访问 chrome://extensions/
3. 开启右上角"开发者模式"
4. 点击"加载已解压的扩展程序"
5. 选择 chrome-tts 文件夹
```

### 2. 配置 API
```bash
1. 点击扩展图标
2. 点击右上角齿轮图标 ⚙️
3. 输入 MiniMax API Key 和 Group ID
4. 点击"保存设置"
5. 可选：点击"测试配置"验证
```

**获取 API Key:**
- 访问 [MiniMax 控制台](https://platform.minimaxi.com/user-center/basic-information/interface-key)
- API Key 应该以 `eyJ` 开头

## 🚀 使用方法

### 方式一：右键菜单（推荐）
1. 在网页中选中要朗读的文字
2. 右键点击
3. 选择"朗读所选文字"
4. 页面右下角出现播放器

### 方式二：快捷键
1. 选中文字
2. 按 `Ctrl+Shift+S` (Mac: `⌘+Shift+S`)

### 方式三：阅读整页
1. 点击扩展图标
2. 点击"阅读整个页面"按钮
3. 自动智能提取正文内容

## 🎮 播放控制

朗读开始后，页面右下角会显示迷你播放器：

- **⏸ 暂停** - 暂停播放
- **▶ 继续** - 恢复播放
- **⏹ 停止** - 停止播放
- **✕ 关闭** - 关闭播放器

## 🆚 v2.0 vs v1.0 对比

### ❌ 移除的功能
- 复杂的语音参数调节（语速、音调、音量、情绪）
- 多种音色选择
- 多种模型选择
- 手动文本输入框
- 复杂的设置界面

### ✅ 新增的功能
- 右键菜单集成
- 键盘快捷键
- 迷你播放器（页面浮动控制）
- 智能文章提取
- 更好的错误处理

### 📊 改进
- 代码量减少 60%
- 操作步骤减少 70%
- 使用 HTTPS（更安全）
- 修复内存泄漏
- 更好的模块化架构

## 🏗️ 技术架构

```
chrome-tts/
├── manifest.json          # 扩展配置
├── background.js          # 后台服务（API 调用、菜单、快捷键）
├── content.js             # 内容脚本（迷你播放器）
├── content.css            # 内容样式
├── popup.html/js/css      # 弹窗界面
├── options.html/js        # 设置页面
└── lib/
    ├── api-client.js      # MiniMax API 客户端
    ├── text-extractor.js  # 智能文本提取
    └── audio-player.js    # 音频播放管理
```

## 🔧 开发说明

### 核心模块

**API Client** ([lib/api-client.js](./lib/api-client.js))
- 处理 MiniMax TTS API 调用
- 超时控制（30秒）
- 输入验证（文本长度、API Key 格式）
- Hex 音频转换
- 自动内存清理

**Text Extractor** ([lib/text-extractor.js](./lib/text-extractor.js))
- 获取选中文本
- 智能文章提取（识别正文区域）
- 过滤导航、广告等无关内容

**Audio Player** ([lib/audio-player.js](./lib/audio-player.js))
- 音频播放控制
- 事件监听（play, pause, ended, error）
- 资源自动清理

### 调试方法

```bash
# 查看 Service Worker 日志
chrome://extensions/ → 找到扩展 → 点击 "service worker"

# 查看 Popup 日志
右键点击扩展图标 → "审查弹出内容"

# 查看 Content Script 日志
在任意页面打开 DevTools (F12) → Console
```

## 📝 常见问题

### Q: 播放失败怎么办？
**A:** 检查：
1. API Key 是否正确（以 `eyJ` 开头）
2. 网络连接是否正常
3. 打开开发者工具查看错误信息

### Q: 为什么没有语速、音调等设置？
**A:** v2.0 采用极简设计，使用最佳默认参数：
- 模型: `speech-01-turbo`
- 音色: 知性女声
- 语速: 1.0（正常）
- 音量: 1.0（正常）
- 音调: 0（正常）
- 情绪: calm（平静）

### Q: 如何自定义语音参数？
**A:** 修改 [lib/api-client.js](./lib/api-client.js) 中的 `voice_setting` 对象。

### Q: 文本太长怎么办？
**A:** API 限制单次最多 10000 字符。建议：
- 选择段落分批朗读
- 使用"阅读整页"会自动提取主要内容

## 🔐 隐私说明

- API Key 存储在 Chrome 本地加密存储中
- 仅在需要时调用 MiniMax API
- 不收集任何用户数据
- 所有音频在本地播放

## 📄 许可证

MIT License

## 🙏 致谢

- [MiniMax TTS API](https://platform.minimaxi.com/)
- Chrome Extension Manifest V3

---

**v2.0.0** | 2024-11-10
