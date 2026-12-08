# Bilibili 快速拉黑助手 - Chrome 浏览器扩展

一款为了批量拉黑 Bilibili 低质量账号的 Chrome 扩展，支持批量 UID 和空间链接同时处理。

仅通过当前浏览器已登录的 Bilibili 会话在本地调用官方关系接口，不会上传任何数据到第三方服务器。

![预览图](assets/popup.jpg)

## 核心功能

- **单个操作**：输入用户 UID 或 `space.bilibili.com/<uid>` 链接，一键拉黑或取消拉黑，支持快捷跳转用户空间验证结果。
- **批量处理**：粘贴多个空间链接或 UID（每行一条），支持批量拉黑、批量取消拉黑、实时进度条展示以及随时停止任务（内置 500ms 请求间隔）。

> 两种输入都支持同时使用 UID 和空间链接

## 安装方法

1. 下载或克隆本仓库源码
2. 打开 Chrome 浏览器，访问 `chrome://extensions/`
3. 开启右上角 **开发者模式**
4. 点击 **加载已解压的扩展程序**，选择本项目根目录
5. 在已登录 Bilibili 的浏览器标签页中使用扩展即可

## 项目结构

```text
bilibili-block-extension/
├── manifest.json             # 扩展配置文件 (Manifest V3)
├── popup.html                # 弹出窗口页面结构
├── popup.css                 # 重写后的现代轻量 UI 样式
├── popup.js                  # Popup 交互与状态管理入口
├── content.js                # 页面上下文脚本 (调用 Bilibili 关系接口)
├── src/
│   ├── constants.js          # 配置与操作常量
│   ├── uid-parser.js         # UID 校验与批量解析工具
│   ├── bilibili-service.js   # 标签页通信与拉黑/取消拉黑服务
│   └── debug-cookies.js      # Cookie 调试输出到控制台模块
├── icons/                    # 扩展图标
└── README.md
```

## 安全说明

**此扩展仅用于合法的个人账号管理用途**

- ✅ 仅操作当前登录用户自己的账号
- ✅ 不会上传或发送任何数据到远程服务器
- ✅ 完全开源,代码透明可审查
- ⚠️ 请勿用于批量骚扰、恶意拉黑等违规行为
- ⚠️ 建议仅在个人开发/调试/账号管理场景使用

---

## 常见问题

### Q: 拉黑功能提示 "无法连接到页面"?

A: 请确保:

1. 已打开至少一个 Bilibili 标签页
2. 刷新 Bilibili 页面后重试

### Q: 批量拉黑时出现大量失败怎么办?

A: 可能原因:

1. 频率过快触发 Bilibili 限流(已内置 500ms 延迟保护)
2. 部分 UID 无效或用户已注销
3. 登录状态失效,请重新登录 Bilibili

### Q: 能在其他网站使用吗?

A: 当前仅配置了 `*.bilibili.com`,如需支持其他网站,修改 `manifest.json` 的 `host_permissions`。

## License

MIT License - 仅供学习和个人使用

## 贡献

欢迎提交 Issue 和 Pull Request! （真的会有人提交吗 o.0）

如果觉得有用,请给个 ⭐ Star 支持一下!

## 免责声明

本项目仅供技术学习和个人账号管理使用,请勿用于任何违反 Bilibili 用户协议或相关法律法规的行为。使用本工具产生的一切后果由使用者自行承担。
