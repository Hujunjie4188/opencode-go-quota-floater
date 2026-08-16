// Client half of the dsh-ocgo-usage plugin.
// Hand-written browser bundle in the lazy-CJS format the client module loader
// expects: it only REGISTERS the factory; the body runs at materialization.
// Mounts the ocgoUsage Remote, registers a draggable floating ball in the
// shell overlay, and shows the OpenCode Go quota panel on click.
window.__ModuleLoader__.load({
  id: "dsh-ocgo-usage",
  factory: (require) => {
    var module = { exports: {} };
    var exports = module.exports;
    Object.defineProperty(exports, Symbol.toStringTag, { value: "Module" });
    const React = require("react");

    const inject = ["slots", "remote"];

    // Client-side Remote contribution. The result codec is a pass-through
    // parser: the Host already validates the business result against its own
    // zod schema before it crosses the wire.
    const TYPERT_REMOTE = {
      package: "dsh-ocgo-usage",
      descriptors: [
        {
          id: "dsh-ocgo-usage#ocgoUsage/usage",
          service: "ocgoUsage",
          namespace: "ocgoUsage",
          method: "usage",
          invocation: { kind: "direct" },
          parameters: [],
          result: {
            mode: "strict",
            typeSymbol: "dsh-ocgo-usage#OcgoUsageResult",
            schema: { parse(value) { return value; } },
          },
        },
        {
          id: "dsh-ocgo-usage#ocgoUsage/setKey",
          service: "ocgoUsage",
          namespace: "ocgoUsage",
          method: "setKey",
          invocation: { kind: "direct" },
          parameters: [
            {
              name: "key",
              wire: "key",
              codec: {
                mode: "strict",
                typeSymbol: "dsh-ocgo-usage#ApiKeyInput",
                schema: { parse(value) { return value; } },
              },
            },
          ],
          result: {
            mode: "strict",
            typeSymbol: "dsh-ocgo-usage#OcgoUsageResult",
            schema: { parse(value) { return value; } },
          },
        },
        {
          id: "dsh-ocgo-usage#ocgoUsage/clearKey",
          service: "ocgoUsage",
          namespace: "ocgoUsage",
          method: "clearKey",
          invocation: { kind: "direct" },
          parameters: [],
          result: {
            mode: "strict",
            typeSymbol: "dsh-ocgo-usage#OcgoUsageResult",
            schema: { parse(value) { return value; } },
          },
        },
      ],
    };

    const CSS = `
      /* Raise the whole DSH overlay layer above third-party fixed panels
         (e.g. dsh-blue-whale's VS Code-style workbench at z-index 50). */
      [class*="overlayLayer"] { z-index: 9999 !important; }
      @keyframes ocgo-pulse { 0%, 100% { box-shadow: 0 0 0 0 color-mix(in srgb, var(--dsw-alias-state-error-primary) 60%, transparent), 0 6px 24px rgba(24, 40, 120, .4); } 50% { box-shadow: 0 0 0 12px transparent, 0 6px 24px rgba(24, 40, 120, .4); } }
      .ocgo-ball { position: fixed; width: 56px; height: 56px; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 13px; font-weight: 700; color: rgb(21, 21, 23); cursor: grab; user-select: none; z-index: 101; border: 3px solid; background: linear-gradient(145deg, #ffffff, color-mix(in srgb, var(--dsw-alias-brand-primary) 10%, #ffffff)); transition: transform .15s ease, box-shadow .15s ease; touch-action: none; }
      .ocgo-ball:hover { transform: scale(1.08); }
      .ocgo-ball:active { transform: scale(.95); }
      .ocgo-ball.dragging { cursor: grabbing; transform: scale(1.05); }
      .ocgo-ball.ok { border-color: var(--dsw-alias-brand-primary); box-shadow: 0 6px 24px rgba(24, 40, 120, .35), 0 0 14px color-mix(in srgb, var(--dsw-alias-brand-primary) 45%, transparent); }
      .ocgo-ball.warn { border-color: var(--dsw-alias-state-warn-primary); box-shadow: 0 6px 24px rgba(24, 40, 120, .35), 0 0 14px color-mix(in srgb, var(--dsw-alias-state-warn-primary) 50%, transparent); }
      .ocgo-ball.danger { border-color: var(--dsw-alias-state-error-primary); animation: ocgo-pulse 1.6s ease-in-out infinite; }
      .ocgo-ball.na { border-color: var(--dsw-alias-label-secondary); box-shadow: 0 6px 24px rgba(24, 40, 120, .35); }
      .ocgo-overlay-mask { position: fixed; inset: 0; z-index: 100; pointer-events: auto; }
      .ocgo-overlay-panel { position: fixed; top: 56px; right: 16px; z-index: 101; width: 440px; max-width: calc(100vw - 32px); max-height: calc(100vh - 80px); overflow-y: auto; background: var(--dsw-alias-bg-overlay); border: 1px solid var(--dsw-alias-border-l2); border-radius: 12px; box-shadow: 0 16px 48px rgba(10, 20, 60, .32); pointer-events: auto; }
      .ocgo-panel { display: flex; flex-direction: column; gap: 12px; padding: 14px; }
      .ocgo-head { display: flex; align-items: center; gap: 10px; }
      .ocgo-title { font-size: 14px; font-weight: 600; color: var(--dsw-alias-label-primary); flex: 1; }
      .ocgo-close { border: none; background: transparent; color: var(--dsw-alias-label-secondary); font-size: 16px; cursor: pointer; padding: 0 4px; line-height: 1; }
      .ocgo-close:hover { color: var(--dsw-alias-label-primary); }
      .ocgo-btn { border: 1px solid var(--dsw-alias-border-l2); background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-label-primary); border-radius: 8px; padding: 4px 12px; font-size: 12px; cursor: pointer; transition: background .15s ease; }
      .ocgo-btn:hover { background: var(--dsw-alias-bg-layer-1); }
      .ocgo-btn:disabled { opacity: .55; cursor: default; }
      .ocgo-sub { font-size: 11px; color: var(--dsw-alias-label-secondary); }
      .ocgo-card { border: 1px solid var(--dsw-alias-border-l1); background: var(--dsw-alias-bg-layer-1); border-radius: 10px; padding: 12px 14px; }
      .ocgo-card-head { display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px; }
      .ocgo-name { font-weight: 600; color: var(--dsw-alias-label-primary); font-size: 13px; }
      .ocgo-percent { font-variant-numeric: tabular-nums; color: var(--dsw-alias-label-primary); font-size: 13px; }
      .ocgo-track { height: 8px; border-radius: 999px; background: var(--dsw-alias-bg-layer-2); overflow: hidden; }
      .ocgo-fill { height: 100%; border-radius: 999px; transition: width .3s ease; }
      .ocgo-meta { display: flex; justify-content: space-between; margin-top: 6px; font-size: 11px; color: var(--dsw-alias-label-secondary); }
      .ocgo-badge { padding: 1px 8px; border-radius: 999px; font-size: 10px; font-weight: 600; }
      .ocgo-err { color: var(--dsw-alias-state-error-primary); font-size: 12px; white-space: pre-wrap; }
      .ocgo-hint { color: var(--dsw-alias-label-secondary); font-size: 12px; line-height: 1.6; }
      .ocgo-keyrow { display: flex; gap: 8px; align-items: center; }
      .ocgo-keyinput { flex: 1; min-width: 0; border: 1px solid var(--dsw-alias-border-l2); background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-label-primary); border-radius: 8px; padding: 6px 10px; font-size: 12px; }
      .ocgo-keyinput::placeholder { color: var(--dsw-alias-label-secondary); }
      .ocgo-msg { font-size: 11px; }
      .ocgo-msg-ok { color: var(--dsw-alias-state-success-primary); }
      .ocgo-msg-err { color: var(--dsw-alias-state-error-primary); }
    `;

    const BALL = 56;
    const WINDOWS = [
      { key: "rolling", name: "5 小时滚动窗口" },
      { key: "weekly", name: "本周（周一重置）" },
      { key: "monthly", name: "本月（账单周期）" },
    ];

    function statusInfo(st) {
      if (st === "ok") return { text: "正常", color: "var(--dsw-alias-state-success-primary)" };
      if (st === "rate-limited") return { text: "已达上限", color: "var(--dsw-alias-state-error-primary)" };
      return { text: String(st || "unknown"), color: "var(--dsw-alias-state-warn-primary)" };
    }

    function fmtTime(iso) {
      if (!iso) return "?";
      try { return new Date(iso).toLocaleString(); } catch (e) { return String(iso); }
    }

    function errText(e) {
      const m = e && e.message !== undefined ? e.message : e;
      if (typeof m === "string") return m;
      try { return JSON.stringify(m); } catch (err) { return String(m); }
    }

    function QuotaBall(props) {
      const [open, setOpen] = React.useState(false);
      const [pos, setPos] = React.useState(null);
      const [drag, setDrag] = React.useState(null);
      const [snap, setSnap] = React.useState(null);
      const [busy, setBusy] = React.useState(false);
      const [keyInput, setKeyInput] = React.useState("");
      const [keyMsg, setKeyMsg] = React.useState(null);
      const [saving, setSaving] = React.useState(false);
      const dragRef = React.useRef(null);

      const call = React.useCallback(async (method, ...args) => {
        await props.mountReady;
        const api = props.ctx.get("remote.ocgoUsage");
        if (!api) throw new Error("ocgoUsage remote is unavailable");
        const r = await api[method](...args);
        // RPC carrier wraps the business result as { ok, value }
        return r && typeof r === "object" && "value" in r ? r.value : r;
      }, [props.mountReady, props.ctx]);

      const load = React.useCallback(async () => {
        setBusy(true);
        try {
          const r = await call("usage");
          setSnap(r);
        } catch (e) {
          setSnap({ ok: false, error: errText(e), usage: null, keySource: null });
        } finally {
          setBusy(false);
        }
      }, [call]);

      React.useEffect(() => {
        load();
        const id = setInterval(() => { load().catch(() => {}); }, 60000);
        return () => clearInterval(id);
      }, [load]);

      const usage = snap && snap.usage;
      const rolling = usage && usage.rolling;
      const rpct = rolling && typeof rolling.percent === "number" ? rolling.percent : null;
      const ballLabel = rpct === null ? "OC" : String(Math.round(rpct)) + "%";
      const level = rpct === null ? "na" : (rpct >= 85 ? "danger" : (rpct >= 60 ? "warn" : "ok"));

      const clampX = (x) => Math.max(6, Math.min(window.innerWidth - BALL - 6, x));
      const clampY = (y) => Math.max(6, Math.min(window.innerHeight - BALL - 6, y));

      const onPointerDown = (e) => {
        const cur = pos || { x: window.innerWidth - BALL - 18, y: window.innerHeight - BALL - 18 };
        dragRef.current = { sx: e.clientX, sy: e.clientY, ox: cur.x, oy: cur.y, moved: false };
        setDrag(true);
        try { e.currentTarget.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
      };
      const onPointerMove = (e) => {
        const d = dragRef.current;
        if (!d) return;
        const dx = e.clientX - d.sx;
        const dy = e.clientY - d.sy;
        if (!d.moved && Math.hypot(dx, dy) > 4) d.moved = true;
        if (d.moved) setPos({ x: clampX(d.ox + dx), y: clampY(d.oy + dy) });
      };
      const onPointerUp = () => {
        const d = dragRef.current;
        dragRef.current = null;
        setDrag(false);
        if (d && !d.moved) setOpen((v) => !v);
      };

      const saveKey = async () => {
        const key = keyInput.trim();
        if (!key) { setKeyMsg({ ok: false, text: "请先粘贴 API key" }); return; }
        setSaving(true);
        setKeyMsg(null);
        try {
          const r = await call("setKey", key);
          if (r && r.ok) {
            setKeyInput("");
            setKeyMsg({ ok: true, text: "已保存并刷新" });
            setSnap(r);
          } else {
            setKeyMsg({ ok: false, text: "保存失败：" + ((r && r.error) || "未知错误") });
          }
        } catch (e) {
          setKeyMsg({ ok: false, text: "保存失败：" + errText(e) });
        } finally {
          setSaving(false);
        }
      };

      const clearKey = async () => {
        setSaving(true);
        setKeyMsg(null);
        try {
          const r = await call("clearKey");
          if (r && r.ok) {
            setKeyMsg({ ok: true, text: "已清除，改回自动读取 auth.json" });
            setSnap(r);
          } else {
            setKeyMsg({ ok: false, text: "清除失败：" + ((r && r.error) || "未知错误") });
          }
        } catch (e) {
          setKeyMsg({ ok: false, text: "清除失败：" + errText(e) });
        } finally {
          setSaving(false);
        }
      };

      const ballStyle = pos ? { left: pos.x, top: pos.y } : { right: 18, bottom: 18 };
      const err = snap && !snap.ok ? snap.error : null;
      const keySource = snap && snap.keySource;
      const fromCreds = typeof keySource === "string" && keySource.indexOf("凭据") !== -1;

      return React.createElement(React.Fragment, null,
        React.createElement("style", { dangerouslySetInnerHTML: { __html: CSS } }),
        React.createElement("button", {
          className: "ocgo-ball " + level + (drag ? " dragging" : ""),
          style: ballStyle,
          title: "OpenCode Go 额度：5小时窗口已用 " + (rpct === null ? "-" : rpct + "%") + "\n拖动可移动，点击查看详情",
          onPointerDown: onPointerDown,
          onPointerMove: onPointerMove,
          onPointerUp: onPointerUp,
        }, ballLabel),
        open ? React.createElement("div", { className: "ocgo-overlay-mask", onClick: () => setOpen(false) }) : null,
        open ? React.createElement("div", { className: "ocgo-overlay-panel" },
          React.createElement("div", { className: "ocgo-panel" },
            React.createElement("div", { className: "ocgo-head" },
              React.createElement("div", { className: "ocgo-title" }, "OpenCode Go 用量额度"),
              React.createElement("button", { className: "ocgo-btn", disabled: busy, onClick: () => load() }, busy ? "刷新中…" : "刷新"),
              React.createElement("button", { className: "ocgo-close", onClick: () => setOpen(false), title: "关闭" }, "✕"),
            ),
            React.createElement("div", { className: "ocgo-card" },
              React.createElement("div", { className: "ocgo-name", style: { marginBottom: 8 } }, "API Key"),
              React.createElement("div", { className: "ocgo-keyrow" },
                React.createElement("input", {
                  className: "ocgo-keyinput",
                  type: "password",
                  placeholder: "粘贴 sk- 开头的 OpenCode Go API key…",
                  value: keyInput,
                  onChange: (e) => setKeyInput(e.target.value),
                  onKeyDown: (e) => { if (e.key === "Enter") saveKey(); },
                }),
                React.createElement("button", { className: "ocgo-btn", disabled: saving, onClick: saveKey }, saving ? "保存中…" : "保存"),
                fromCreds ? React.createElement("button", { className: "ocgo-btn", disabled: saving, onClick: clearKey }, "清除") : null,
              ),
              React.createElement("div", { className: "ocgo-sub", style: { marginTop: 8 } },
                "当前 key：" + (keySource ? keySource : "读取中…"),
              ),
              keyMsg ? React.createElement("div", { className: "ocgo-msg " + (keyMsg.ok ? "ocgo-msg-ok" : "ocgo-msg-err"), style: { marginTop: 6 } }, keyMsg.text) : null,
            ),
            snap === null ? React.createElement("div", { className: "ocgo-sub" }, "加载中…") : null,
            snap && !usage && !err ? React.createElement("div", { className: "ocgo-sub" }, "暂无数据") : null,
            err ? React.createElement("div", { className: "ocgo-card" },
              React.createElement("div", { className: "ocgo-err" }, "获取失败：" + err),
              React.createElement("div", { className: "ocgo-hint", style: { marginTop: 8 } },
                "排查：确认已登录 OpenCode Go；key 可来自 DSH 凭据（面板里保存）或 ~/.local/share/opencode/auth.json。"),
            ) : null,
            usage ? WINDOWS.map((w) => {
              const item = usage[w.key];
              if (!item || typeof item !== "object") return null;
              const pct = typeof item.percent === "number" ? Math.max(0, Math.min(100, item.percent)) : 0;
              const si = statusInfo(item.status);
              const color = item.status === "rate-limited" ? si.color : (pct >= 85 ? "var(--dsw-alias-state-error-primary)" : (pct >= 60 ? "var(--dsw-alias-state-warn-primary)" : "var(--dsw-alias-brand-primary)"));
              const left = typeof item.percent === "number" ? Math.max(0, 100 - item.percent) : null;
              return React.createElement("div", { key: w.key, className: "ocgo-card" },
                React.createElement("div", { className: "ocgo-card-head" },
                  React.createElement("span", { className: "ocgo-name" }, w.name),
                  React.createElement("span", { className: "ocgo-percent" }, typeof item.percent === "number" ? item.percent + "% 已用" : "未知"),
                ),
                React.createElement("div", { className: "ocgo-track" },
                  React.createElement("div", { className: "ocgo-fill", style: { width: pct + "%", background: color } }),
                ),
                React.createElement("div", { className: "ocgo-meta" },
                  React.createElement("span", null, left === null ? "" : "剩余 " + left + "%"),
                  React.createElement("span", { className: "ocgo-badge", style: { color: si.color, border: "1px solid " + si.color } }, si.text),
                ),
                React.createElement("div", { className: "ocgo-meta" },
                  React.createElement("span", null, "重置于 " + fmtTime(item.resetsAt)),
                ),
              );
            }) : null,
            snap && snap.fetchedAt ? React.createElement("div", { className: "ocgo-sub" },
              "更新于 " + fmtTime(snap.fetchedAt) + (snap.keySource ? " · key 来源: " + snap.keySource : ""),
            ) : null,
          ),
        ) : null,
      );
    }

    function apply(ctx) {
      const mountReady = ctx.remote.$mount(TYPERT_REMOTE);
      ctx.slots.inject("shell.overlay", () => ctx.slots.register(
        { name: "shell.overlay", id: "ocgo-ball", order: 10 },
        () => React.createElement(QuotaBall, { ctx, mountReady }),
      ));
    }

    exports.apply = apply;
    exports.inject = inject;
    return module.exports;
  }
});
