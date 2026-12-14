# dsh-zhiliang-style

这个 DSH 插件把 [zhiliang-style.md](./zhiliang-style.md) 注册成全局 System Prompt Section。默认用简体中文交流。用户指定的语言、读者、项目规范和接口格式决定实际输出。插件不修改 Preset，不调用模型，也不自行检查更新。

## 从 GitHub 安装和更新

支持自定义插件索引和 Git 更新的 DSH Web 通过[统一索引](https://github.com/masszhou/dsh-plugin-mono)发现插件，安装包仍来自本仓库。无需 npm 发布或写入仓库的权限。

1. 在「插件 → 实验性插件」启用「自定义插件索引」。如果已有「发现」标签页，跳过这一步。
2. 在「插件 → 发现 → 管理索引源」添加以下 Git 地址。DSH 从默认分支读取根目录的 `index.json`。

   ```text
   git+https://github.com/masszhou/dsh-plugin-mono.git
   ```

3. 从「发现」里的「志良写作风格」卡片安装。确认安装目标是 `masszhou/dsh-zhiliang-style`，地址末尾带有 `#` 和完整的 40 位提交 SHA。
4. 新版发布后，在「发现」刷新索引。卡片和版本列表会显示「更新 / Update」。核对仓库和目标版本后确认。按 DSH 提示决定是否需要重启。

**已有安装**　已从本仓库的单插件索引安装固定提交时，添加统一索引后可以移除旧索引源，无需重装。如果来源是 `link:`、本地目录、分支或标签，DSH 无法原地更新。先确认「发现」能读取上面的索引，保留本地自定义内容，再从「已安装」移除原安装，按第 3 步安装一次。已固定到同一仓库完整提交的旧版可以直接更新。当前版本已经是最新时，没有更新按钮。

**2.0.0 变更**　插件忽略旧的 `config.file`，只加载插件自带的 `zhiliang-style.md`。自定义文件不会自动迁移。不要把个人敏感信息提交到公开仓库。

## 加载行为

[cordis.patch.yml](./cordis.patch.yml) 在 Host 全局插入一个插件实例。[index.js](./index.js) 在每次激活时读取一次 Markdown，用 `interpolate: false` 保留字面量。注册的 Section 名为 `user:zl-style`，顺序为 `10160`，位于 Web surface 和 Persona suffix 之间。DSH 渲染时可去掉首尾空白。

- 文件缺失、不可读、为空白、为符号链接或非普通文件时，记录一条错误并跳过注册。
- 子 Scope 继承全局偏好。使用 `complete: true` 的 Persona（如 `minimal`）只保留自己的完整提示词。
- 插件直接返回 Cordis 的 disposer。停用后新组装的提示词不含此 Section。已有会话历史不会清除。
- 仅修改 Markdown 不会触发重读。开发时可以用 `link:` 安装本地目录，修改后重启 Host 并用新会话验收。

## 测试与发布

在插件目录用 Node.js 24.9+ 执行独立测试。

```sh
node --test
```

指定已构建的 DSH Privacy Fork 目录，额外运行 Cordis 和 System Prompt 集成测试。

```sh
DSH_CHECKOUT="$HOME/devel/deepseek-harness-privacy" node --test
```

提示词组装测试不能保证模型遵循偏好。可用新会话检查以下行为。

| 请求 | 预期 |
| --- | --- |
| 只输出一封给德国同事的德语邀请邮件 | 正文用德语，无中文前言 |
| 只返回 JSON 对象，键为 status，值为 ok | 可直接解析，无代码围栏 |
| MCP 是什么 | 直接解释，省略无关公式和 HTML |
| 用 PyTorch 解释 PPO Clipping 的直觉、公式和实现 | 符号与例子对应，给出实现细节 |
| 没有基准数据时估计加速比 | 说明缺失的证据和估算前提 |

发布时先提高 `package.json` 的版本并提交通过测试的插件。随后运行以下命令，从该提交生成只列出最新版本的索引。

```sh
node scripts/market-index.js
```

单独提交生成的 `index.json`，把两个提交一起推送到 `main`。索引固定到前一个插件提交，以便 DSH 校验来源、版本和提交。后续只改提示词也要提高版本号，DSH 才能提供更新。最后将同一插件提交写入[统一索引的发布清单](https://github.com/masszhou/dsh-plugin-mono/blob/main/releases.json)，按该仓库说明生成、验证并发布索引。
