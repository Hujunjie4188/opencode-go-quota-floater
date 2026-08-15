# dsh-ocgo-usage

DeepSeek Harness web 插件：**OpenCode Go 额度监测**。

页面右下角有一个可拖动的悬浮球，实时显示 **5 小时滚动窗口**的用量百分比（≥60% 变黄、≥85% 红色呼吸脉动）；点击展开面板，查看 5 小时 / 每周 / 每月三个窗口的额度（百分比、剩余、状态、重置时间），并可直接配置 API Key。

## 功能

- 可拖动悬浮球：显示 5 小时滚动窗口用量，颜色随用量等级变化（正常蓝 / ≥60% 黄 / ≥85% 红脉动）
- 点击展开面板：三个窗口卡片（5 小时滚动 / 本周 / 本月），含进度条、剩余百分比、状态徽章、重置时间
- **API Key 图形化配置**：面板内粘贴保存，写入 DSH 凭据（`$DSH_HOME/.credentials.yaml` 的 `OPENCODE_GO_API_KEY`），立即生效；支持清除回退 auth.json
- key 解析优先级：DSH 凭据（环境变量 / `.credentials.yaml`）→ `~/.local/share/opencode/auth.json`
- 数据来源：官方接口 `GET https://opencode.ai/zen/go/v1/usage`（Bearer 认证）
- 每 60 秒自动刷新（Host 每 10 分钟真正拉取，客户端取缓存）

## 安装

```sh
dsh plugin --profile web add github:<你的用户名>/dsh-ocgo-usage
```

在 `$DSH_HOME/profiles/web/cordis.patch.yml` 添加插件行：

```yaml
- insert:
    - id: ocgo-usage
      name: 'dsh-ocgo-usage'
```

重启 `dsh web` 生效（静态插件，之后每次启动自动加载，无需手动触发）。

## 使用

1. 重启后右下角出现悬浮球（显示 5 小时窗口用量）
2. 拖动可移动位置；点击展开面板
3. 如需更换 API key：面板 → API Key → 粘贴 `sk-` 开头的 key → 保存
4. 面板也会显示当前 key 来源（DSH 凭据或 auth.json）

## 配置

插件行可选 `config`（对应 Host 的 `Config` schema）：

```yaml
- insert:
    - id: ocgo-usage
      name: 'dsh-ocgo-usage'
      config:
        baseUrl: https://opencode.ai/zen/go/v1/usage   # 默认
        timeoutMs: 15000                                # 默认
```

## 目录结构

| 文件 | 作用 |
| --- | --- |
| `index.js` | Host 半：`ocgoUsage` Typert Remote 服务（usage / setKey / clearKey） |
| `typert.host.js` | Typert Host manifest（strict 校验） |
| `client.js` | 浏览器 bundle：悬浮球 + 面板（`__ModuleLoader__` 格式） |
| `package.json` | 双面声明：main + `exports["./client"]` + `exports["./typert"]` + `dsh.client` |

## 说明

- 面板顶部三个窗口数据来自官方 usage 接口（账号级，含所有设备），与新 key 账号实时一致
- 本插件不包含"按模型消耗统计"（官方无公开按模型 API，本地 opencode 数据库仅含本机 CLI 记录，易误导，故移除）
- 兼容 macOS / Linux / Windows（Host 仅用 Node 内置 API + fetch）

## License

MIT
