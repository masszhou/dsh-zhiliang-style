# dsh-zhiliang-style

将 [zhiliang-style.md](<./zhiliang-style.md>) 原样注册为全局 System Prompt Section `user:zl-style`，order 为 `10160`。

## 工作原理

1. [cordis.patch.yml](<./cordis.patch.yml>) 在全局 composition 插入唯一 row `dsh-zhiliang-style`，不修改任何 Preset。
2. [index.js](<./index.js>) 声明 `inject = ['systemPrompt']`，用 `import.meta.url` 定位插件目录。
3. 插件每次激活读取一次文件，保留原文，用 `interpolate: false` 禁止 `{{…}}` 插值。
4. 文件缺失、不可读或为空白时，插件记录一条含完整路径和原因的 error，不注册 Section，也不因读取失败抛出异常。
5. `section()` 提供 Cordis effect 清理，插件返回其原始 disposer；停用或卸载后新组装结果不再包含该 Section。

不修改 Harness Identity、Persona 或 Tool Guidance。不实现 File Watcher，不调用模型，也不改变模型设置、认证或已有 Preset。

## 兼容性与限制

检查基于本地 DSH `0.2.2-alpha.2`、Node `25.4.0`。依赖 `PromptSection.interpolate: false` API；不支持缺少该字段的旧版 DSH，也不提供旧版插值回退。

当前 shipped Preset 是 `standard`、`ptc`、`minimal`、`cordis`。创造模式（Creator mode）的实际 ID 是 `cordis`，不是 `creation`。本次按用户确认使用 `cordis` 验收。

- `standard`、`ptc`、`cordis`：全局 Section 参与组装。
- `minimal`：Persona 使用 `complete: true`，DSH 在组装后强制只保留完整 Persona，因此不包含本 Section。
- 其他 `complete: true` Preset 有同样限制；本插件不会绕过该语义。
- `10160` 位于当前 Web surface `10100` 与 Persona suffix `10200` 之间。本地源码没有占用该 order；未来其他外部插件可选用相同 order（DSH 会按名称排序）。
- System Prompt 是给模型的指令，不保证每次生成都完全遵循；正向/负向回答效果需重启后人工验证。

## 安装

仅在隔离验证全部通过后执行：

```bash
cd ~/devel/deepseek-harness
pnpm dsh plugin --profile web add "link:$HOME/devel/dsh-plugins/dsh-zhiliang-style"
```

由用户手动重启现有 `dsh web`。本项目不会启动替代服务器或重启当前服务。Profile HMR 可能提前加载新 row，但以手动重启后的验证为准。

## 可选配置

默认文件为插件目录内的 [zhiliang-style.md](<./zhiliang-style.md>)。`config.file` 支持绝对文件系统路径；相对路径以插件目录为基准，不以会话工作目录为基准。不展开 `~` 或环境变量。该值应为字符串。

例如，通过另一个自有 bundle 的 patch 覆盖本 row（用 `dsh plugin` 安装该 bundle，不手改 DSH_HOME）：

```yaml
- id: dsh-zhiliang-style
  name: dsh-zhiliang-style
  config:
    file: /absolute/path/to/style.md
```

读取文件时只用 `trim()` 判断空白，注册时不裁剪原文。

## 修改 Prompt 与升级

修改 [zhiliang-style.md](<./zhiliang-style.md>) 后，手动重启 DSH，让插件重新读取文件；不需要重新安装 link 包。没有 File Watcher，单纯保存文件不会更新当前进程内的 Section。建议用新会话验收；既有历史消息不会因卸载或改文案自动清除。

升级插件代码后仍使用同一路径，重新执行安装命令（如需更新版本号先更新包），再手动重启 DSH，以避免 Node 模块缓存继续使用旧代码：

```bash
cd ~/devel/deepseek-harness
pnpm dsh plugin --profile web add "link:$HOME/devel/dsh-plugins/dsh-zhiliang-style"
```

## 卸载

```bash
cd ~/devel/deepseek-harness
pnpm dsh plugin --profile web remove dsh-zhiliang-style
```

用户手动重启后确认新的 Prompt 组装没有 `user:zl-style`。卸载不删除插件源码或 Prompt 文件，不清理无关旧包。

## 重启后人工测试

- 正向：请解释 PPO Clipping 的直觉、数学公式和 PyTorch 实现细节。
- 负向：PyTorch 2.x 中 `torch.compile` 的默认 backend 是什么？（应直接回答，不使用三段结构。）

## 展示资源

提供中英文 metadata 和原创 [icon.svg](<./icon.svg>)；SVG 仅由矩形和路径组成，无外部资源。无第三方 Prompt 插件、运行依赖或安装脚本。界面实际图标显示需在用户重启后检查。
