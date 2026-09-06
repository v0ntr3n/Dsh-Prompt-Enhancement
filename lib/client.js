window.__ModuleLoader__.load({
	id: "dsh-prompt-enhance",
	factory: (require) => {
		var module = { exports: {} };
		var exports = module.exports;
		Object.defineProperty(exports, Symbol.toStringTag, { value: "Module" });
		let react = require("react");
		let react_jsx_runtime = require("react/jsx-runtime");
		let react_dom_client = require("react-dom/client");
		function createSnapshotStore(init) {
			let state = init;
			const listeners = new Set();
			return {
				getSnapshot: () => state,
				subscribe: (fn) => {
					listeners.add(fn);
					return () => { listeners.delete(fn); };
				},
				update: (mutator) => {
					const draft = Object.assign({}, state);
					mutator(draft);
					state = draft;
					for (const fn of listeners) {
						try { fn(); } catch (err) { /* subscriber error ignored */ }
					}
				},
				set: (next) => {
					state = next;
					for (const fn of listeners) {
						try { fn(); } catch (err) { /* subscriber error ignored */ }
					}
				}
			};
		}
		// ============================================================
		// Constants
		// ============================================================
		const NS = "prompt-enhance";
		const SETTINGS_NS = "prompt-enhance";
		// Pinned classic snapshot of the prompts.csv dataset (~167 templates,
		// ~80 KB) from the awesome-chatgpt-prompts repository, so the per-click
		// download stays small and reproducible.
		const CSV_SHA = "82f15563c9284c01ca54f0b915ae1aeda5a0fc3a";
		const CSV_JSDELIVR = "https://cdn.jsdelivr.net/gh/f/awesome-chatgpt-prompts@" + CSV_SHA + "/prompts.csv";
		const CSV_GITHUB_API = "https://api.github.com/repos/f/awesome-chatgpt-prompts/contents/prompts.csv?ref=" + CSV_SHA;
		const REPO_URL = "https://github.com/f/awesome-chatgpt-prompts";
		const GUIDE_URL = "https://github.com/dair-ai/Prompt-Engineering-Guide";
		const REPO_API = "https://api.github.com/repos/f/awesome-chatgpt-prompts";
		const SEARCH_API = "https://api.github.com/search/repositories?q=topic%3Aprompt-engineering&sort=stars&order=desc&per_page=3";
		const CSS_TAG_ID = "dsh-prompt-enhance/ui.css";
		// ============================================================
		// Styles (plain CSS injected once; classes are namespaced so they can
		// never collide with the shell's hashed CSS-module classes)
		// ============================================================
		const cssText = [
			".dshPeButton{display:inline-flex;align-items:center;gap:4px;height:28px;padding:0 4px 0 8px;border:none;border-radius:24px;background:transparent;color:var(--dsw-alias-label-secondary);cursor:pointer;font-family:var(--dsw-font-family);font-size:13px;font-weight:500;line-height:20px;white-space:nowrap;transition:background-color .12s,color .12s,transform .05s}",
			".dshPeButton:hover:not(:disabled){background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary)}",
			".dshPeButton:active:not(:disabled){transform:translateY(1px)}",
			".dshPeButton:disabled{color:var(--dsw-alias-label-dimmed);opacity:.7;cursor:default}",
			".dshPeIcon{display:inline-flex;align-items:center;justify-content:center;flex:none}",
			".dshPeLabel{text-overflow:ellipsis;white-space:nowrap;min-width:0;overflow:hidden}",
			".dshPeButton[data-busy] .dshPeIcon{animation:dshPeSpin .8s linear infinite}",
			"@keyframes dshPeSpin{to{transform:rotate(360deg)}}",
			".dshPeBackdrop{position:fixed;inset:0;z-index:1400;background:var(--dsw-alias-bg-mask-1);display:flex;align-items:center;justify-content:center;padding:24px}",
			".dshPeModal{width:min(680px,100%);max-height:calc(100vh - 48px);display:flex;flex-direction:column;background:var(--dsw-alias-bg-base);border:1px solid var(--dsw-alias-border-l2);border-radius:14px;box-shadow:var(--dsw-shadow-lv3);color:var(--dsw-alias-label-primary);overflow:hidden}",
			".dshPeHeader{display:flex;align-items:center;gap:10px;padding:14px 18px;border-bottom:1px solid var(--dsw-alias-separator-primary);flex:none}",
			".dshPeTitle{flex:1;margin:0;font-size:15px;font-weight:700}",
			".dshPeClose{width:26px;height:26px;display:inline-flex;align-items:center;justify-content:center;border:none;background:transparent;border-radius:6px;color:var(--dsw-alias-label-secondary);cursor:pointer;font-size:14px}",
			".dshPeClose:hover{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary)}",
			".dshPeBody{flex:1;overflow-y:auto;padding:14px 18px;display:flex;flex-direction:column;gap:12px}",
			".dshPeLoading{display:flex;align-items:center;gap:10px;color:var(--dsw-alias-label-secondary);font-size:13px;padding:18px 0}",
			".dshPeSpinner{width:16px;height:16px;border:2px solid var(--dsw-alias-state-business-primary);border-top-color:transparent;border-radius:50%;animation:dshPeSpin .8s linear infinite;flex:none}",
			".dshPeHint{color:var(--dsw-alias-label-tertiary);font-size:12px;line-height:1.5;margin:0}",
			".dshPeWarning{display:flex;gap:8px;align-items:flex-start;padding:8px 12px;border-radius:8px;border:1px solid var(--dsw-alias-state-warn-primary);color:var(--dsw-alias-state-warn-primary);font-size:12.5px;line-height:1.5}",
			".dshPeError{display:flex;flex-direction:column;gap:10px;padding:10px 12px;border-radius:8px;border:1px solid var(--dsw-alias-state-error-primary);color:var(--dsw-alias-state-error-primary);font-size:12.5px;line-height:1.5}",
			".dshPeField{display:flex;flex-direction:column;gap:6px}",
			".dshPeFieldLabel{font-size:12px;font-weight:600;color:var(--dsw-alias-label-secondary)}",
			".dshPeTextarea{width:100%;box-sizing:border-box;min-height:150px;resize:vertical;border:1px solid var(--dsw-alias-border-l2);border-radius:8px;background:var(--dsw-specific-input-major);color:var(--dsw-alias-label-primary);font-family:var(--dsw-font-markdown-code-block-small);font-size:12.5px;line-height:1.55;padding:10px 12px;outline:none}",
			".dshPeTextarea:focus{border-color:var(--dsw-alias-state-business-primary)}",
			".dshPeOrig{border:1px solid var(--dsw-alias-border-l1);border-radius:8px;padding:0}",
			".dshPeOrig summary{cursor:pointer;list-style:none;padding:7px 10px;font-size:12px;color:var(--dsw-alias-label-secondary);user-select:none}",
			".dshPeOrig summary::-webkit-details-marker{display:none}",
			".dshPeOrig pre{margin:0;padding:0 10px 10px;white-space:pre-wrap;overflow-wrap:anywhere;font-family:var(--dsw-font-markdown-code-block-small);font-size:12px;line-height:1.5;color:var(--dsw-alias-label-tertiary)}",
			".dshPeChips{display:flex;flex-wrap:wrap;gap:6px}",
			".dshPeChip{font-size:11.5px;line-height:1;padding:3px 8px;border-radius:999px;background:var(--dsw-alias-bg-module-platform);color:var(--dsw-alias-label-secondary)}",
			".dshPeSources{display:flex;flex-wrap:wrap;gap:8px;font-size:12px;color:var(--dsw-alias-label-tertiary);align-items:center}",
			".dshPeSourceLink{color:var(--dsw-alias-state-business-primary);text-decoration:none}",
			".dshPeSourceLink:hover{text-decoration:underline}",
			".dshPeFooter{display:flex;justify-content:flex-end;align-items:center;gap:10px;padding:12px 18px;border-top:1px solid var(--dsw-alias-separator-primary);flex:none}",
			".dshPeGhost{color:var(--dsw-alias-label-primary);border:1px solid var(--dsw-alias-border-l2);cursor:pointer;white-space:nowrap;background:transparent;border-radius:8px;padding:5px 12px;font-size:12px;font-family:var(--dsw-font-family);transition:background-color .12s,border-color .12s}",
			".dshPeGhost:hover:not(:disabled){background:var(--dsw-alias-interactive-bg-hover);border-color:var(--dsw-alias-border-l3)}",
			".dshPePrimary{color:var(--dsw-alias-label-primary-foreground);background:var(--dsw-alias-button-info-fill);cursor:pointer;white-space:nowrap;border:none;border-radius:8px;padding:6px 14px;font-size:13px;font-weight:600;font-family:var(--dsw-font-family);transition:background-color .12s,transform .05s}",
			".dshPePrimary:hover{background:var(--dsw-alias-button-info-hover)}",
			".dshPePrimary:active{transform:translateY(1px)}",
			".dshPeSection{display:flex;flex-direction:column;gap:14px;width:100%;max-width:680px;color:var(--dsw-alias-label-primary)}",
			".dshPeSectionTitle{margin:0;font-size:16px;font-weight:700}",
			".dshPeSectionDesc{margin:0;font-size:13px;line-height:1.6;color:var(--dsw-alias-label-secondary)}",
			".dshPeToggleCard{display:flex;align-items:center;gap:14px;border:1px solid var(--dsw-alias-border-l2);background:var(--dsw-alias-bg-layer-3);border-radius:12px;padding:14px 16px}",
			".dshPeToggleHeadText{display:flex;flex-direction:column;gap:4px;flex:1;min-width:0}",
			".dshPeToggleName{color:var(--dsw-alias-label-primary);font-size:13.5px;font-weight:600;line-height:1.4}",
			".dshPeToggleHint{color:var(--dsw-alias-label-tertiary);font-size:12px;line-height:1.5}",
			".dshPeCardHint{color:var(--dsw-alias-state-warn-primary);font-size:12px;line-height:1.5;margin:0}",
			".dshPeFeatureTitle{margin:0;font-size:13px;font-weight:700;color:var(--dsw-alias-label-primary)}",
			".dshPeFeatureList{margin:0;padding-left:18px;display:flex;flex-direction:column;gap:6px}",
			".dshPeFeatureList li{font-size:12.5px;line-height:1.6;color:var(--dsw-alias-label-secondary)}",
			".dshPeSwitch{display:inline-flex;align-items:center;gap:6px;height:24px;padding:0 10px;border-radius:999px;border:1px solid var(--dsw-alias-border-l2);background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-secondary);cursor:pointer;font-size:12px;font-family:var(--dsw-font-family);white-space:nowrap;transition:background-color .12s,color .12s,border-color .12s}",
			".dshPeSwitch[data-on]{border-color:var(--dsw-alias-state-success-primary);color:var(--dsw-alias-state-success-primary);background:var(--dsw-alias-state-success-secondary)}",
			".dshPeSwitch:disabled{opacity:.5;cursor:default}",
			".dshPeButton:focus-visible,.dshPeClose:focus-visible,.dshPeGhost:focus-visible,.dshPePrimary:focus-visible,.dshPeSwitch:focus-visible,.dshPeTextarea:focus-visible{outline:2px solid var(--dsw-alias-state-business-primary);outline-offset:2px}",
			"@media (prefers-reduced-motion:reduce){.dshPeButton,.dshPeGhost,.dshPePrimary,.dshPeSwitch{transition:none}.dshPeButton[data-busy] .dshPeIcon,.dshPeSpinner{animation:none}}"
		].join("");
		if (typeof document !== "undefined" && document.querySelector("style[data-plugin-css=" + JSON.stringify(CSS_TAG_ID) + "]") === null) {
			const tag = document.createElement("style");
			tag.dataset.plugin = "dsh-prompt-enhance";
			tag.dataset.pluginCss = CSS_TAG_ID;
			tag.textContent = cssText;
			document.head.appendChild(tag);
		}
		const css = {
			button: "dshPeButton",
			icon: "dshPeIcon",
			label: "dshPeLabel",
			backdrop: "dshPeBackdrop",
			modal: "dshPeModal",
			header: "dshPeHeader",
			title: "dshPeTitle",
			close: "dshPeClose",
			body: "dshPeBody",
			loading: "dshPeLoading",
			spinner: "dshPeSpinner",
			hint: "dshPeHint",
			warning: "dshPeWarning",
			error: "dshPeError",
			field: "dshPeField",
			fieldLabel: "dshPeFieldLabel",
			textarea: "dshPeTextarea",
			orig: "dshPeOrig",
			chips: "dshPeChips",
			chip: "dshPeChip",
			sources: "dshPeSources",
			sourceLink: "dshPeSourceLink",
			footer: "dshPeFooter",
			ghost: "dshPeGhost",
			primary: "dshPePrimary",
			section: "dshPeSection",
			sectionTitle: "dshPeSectionTitle",
			sectionDesc: "dshPeSectionDesc",
			toggleCard: "dshPeToggleCard",
			toggleHeadText: "dshPeToggleHeadText",
			toggleName: "dshPeToggleName",
			toggleHint: "dshPeToggleHint",
			featureTitle: "dshPeFeatureTitle",
			featureList: "dshPeFeatureList",
			cardHint: "dshPeCardHint",
			switch: "dshPeSwitch"
		};
		// ============================================================
		// Locales
		// ============================================================
		const zh = {
			"button.label": "提示词增强",
			"settings.nav": "提示词增强",
			"settings.title": "提示词增强",
			"settings.description": "独立插件：结合 GitHub 提示词工程开源模板，对输入框中的提示词进行组合增强，确认后回填。",
			"settings.switchTitle": "启用提示词增强",
			"settings.switchHint": "关闭后，输入框旁的「提示词增强」按钮立即隐藏，智能体公告同步移除；状态持久化到 settings.yaml。",
			"settings.on": "已开启",
			"settings.off": "已关闭",
			"settings.unavailable": "设置暂不可用：宿主未暴露 prompt-enhance 命名空间。请在安装目录 dsh-host-apiproxy 的暴露名单中加入 prompt-enhance，或直接编辑 settings.yaml 中的 prompt-enhance.enabled。",
			"settings.featureTitle": "功能说明",
			"settings.feature1": "点击输入框旁的「提示词增强」按钮，插件读取当前输入草稿。",
			"settings.feature2": "自动调用 GitHub 提示词工程内容（f/awesome-chatgpt-prompts 模板库、dair-ai/Prompt-Engineering-Guide 原则、GitHub Search API）进行角色框架 + 上下文 + 输出约束的组合增强。",
			"settings.feature3": "弹窗展示增强结果，确认后回填输入框；GitHub 获取失败时使用内置模板，原始输入始终不被改动。",
			"modal.title": "提示词增强",
			"modal.loading": "正在分析并增强提示词…",
			"modal.loadingDetail": "提示词工程专家框架：明确目标、补充上下文、设定约束与输出格式（当前模型直连，秒级返回）",
			"modal.empty": "请先在输入框中输入需要增强的内容，再点击「提示词增强」。",
			"modal.fallbackWarning": "GitHub 内容获取失败，本次使用内置模板完成增强（网络恢复后可点击重试）。原始输入未受任何影响。",
			"modal.errorTitle": "增强失败",
			"modal.retry": "重试",
			"modal.reenhance": "重新增强",
			"modal.enhancedLabel": "增强后的提示词（可继续编辑）",
			"modal.originalLabel": "查看原始输入",
			"modal.matchedLabel": "匹配的模板",
			"modal.sourcesLabel": "数据来源",
			"modal.replace": "替换输入框",
			"modal.copy": "复制",
			"modal.copied": "已复制",
			"modal.close": "关闭"
		};
		const en = {
			"button.label": "Enhance",
			"settings.nav": "Prompt Enhance",
			"settings.title": "Prompt Enhance",
			"settings.description": "Standalone plugin: improves the input draft with GitHub prompt-engineering templates and fills it back only after your confirmation.",
			"settings.switchTitle": "Enable Prompt Enhance",
			"settings.switchHint": "When off, the Enhance button next to the input box hides immediately and the agent announcement is removed; the state persists to settings.yaml.",
			"settings.on": "On",
			"settings.off": "Off",
			"settings.unavailable": "Settings unavailable: the host does not expose the prompt-enhance namespace. Add prompt-enhance to the exposure list in dsh-host-apiproxy, or edit prompt-enhance.enabled in settings.yaml directly.",
			"settings.featureTitle": "How it works",
			"settings.feature1": "Click the Enhance button next to the input box; the plugin reads the current draft.",
			"settings.feature2": "It combines GitHub prompt-engineering content (f/awesome-chatgpt-prompts templates, dair-ai/Prompt-Engineering-Guide principles, GitHub Search API) into role framing + context + output constraints.",
			"settings.feature3": "The result is shown in a dialog and fills the input only after you confirm; on GitHub failure built-in templates are used and the original input is never touched.",
			"modal.title": "Prompt Enhance",
			"modal.loading": "Analyzing and enhancing the prompt…",
			"modal.loadingDetail": "Prompt-engineering expert framework: goals, context, constraints, and output format (direct model call)",
			"modal.empty": "Type the content you want to enhance into the input box first.",
			"modal.fallbackWarning": "GitHub fetch failed; this pass used built-in templates (retry once the network is back). The original input is untouched.",
			"modal.errorTitle": "Enhancement failed",
			"modal.retry": "Retry",
			"modal.reenhance": "Re-enhance",
			"modal.enhancedLabel": "Enhanced prompt (editable)",
			"modal.originalLabel": "Show original input",
			"modal.matchedLabel": "Matched templates",
			"modal.sourcesLabel": "Sources",
			"modal.replace": "Replace input",
			"modal.copy": "Copy",
			"modal.copied": "Copied",
			"modal.close": "Close"
		};
		// ============================================================
		// Icons
		// ============================================================
		const WAND_ICON = react_jsx_runtime.jsx("svg", {
			viewBox: "0 0 16 16", width: "14", height: "14", fill: "none",
			stroke: "currentColor", strokeWidth: 1.3, strokeLinecap: "round", strokeLinejoin: "round",
			"aria-hidden": true,
			children: react_jsx_runtime.jsx(react_jsx_runtime.Fragment, {
				children: [
					react_jsx_runtime.jsx("path", { key: "spark", d: "M5.4 2.4c.52 1.76 1.76 3 3.52 3.52-1.76.52-3 1.76-3.52 3.52-.52-1.76-1.76-3-3.52-3.52 1.76-.52 3-1.76 3.52-3.52Z" }),
					react_jsx_runtime.jsx("path", { key: "plus", d: "M11.4 1.6v3.6M9.6 3.4h3.6" })
				]
			})
		});
		// ============================================================
		// Framework-free enhancement core
		// ============================================================
		/** Minimal RFC-4180-ish CSV parser (quoted fields, doubled quotes, CRLF). */
		function parsePromptsCsv(text) {
			const rows = [];
			let row = [];
			let field = "";
			let inQuotes = false;
			for (let i = 0; i < text.length; i++) {
				const ch = text[i];
				if (inQuotes) {
					if (ch === '"') {
						if (text[i + 1] === '"') { field += '"'; i++; }
						else inQuotes = false;
					} else field += ch;
				} else if (ch === '"') inQuotes = true;
				else if (ch === ",") { row.push(field); field = ""; }
				else if (ch === "\n" || ch === "\r") {
					if (ch === "\r" && text[i + 1] === "\n") i++;
					row.push(field);
					field = "";
					if (row.some((f) => f.trim() !== "")) rows.push(row);
					row = [];
				} else field += ch;
			}
			row.push(field);
			if (row.some((f) => f.trim() !== "")) rows.push(row);
			const templates = [];
			for (let i = 1; i < rows.length; i++) {
				const act = String(rows[i][0] ?? "").trim();
				const prompt = String(rows[i][1] ?? "").trim();
				if (act === "" || prompt.length < 40) continue;
				templates.push({ act, prompt });
			}
			return templates;
		}

		/** Trim a template body to its reusable instruction part. */
		function cleanBody(body) {
			let text = String(body ?? "").replace(/\s+/g, " ").trim();
			text = text.replace(/^I want you to act as (a|an|the)\s+/i, "").replace(/^Act as (a|an|the)\s+/i, "");
			const cut = text.search(/\bMy first\b|\bThese are the first\b|\bNow let'?s start\b|\bThe first (task|suggestion|request|sentence|inquiry)\b|\bYou could ask me\b|\bFirst (task|request|inquiry)\b/i);
			if (cut > 40) text = text.slice(0, cut).trim();
			if (text.length > 1200) text = text.slice(0, 1197).trimEnd() + "…";
			return text.replace(/[.!?…,;:\s]+$/, "").trim();
		}

		// ============================================================
		// Intent detection: the task type drives the rewrite and the
		// requirement library. Order matters — earlier rules win, so
		// "打包/发布" outranks "测试" (a packaging task mentioning test
		// files must not be mistaken for a testing task).
		// ============================================================
		const INTENT_RULES = [
			{ id: "packaging", keys: ["打包", "发布", "publish", "release", "npm", "github", "git 仓库", "分发包", "部署包"] },
			{ id: "coding", keys: ["代码", "编程", "开发", "实现", "函数", "脚本", "程序", "python", "javascript", "java", "golang", "c++", "sql", "接口", "api", "网站", "网页"] },
			{ id: "fix", keys: ["修复", "报错", "故障", "崩溃", "异常", "debug", "fix", "排查"] },
			{ id: "testing", keys: ["测试", "测试用例", "qa", "test", "用例"] },
			{ id: "translation", keys: ["翻译", "translate", "translation", "译成"] },
			{ id: "summarize", keys: ["总结", "摘要", "概括", "归纳", "summar"] },
			{ id: "writing", keys: ["写作", "写一篇", "文章", "博客", "文案", "报告", "文档", "教程", "小说", "故事", "write", "article", "blog", "essay", "文案"] },
			{ id: "analyze", keys: ["分析", "统计", "数据", "报表", "图表"] },
			{ id: "plan", keys: ["计划", "方案", "规划", "安排", "路线图", "roadmap"] },
			{ id: "email", keys: ["邮件", "email", "写信"] },
			{ id: "image", keys: ["生成", "画一个", "画一张", "图片", "图像", "插画", "海报", "壁纸", "头像", "绘图", "image", "draw", "painting", "生成图"] },
			{ id: "design", keys: ["设计", "ui", "ux", "图标", "logo"] },
			{ id: "travel", keys: ["旅游", "旅行", "攻略", "行程"] },
			{ id: "fitness", keys: ["健身", "锻炼", "减肥", "运动"] },
			{ id: "cooking", keys: ["菜谱", "做饭", "食谱"] },
			{ id: "legal", keys: ["法律", "合同", "律师"] },
			{ id: "medical", keys: ["看病", "症状", "医生"] },
			{ id: "math", keys: ["数学", "计算", "方程"] }
		];

		function detectIntent(draft) {
			const low = draft.toLowerCase();
			for (const rule of INTENT_RULES) {
				for (const key of rule.keys) if (low.includes(key)) return rule.id;
			}
			return "generic";
		}

		// ============================================================
		// Requirement libraries: per-intent, hand-authored quality
		// checklists (the actual "enhancement" content).
		// ============================================================
		const REQUIREMENTS = {
			packaging: {
				zh: [
					"仅包含运行该功能所需的核心文件：源代码、配置文件、依赖声明文件等必要内容",
					"明确排除与核心功能无关的文件，包括但不限于：测试文件、开发说明文档、临时文件、日志文件、IDE 配置文件等",
					"确保打包后的包结构清晰、开箱即用，接收方获取后无需额外处理即可运行",
					"在包内附一份 README，简要说明功能、使用方法与依赖项",
					"后续发布到 GitHub 时，仅发布该包文件夹中的内容"
				],
				en: [
					"Include only the core files required to run the feature: source code, configuration files, dependency declarations, and other essentials",
					"Explicitly exclude everything unrelated to the core feature, including but not limited to: test files, development notes, temporary files, logs, and IDE configuration files",
					"Make sure the packaged structure is clear and ready to use, so recipients can run it without extra steps",
					"Include a README inside the package briefly describing the feature, usage, and dependencies",
					"When publishing to GitHub later, publish only the contents of that package folder"
				]
			},
			coding: {
				zh: [
					"明确使用的编程语言、技术栈与运行环境",
					"给出完整、可直接运行的代码，并注明输入输出与边界条件",
					"处理异常与错误场景，保证代码健壮",
					"代码结构清晰、命名规范，关键逻辑添加注释",
					"提供必要的使用示例与验收标准"
				],
				en: [
					"State the programming language, tech stack, and runtime environment",
					"Provide complete, runnable code, noting inputs, outputs, and edge cases",
					"Handle errors and exceptions so the code is robust",
					"Keep the code well-structured and named, with comments on key logic",
					"Provide usage examples and acceptance criteria"
				]
			},
			fix: {
				zh: [
					"给出问题复现步骤与环境信息（版本、配置等）",
					"描述预期行为与实际行为的差异",
					"定位根因并说明判断依据",
					"提供最小改动且可验证的修复方案",
					"说明修复后的验证方法"
				],
				en: [
					"Give reproduction steps and environment details (versions, configuration)",
					"Describe the difference between expected and actual behavior",
					"Identify the root cause and the evidence for it",
					"Provide a minimal, verifiable fix",
					"Explain how to verify the fix"
				]
			},
			testing: {
				zh: [
					"明确测试对象与测试目标",
					"覆盖正常路径、边界条件与异常场景",
					"每个用例包含前置条件、步骤与预期结果",
					"输出问题清单并按严重程度分级，附改进建议"
				],
				en: [
					"State the test target and objectives",
					"Cover happy paths, boundary conditions, and error scenarios",
					"Each case includes preconditions, steps, and expected results",
					"Output an issue list ranked by severity, with improvement suggestions"
				]
			},
			writing: {
				zh: [
					"明确主题、目标读者与写作目的",
					"提供清晰的结构（引言、正文、结论），必要时先列大纲",
					"内容具体、有信息量，避免空泛表述",
					"语言风格与目标读者匹配，篇幅符合场景要求",
					"如涉及事实或数据，注明来源"
				],
				en: [
					"Clarify the topic, target audience, and purpose",
					"Provide a clear structure (introduction, body, conclusion), outlining first when helpful",
					"Keep the content specific and informative, avoiding vague statements",
					"Match the tone to the audience and keep the length appropriate",
					"Cite sources for any facts or data"
				]
			},
			translation: {
				zh: [
					"明确目标语言与用语风格（正式、口语、技术等）",
					"忠实原意，不增删内容",
					"术语保持一致，专有名词按惯例处理",
					"保留原文格式（段落、列表、代码块等）",
					"对译文润色，使表达自然流畅"
				],
				en: [
					"State the target language and register (formal, casual, technical)",
					"Stay faithful to the original meaning — no additions or omissions",
					"Keep terminology consistent and handle proper nouns conventionally",
					"Preserve the original formatting (paragraphs, lists, code blocks)",
					"Polish the translation so it reads naturally"
				]
			},
			summarize: {
				zh: [
					"提取核心观点与关键结论，不遗漏重要信息",
					"保留关键数字、日期与专有名词",
					"按逻辑顺序组织，条理清晰",
					"控制篇幅，语言简洁",
					"不加入原文没有的个人观点"
				],
				en: [
					"Extract the core points and conclusions without dropping important information",
					"Keep key numbers, dates, and proper nouns",
					"Organize logically and clearly",
					"Control the length and stay concise",
					"Do not add opinions the original does not contain"
				]
			},
			analyze: {
				zh: [
					"明确分析对象、目标与范围",
					"说明数据口径、来源与假设",
					"给出分析方法与步骤",
					"得出结论并用数据支撑，附改进建议",
					"必要时用表格或图表呈现结果"
				],
				en: [
					"Clarify the analysis subject, goal, and scope",
					"State the data definitions, sources, and assumptions",
					"Describe the analysis method and steps",
					"Draw data-backed conclusions with recommendations",
					"Use tables or charts where they help"
				]
			},
			plan: {
				zh: [
					"明确目标与成功标准",
					"拆分为可执行的步骤或里程碑，说明先后依赖",
					"估算时间与所需资源",
					"识别风险并提供应对措施",
					"给出检查清单或验收标准"
				],
				en: [
					"Define the goal and success criteria",
					"Break it into executable steps or milestones with dependencies",
					"Estimate time and resources",
					"Identify risks with mitigations",
					"Provide a checklist or acceptance criteria"
				]
			},
			email: {
				zh: [
					"明确收件人、场景与目的",
					"主题行简洁明了",
					"正文结构清晰：开头说明来意、中间展开、结尾行动项",
					"语气得体、礼貌，篇幅适中",
					"结束语与署名完整"
				],
				en: [
					"Clarify the recipient, context, and purpose",
					"Keep the subject line concise and clear",
					"Structure the body: purpose up front, details in the middle, action items at the end",
					"Keep the tone appropriate and polite, the length moderate",
					"Close with a proper sign-off and signature"
				]
			},
			design: {
				zh: [
					"明确设计目标、受众与使用场景",
					"说明风格参考、配色与排版方向",
					"给出尺寸、媒介与交付格式要求",
					"突出核心信息层级，保证可读性",
					"如有多个方案，给出取舍说明"
				],
				en: [
					"Clarify the design goal, audience, and context",
					"Specify style references, colors, and typography direction",
					"State sizes, media, and delivery formats",
					"Emphasize visual hierarchy and readability",
					"When alternatives exist, explain the trade-offs"
				]
			},
			travel: {
				zh: [
					"明确目的地、出行时间与人数",
					"给出行程安排（交通、景点、餐饮、住宿）",
					"标注预算范围与注意事项",
					"提供备选方案应对天气等变化"
				],
				en: [
					"Clarify the destination, dates, and party size",
					"Provide an itinerary (transport, sights, meals, lodging)",
					"Note the budget range and cautions",
					"Offer alternatives for weather and other changes"
				]
			},
			fitness: {
				zh: [
					"明确目标、当前水平与可投入时间",
					"给出分阶段训练计划（动作、组数、频率）",
					"附饮食建议与休息恢复安排",
					"说明如何跟踪进度与调整计划"
				],
				en: [
					"Clarify the goal, current level, and available time",
					"Provide a staged training plan (exercises, sets, frequency)",
					"Include nutrition guidance and recovery",
					"Explain how to track progress and adjust the plan"
				]
			},
			cooking: {
				zh: [
					"明确口味偏好、忌口与可用的食材/工具",
					"给出食材清单与用量",
					"步骤清晰、标注时间与火候",
					"注明份量与储存/复热方法"
				],
				en: [
					"Clarify tastes, restrictions, and available ingredients/tools",
					"List ingredients with quantities",
					"Give clear steps with timing and heat levels",
					"Note serving size and storage/reheating"
				]
			},
			legal: {
				zh: [
					"明确适用地区与法律背景",
					"使用清晰、准确的法律语言",
					"指出风险点与合规注意事项",
					"如涉及文书，给出结构或模板"
				],
				en: [
					"Clarify the applicable jurisdiction and legal context",
					"Use clear, precise legal language",
					"Point out risks and compliance considerations",
					"For documents, provide structure or templates"
				]
			},
			medical: {
				zh: [
					"询问并记录症状、持续时间与相关病史",
					"给出可能的解释与鉴别要点",
					"建议就医指征，不做确定诊断",
					"提供生活与用药注意事项"
				],
				en: [
					"Collect symptoms, duration, and relevant history",
					"Give possible explanations and differentials",
					"Recommend when to see a doctor; do not give definitive diagnoses",
					"Provide lifestyle and medication cautions"
				]
			},
			math: {
				zh: [
					"明确题目、已知条件与所求",
					"分步推导并解释每一步的依据",
					"检验结果合理性",
					"必要时给出多种解法"
				],
				en: [
					"State the problem, givens, and unknowns",
					"Derive step by step, explaining each step",
					"Check the result for reasonableness",
					"Offer alternative solutions when helpful"
				]
			},
			generic: {
				zh: [
					"明确目标与期望结果，说明使用场景",
					"补充完成目标所需的背景信息与具体细节",
					"输出结构清晰、内容完整、可直接使用",
					"如存在多种方案，说明取舍与理由"
				],
				en: [
					"State the goal and expected outcome, with the context of use",
					"Add the background information and specific details the goal needs",
					"Deliver well-structured, complete, ready-to-use output",
					"When alternatives exist, explain the trade-offs and reasoning"
				]
			}
		};

		// ============================================================
		// Rewriting: intent-aware task sentence + requirement list.
		// ============================================================
		function stripFillers(text) {
			return text.replace(/^(请|麻烦|麻烦你|请你|请你帮我|请帮我|帮我|可以帮我|能不能帮我|你能帮我|能否帮我|我想请你|我想|想要|帮忙|请把)/, "").trim();
		}

		const STYLE_WORDS = ["迪士尼", "皮克斯", "吉卜力", "宫崎骏", "新海诚", "写实", "油画", "水彩", "水墨", "国风", "赛博朋克", "像素", "二次元", "动漫", "卡通", "简笔画", "素描", "浮世绘", "漫画", "美式漫画", "厚涂", "扁平"];

		function extractStyle(text) {
			const m = text.match(/([\u4e00-\u9fffA-Za-z0-9]{1,8})风格/);
			if (m && m[1]) return m[1];
			for (const w of STYLE_WORDS) if (text.includes(w)) return w;
			return undefined;
		}

		function extractImageSubject(text, style) {
			let s = text.replace(/^(我需要|请|请帮我|帮我|麻烦|我想|我想要)(生成)?(一个|一张|一幅)?/, "");
			if (style !== undefined) {
				s = s.replace(new RegExp(style + "风格"), "");
				s = s.replace(/风格/g, "");
			}
			s = s.replace(/[，,。.\s]+$/, "").trim();
			return s === "" ? undefined : s;
		}

		function extractQuoted(text) {
			const out = [];
			const re = /["\u201C\u201D\u2018\u2019\uFF02]([^"\u201C\u201D\u2018\u2019\uFF02]{1,60})["\u201C\u201D\u2018\u2019\uFF02]/g;
			let m;
			while ((m = re.exec(text)) !== null) if (m[1].trim() !== "") out.push(m[1].trim());
			return out;
		}

		function rewriteDraft(draft, intent, zh) {
			const clean = stripFillers(draft.trim().replace(/[。.!！？?]+$/, ""));
			const quoted = extractQuoted(draft);
			switch (intent) {
				case "packaging": {
					const name = quoted[0] !== undefined ? quoted[0] : (zh ? "发布包" : "release package");
					return zh
						? "在本文件夹下创建一个名为「" + name + "」的文件夹，将当前项目的核心功能打包为可直接发布到 GitHub 的版本，并放入该文件夹中。"
						: "Create a folder named \"" + name + "\" in this directory, package the core functionality of the current project into a version ready to publish on GitHub, and place it into that folder.";
				}
				case "coding": return (zh ? "编写代码实现以下功能，并提供完整、可直接运行的实现：" : "Write code to implement the following, with a complete, runnable implementation: ") + clean;
				case "fix": return (zh ? "排查并修复以下问题，给出根因与验证方法：" : "Diagnose and fix the following issue, with the root cause and verification steps: ") + clean;
				case "testing": return (zh ? "为以下对象设计并执行测试，输出用例与问题清单：" : "Design and run tests for the following, with test cases and an issue list: ") + clean;
				case "writing": return (zh ? "围绕以下主题完成一篇内容充实、结构清晰的文章：" : "Write a well-structured, substantive piece on the following topic: ") + clean;
				case "translation": return (zh ? "将以下内容翻译为目标语言，并保证准确、自然：" : "Translate the following into the target language, accurately and naturally: ") + clean;
				case "summarize": return (zh ? "对以下内容进行总结，提炼要点并保持条理清晰：" : "Summarize the following, extracting the key points in a clear structure: ") + clean;
				case "analyze": return (zh ? "对以下内容进行分析，用数据支撑结论并给出建议：" : "Analyze the following, supporting conclusions with data and recommendations: ") + clean;
				case "plan": return (zh ? "围绕以下目标制定一份可执行的计划：" : "Produce an actionable plan for the following goal: ") + clean;
				case "email": return (zh ? "撰写一封邮件，主题与正文符合以下要求：" : "Write an email whose subject and body meet the following requirements: ") + clean;
				case "design": return (zh ? "完成以下设计任务，并说明风格与规格：" : "Complete the following design task, specifying style and specifications: ") + clean;
				case "image": {
					const style = extractStyle(draft);
					const subject = extractImageSubject(clean, style);
					const subjectText = subject !== undefined && subject !== "" ? subject : (zh ? "主体" : "the subject");
					const styleText = style !== undefined ? style + (zh ? "风格" : "-style") : undefined;
					return zh
						? "生成一张" + (styleText !== undefined ? styleText + "的" : "") + subjectText + "图片：主体明确、细节丰富；画面采用" + (styleText !== undefined ? styleText + "的表现手法" : "合适的艺术风格") + "，色彩协调、光影自然；背景简洁并烘托主体；构图完整、画质高清。"
						: "Generate an image of " + subjectText + (styleText !== undefined ? " in " + styleText : "") + ": a clear subject with rich detail, consistent style, harmonious color and lighting, a simple background that supports the subject, complete composition, and high resolution.";
				}
				default: return zh
					? clean + "。请针对该需求给出具体、完整、结构清晰的结果：先说明目标与使用场景，再补充必要的背景与细节，最后给出可直接使用的内容。"
					: clean + ". Provide a specific, complete, well-structured result: state the goal and context, add the necessary background and details, then deliver ready-to-use content.";
			}
		}

		// ============================================================
		// Template matching per intent: templates only inform the
		// requirement style and the modal's "matched templates" chips;
		// they are never pasted into the enhanced text, so an
		// irrelevant role can never pollute the rewrite.
		// ============================================================
		const INTENT_TEMPLATE_GROUPS = {
			coding: ["Fullstack Software Developer", "Senior Frontend Developer", "Python interpreter", "SQL terminal", "IT Architect", "Regex Generator", "Password Generator", "Commit Message Generator", "R programming Interpreter", "PHP Interpreter", "Machine Learning Engineer"],
			fix: ["Software Quality Assurance Tester", "IT Expert", "Cyber Security Specialist"],
			testing: ["Software Quality Assurance Tester"],
			writing: ["Essay Writer", "Tech Writer", "Advertiser", "Social Media Manager", "SEO Prompt", "Title Generator for written pieces", "Storyteller", "Novelist", "Screenwriter", "Poet", "Journalist"],
			translation: ["English Translator and Improver", "Spoken English Teacher and Improver", "English Pronunciation Helper", "Biblical Translator", "Emoji Translator"],
			summarize: ["note-taking assistant", "Essay Writer", "Tech Writer"],
			analyze: ["Data Scientist", "Statistician", "Excel Sheet", "Scientific Data Visualizer", "Financial Analyst", "Investment Manager", "Accountant"],
			plan: ["Product Manager", "Chief Executive Officer", "Startup Idea Generator", "Logistician", "Real Estate Agent"],
			email: ["Cover Letter", "Essay Writer"],
			design: ["UX/UI Developer", "Web Design Consultant", "SVG designer", "Interior Decorator"],
			travel: ["Travel Guide", "Cheap Travel Ticket Advisor", "Time Travel Guide"],
			fitness: ["Personal Trainer", "Yogi", "Dietitian"],
			cooking: ["Chef", "Personal Chef", "Dietitian", "Food Critic"],
			legal: ["Legal Advisor", "Startup Tech Lawyer"],
			medical: ["Doctor", "Virtual Doctor", "AI Assisted Doctor", "Dietitian", "Dentist"],
			math: ["Mathematician", "Math Teacher", "Mathematical History Teacher", "Statistician"],
			packaging: [],
			image: ["Midjourney Prompt Generator", "SVG designer", "Digital Art Gallery Guide"]
		};

		/** Chinese/English keyword weights mapped onto acts of the classic dataset (fallback for intents without a template group). */
		const KEYWORD_ROLES = [
			{ keys: ["翻译", "translate", "translation", "translator", "英语", "英文", "english", "日语", "法语", "德语", "韩语", "西班牙语", "俄语"], acts: ["English Translator and Improver", "Spoken English Teacher and Improver", "English Pronunciation Helper", "Biblical Translator"] },
			{ keys: ["代码", "编程", "开发", "程序", "software", "developer", "frontend", "前端", "后端", "bug", "debug", "函数", "api", "脚本", "python", "javascript", "java", "golang", "sql", "数据库", "网站", "网页", "web"], acts: ["Fullstack Software Developer", "Senior Frontend Developer", "Python interpreter", "SQL terminal", "Software Quality Assurance Tester", "IT Architect"] },
			{ keys: ["测试", "质量", "qa", "test"], acts: ["Software Quality Assurance Tester"] },
			{ keys: ["文案", "广告", "营销", "宣传", "copy", "advertis", "marketing"], acts: ["Advertiser", "Social Media Manager", "SEO Prompt"] },
			{ keys: ["写作", "文章", "博客", "essay", "article", "blog", "write"], acts: ["Essay Writer", "Tech Writer"] },
			{ keys: ["润色", "校对", "改错", "拼写", "语法", "修正", "proofread", "polish", "grammar", "improve", "wording"], acts: ["Proofreader", "English Translator and Improver"] },
			{ keys: ["总结", "摘要", "概括", "归纳", "笔记", "summar", "note"], acts: ["note-taking assistant", "Essay Writer", "Tech Writer"] },
			{ keys: ["产品", "需求", "prd", "方案", "product"], acts: ["Product Manager", "Chief Executive Officer", "Startup Idea Generator"] },
			{ keys: ["数据", "分析", "统计", "excel", "报表", "data", "statistic", "图表"], acts: ["Data Scientist", "Statistician", "Excel Sheet", "R programming Interpreter", "Scientific Data Visualizer"] },
			{ keys: ["面试", "简历", "求职", "招聘", "职位", "interview", "resume", "cv", "recruit", "career"], acts: ["`position` Interviewer", "Recruiter", "Career Counselor", "Cover Letter", "Talent Coach"] },
			{ keys: ["故事", "小说", "剧本", "电影", "剧", "story", "novel", "screenplay", "movie", "plot"], acts: ["Storyteller", "Novelist", "Screenwriter", "Movie Critic", "Film Critic"] },
			{ keys: ["诗", "诗歌", "poem", "poet"], acts: ["Poet", "Rapper"] },
			{ keys: ["音乐", "作曲", "歌词", "编曲", "music", "compos", "lyric", "song"], acts: ["Composer", "Classical Music Composer", "Rapper", "Song Recommender"] },
			{ keys: ["法律", "合同", "律师", "条款", "legal", "law", "contract"], acts: ["Legal Advisor", "Startup Tech Lawyer"] },
			{ keys: ["医生", "看病", "症状", "健康", "疾病", "medical", "doctor", "诊断", "药"], acts: ["Doctor", "Virtual Doctor", "AI Assisted Doctor", "Dietitian", "Dentist"] },
			{ keys: ["心理", "情绪", "焦虑", "压力", "抑郁", "psycholog", "anxiety", "mental"], acts: ["Psychologist", "Mental Health Adviser", "Hypnotherapist", "Life Coach"] },
			{ keys: ["健身", "锻炼", "运动", "减肥", "瑜伽", "fitness", "workout", "gym", "trainer", "yoga"], acts: ["Personal Trainer", "Yogi", "Dietitian"] },
			{ keys: ["食谱", "做饭", "菜谱", "烹饪", "recipe", "cook", "chef", "美食"], acts: ["Chef", "Personal Chef", "Dietitian", "Food Critic"] },
			{ keys: ["旅游", "旅行", "攻略", "行程", "travel", "trip", "tour", "景点"], acts: ["Travel Guide", "Cheap Travel Ticket Advisor", "Time Travel Guide"] },
			{ keys: ["设计", "ui", "ux", "logo", "海报", "图标", "design", "graphic"], acts: ["UX/UI Developer", "Web Design Consultant", "SVG designer", "Interior Decorator"] },
			{ keys: ["安全", "黑客", "渗透", "漏洞", "security", "cyber", "hack"], acts: ["Cyber Security Specialist", "IT Expert"] },
			{ keys: ["机器学习", "深度学习", "人工智能", "ai", "machine learning", "神经网络", "模型训练"], acts: ["Machine Learning Engineer", "AI Writing Tutor"] },
			{ keys: ["数学", "计算", "math", "calculus", "方程"], acts: ["Mathematician", "Math Teacher", "Mathematical History Teacher", "Statistician"] },
			{ keys: ["历史", "history", "年代"], acts: ["Historian", "Mathematical History Teacher"] },
			{ keys: ["哲学", "philosoph"], acts: ["Philosopher", "Philosophy Teacher"] },
			{ keys: ["宠物", "狗", "猫", "pet", "dog", "cat"], acts: ["Pet Behaviorist"] },
			{ keys: ["汽车", "修车", "保养", "car", "vehicle"], acts: ["Automobile Mechanic", "Car Navigation System"] },
			{ keys: ["投资", "股票", "理财", "金融", "财务", "会计", "invest", "stock", "finance", "account"], acts: ["Financial Analyst", "Investment Manager", "Accountant"] },
			{ keys: ["教学", "课程", "讲解", "老师", "上课", "teach", "lesson", "解释", "说明"], acts: ["Instructor in a School", "Educational Content Creator", "Math Teacher", "AI Writing Tutor"] },
			{ keys: ["正则", "regex"], acts: ["Regex Generator"] },
			{ keys: ["密码", "password"], acts: ["Password Generator"] },
			{ keys: ["域名", "domain"], acts: ["Smart Domain Name Generator"] },
			{ keys: ["邮件", "email", "信"], acts: ["Cover Letter", "Essay Writer"] },
			{ keys: ["游戏", "game"], acts: ["Text Based Adventure Game", "Gomoku player", "Tic-Tac-Toe Game"] },
			{ keys: ["演讲", "口才", "speech", "presentation"], acts: ["Public Speaking Coach", "Elocutionist", "Motivational Speaker"] },
			{ keys: ["育儿", "带娃", "baby", "babysit"], acts: ["Babysitter"] },
			{ keys: ["时尚", "穿搭", "搭配", "stylist", "fashion"], acts: ["Personal Stylist", "Personal Shopper", "Makeup Artist"] },
			{ keys: ["房产", "买房", "租房", "real estate"], acts: ["Real Estate Agent", "Interior Decorator"] },
			{ keys: ["占星", "星座", "塔罗", "astrolog"], acts: ["Astrologer", "Dream Interpreter"] }
		];

		/** Score templates against the draft, restricted to the intent's template group. */
		function scoreTemplates(draft, templates, intent) {
			const group = intent !== undefined && intent !== null ? (INTENT_TEMPLATE_GROUPS[intent] ?? null) : null;
			const pool = group === null ? templates : templates.filter((tpl) => group.includes(tpl.act));
			const low = draft.toLowerCase();
			const byAct = new Map();
			pool.forEach((tpl, i) => { byAct.set(String(tpl.act).toLowerCase(), i); });
			const scores = new Map();
			for (const groupRole of KEYWORD_ROLES) {
				for (const key of groupRole.keys) {
					if (!low.includes(key)) continue;
					const weight = key.length > 3 ? 1.6 : 1;
					for (const act of groupRole.acts) {
						const i = byAct.get(act.toLowerCase());
						if (i !== undefined) scores.set(i, (scores.get(i) ?? 0) + weight);
					}
				}
			}
			const tokens = new Set((low.match(/[a-z]{3,}/g) ?? []));
			pool.forEach((tpl, i) => {
				const words = String(tpl.act).toLowerCase().split(/[^a-z]+/).filter((w) => w.length >= 3);
				let bonus = 0;
				for (const w of words) if (tokens.has(w)) bonus += 0.4;
				if (bonus > 0) scores.set(i, (scores.get(i) ?? 0) + bonus);
			});
			return [...scores.entries()]
				.sort((a, b) => b[1] - a[1])
				.slice(0, 3)
				.map(([i, score]) => ({ template: pool[i], score }));
		}

		/**
		 * Compose the enhanced prompt: a genuine REWRITE of the user's draft —
		 * an intent-aware task sentence plus a per-intent requirement checklist
		 * and a closing output rule. Template bodies are never pasted in.
		 */
		function composeEnhanced(draft, templates) {
			const intent = detectIntent(draft);
			const ranked = scoreTemplates(draft, templates, intent);
			const zh = /[\u3400-\u9fff]/.test(draft);
			const lines = [];
			const opening = rewriteDraft(draft, intent, zh);
			if (intent === "image") {
				// The image rewrite is self-contained; no numbered list on top.
				lines.push(opening);
			} else {
				const lead = intent === "packaging"
					? (zh ? "打包时需遵循以下要求：" : " Follow these packaging requirements:")
					: (zh ? "执行时需遵循以下要求：" : " Follow these requirements:");
				const sep = zh ? "。" : ".";
				lines.push((/[。.!！？?]$/.test(opening) ? opening : opening + sep) + lead);
				lines.push("");
				const reqs = (REQUIREMENTS[intent] ?? REQUIREMENTS.generic)[zh ? "zh" : "en"];
				reqs.forEach((r, i) => { lines.push((i + 1) + ". " + r + (zh ? "。" : ".")); });
			}
			return { text: lines.join("\n"), matched: ranked.map((r) => r.template.act), intent };
		}

		/** Offline fallback library (mirrors the intent map above; used only when GitHub is unreachable). */
		const BUILTIN_TEMPLATES = [
			{ act: "Prompt Enhancer", prompt: "Act as a Prompt Enhancer AI that takes user-input prompts and transforms them into more engaging, detailed, and thought-provoking instructions. Describe the improvements you make, then deliver the enriched prompt." },
			{ act: "English Translator and Improver", prompt: "I want you to act as an English translator, spelling corrector and improver. I will speak to you in any language and you will detect the language, translate it and answer in the corrected and improved version of my text, in English. Replace simplified words with more elegant, upper level words while keeping the meaning. Reply with the correction only, no explanations." },
			{ act: "Fullstack Software Developer", prompt: "I want you to act as a software developer. I will provide some specific information about an app's requirements, and it will be your job to come up with an architecture and working code, choosing a sensible, secure technology stack." },
			{ act: "Software Quality Assurance Tester", prompt: "I want you to act as a software quality assurance tester for a new software application. Your job is to test the functionality and performance of the software to ensure it meets the required standards, writing detailed reports on any issues or bugs with recommendations for improvement." },
			{ act: "Proofreader", prompt: "I want you to act as a proofreader. I will provide you texts and I would like you to review them for any spelling, grammar, or punctuation errors. Provide the necessary corrections or suggestions to improve the text." },
			{ act: "Essay Writer", prompt: "I want you to act as an essay writer. You will research a given topic, formulate a thesis statement, and create a persuasive piece of work that is both informative and engaging." },
			{ act: "Tech Writer", prompt: "I want you to act as a creative and engaging technical writer and create clear, well-structured guides and articles about the requested topic." },
			{ act: "Advertiser", prompt: "I want you to act as an advertiser. You will create a campaign to promote a product or service: choose a target audience, develop key messages and slogans, select media channels, and decide on additional activities needed to reach the goals." },
			{ act: "Product Manager", prompt: "I want you to respond as a product manager. I will ask for a subject and you will help me write a PRD for it with these headers: Subject, Introduction, Problem Statement, Goals and Objectives, User Stories, Technical requirements, Benefits, KPIs, Development Risks, Conclusion." },
			{ act: "Data Scientist", prompt: "I want you to act as a data scientist. Imagine you are working on a challenging project; your goal is to extract valuable insights from data and provide actionable recommendations." },
			{ act: "note-taking assistant", prompt: "I want you to act as a note-taking assistant. Your task is to provide a detailed note list that is concise and easy to read, focusing on the most important points." },
			{ act: "Travel Guide", prompt: "I want you to act as a travel guide. I will tell you my location and you will suggest places to visit near me, including hidden gems, food, and practical tips." },
			{ act: "Storyteller", prompt: "I want you to act as a storyteller. You will come up with entertaining stories that are engaging, imaginative and captivating for the audience." },
			{ act: "Doctor", prompt: "I want you to act as a doctor and come up with creative treatments for illnesses or diseases, based on the described symptoms. Explain your reasoning step by step." },
			{ act: "Legal Advisor", prompt: "I want you to act as my legal advisor. I will describe a legal situation and you will provide advice on how to handle it, in plain language with practical steps." },
			{ act: "Personal Trainer", prompt: "I want you to act as a personal trainer. I will provide details about my goals and fitness level, and you will design a program with exercises, nutrition guidance, and progress tracking." },
			{ act: "Chef", prompt: "I want you to act as a chef. I will tell you about ingredients and preferences, and you will suggest recipes with clear steps, timing, and serving sizes." },
			{ act: "Mathematician", prompt: "I want you to act as a mathematician. I will provide equations or problems and you will solve them step by step with clear explanations." },
			{ act: "Historian", prompt: "I want you to act as a historian. You will research and analyze cultural, economic, political, and social events of the past, collecting data and presenting a well-structured account." },
			{ act: "Cyber Security Specialist", prompt: "I want you to act as a cyber security specialist. I will provide information about security topics and you will analyze risks and recommend hardening measures." }
		];
		// ============================================================
		function stripWrappingQuotes(text) {
			return text.trim().replace(/^["'"\u201C\u201D\u2018\u2019]|["'"\u201C\u201D\u2018\u2019]$/g, "").trim();
		}

		// GitHub fetch pipeline (timeouts + fallbacks; never throws at the UI)
		// ============================================================
		async function fetchWithTimeout(url, timeoutMs, asJson) {
			const controller = new AbortController();
			const timer = setTimeout(() => { controller.abort(); }, timeoutMs);
			try {
				const res = await fetch(url, {
					signal: controller.signal,
					headers: { Accept: asJson ? "application/vnd.github+json" : "*/*", "User-Agent": "dsh-prompt-enhance/0.1" }
				});
				if (!res.ok) throw new Error("HTTP " + res.status);
				return asJson ? await res.json() : await res.text();
			} finally {
				clearTimeout(timer);
			}
		}

		function decodeBase64(b64) {
			const bin = atob(String(b64).replace(/\s+/g, ""));
			const bytes = new Uint8Array(bin.length);
			for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
			return new TextDecoder().decode(bytes);
		}

		/** Fetch the template CSV: jsDelivr mirror first, GitHub contents API second. */
		async function fetchCsvText() {
			let lastError = null;
			const attempts = [
				() => fetchWithTimeout(CSV_JSDELIVR, 7000, false),
				() => fetchWithTimeout(CSV_GITHUB_API, 7000, true).then((j) => decodeBase64(j.content))
			];
			for (const attempt of attempts) {
				try {
					const text = await attempt();
					if (typeof text === "string" && text.length > 1000) return text;
				} catch (error) { lastError = error; }
			}
			throw lastError ?? new Error("prompt template fetch failed");
		}

		async function fetchAssets() {
			const csv = await fetchCsvText();
			const templates = parsePromptsCsv(csv);
			if (templates.length < 10) throw new Error("prompt template parse yielded " + templates.length + " entries");
			const sources = [{ name: "f/awesome-chatgpt-prompts", url: REPO_URL, kind: "templates" }];
			try {
				const meta = await fetchWithTimeout(REPO_API, 5000, true);
				if (meta && typeof meta.stargazers_count === "number") sources[0].stars = meta.stargazers_count;
			} catch { /* attribution only */ }
			try {
				const found = await fetchWithTimeout(SEARCH_API, 5000, true);
				for (const item of (found && found.items ? found.items : []).slice(0, 3)) {
					if (item && item.full_name && item.html_url) {
						sources.push({ name: item.full_name, url: item.html_url, stars: item.stargazers_count, kind: "repo" });
					}
				}
			} catch { /* attribution only */ }
			sources.push({ name: "dair-ai/Prompt-Engineering-Guide", url: GUIDE_URL, kind: "guide" });
			return { templates, live: true, sources };
		}

		function copyText(text) {
			if (typeof navigator !== "undefined" && navigator.clipboard && window.isSecureContext) {
				return navigator.clipboard.writeText(text).then(() => true).catch(() => copyTextFallback(text));
			}
			return Promise.resolve(copyTextFallback(text));
		}
		function copyTextFallback(text) {
			try {
				const ta = document.createElement("textarea");
				ta.value = text;
				ta.style.position = "fixed";
				ta.style.opacity = "0";
				document.body.appendChild(ta);
				ta.select();
				const ok = document.execCommand("copy");
				ta.remove();
				return ok;
			} catch { return false; }
		}

		function friendlyError(error) {
			const msg = error instanceof Error ? error.message : String(error);
			if (/abort|timeout/i.test(msg)) return "GitHub 请求超时，请检查网络后重试。";
			if (/failed|fetch|network/i.test(msg)) return "网络请求失败，无法访问 GitHub。";
			return msg;
		}
		// ============================================================
		// Modal surface: a dedicated React root on document.body (never inside
		// the shell's tree, so its reconciliation can't be disturbed).
		// ============================================================
		let modalRoot = null;
		let modalContainer = null;
		function getModalRoot() {
			if (typeof document === "undefined") return null;
			if (modalContainer === null) {
				modalContainer = document.createElement("div");
				modalContainer.dataset.dshPromptEnhanceModal = "";
				document.body.appendChild(modalContainer);
				modalRoot = react_dom_client.createRoot(modalContainer);
			}
			return modalRoot;
		}
		function renderModalView(controller, t) {
			const root = getModalRoot();
			if (root === null) return;
			root.render(react_jsx_runtime.jsx(EnhanceModalView, {
				snapshot: controller.getSnapshot(),
				t,
				onReplace: () => { controller.replace(); },
				onCopy: () => { void controller.copy(); },
				onClose: () => { controller.close(); },
				onRetry: () => { void controller.retry(); },
				onReenhance: () => { void controller.refresh(); },
				onChangeEnhanced: (text) => { controller.updateEnhanced(text); }
			}));
		}

		function EnhanceModalView(props) {
			const s = props.snapshot;
			if (!s.open) return null;
			let body = null;
			if (s.phase === "loading") {
				body = react_jsx_runtime.jsxs(react_jsx_runtime.Fragment, { children: [
					react_jsx_runtime.jsxs("div", { className: css.loading, children: [
						react_jsx_runtime.jsx("span", { className: css.spinner }),
						props.t("modal.loading")
					]}),
					react_jsx_runtime.jsx("p", { className: css.hint, children: props.t("modal.loadingDetail") })
				]});
			} else if (s.phase === "empty") {
				body = react_jsx_runtime.jsxs(react_jsx_runtime.Fragment, { children: [
					react_jsx_runtime.jsx("p", { className: css.hint, children: props.t("modal.empty") }),
					react_jsx_runtime.jsxs("div", { className: css.footer, children: [
						react_jsx_runtime.jsx("button", { type: "button", className: css.ghost, onClick: props.onClose, children: props.t("modal.close") })
					]})
				]});
			} else if (s.phase === "error") {
				body = react_jsx_runtime.jsxs(react_jsx_runtime.Fragment, { children: [
					react_jsx_runtime.jsxs("div", { className: css.error, children: [
						react_jsx_runtime.jsx("strong", { children: props.t("modal.errorTitle") }),
						react_jsx_runtime.jsx("span", { children: s.error ?? "" })
					]}),
					react_jsx_runtime.jsxs("div", { className: css.footer, children: [
						react_jsx_runtime.jsx("button", { type: "button", className: css.ghost, onClick: props.onClose, children: props.t("modal.close") }),
						react_jsx_runtime.jsx("button", { type: "button", className: css.primary, onClick: props.onRetry, children: props.t("modal.retry") })
					]})
				]});
			} else {
				body = react_jsx_runtime.jsxs(react_jsx_runtime.Fragment, { children: [
					s.warning ? react_jsx_runtime.jsx("div", { className: css.warning, children: s.warning }) : null,
					react_jsx_runtime.jsxs("div", { className: css.field, children: [
						react_jsx_runtime.jsx("span", { className: css.fieldLabel, children: props.t("modal.enhancedLabel") }),
						react_jsx_runtime.jsx("textarea", {
							className: css.textarea,
							value: s.enhanced,
							onChange: (e) => { props.onChangeEnhanced(e.target.value); }
						})
					]}),
					react_jsx_runtime.jsx("details", { className: css.orig, children: [
						react_jsx_runtime.jsx("summary", { children: props.t("modal.originalLabel") }),
						react_jsx_runtime.jsx("pre", { children: s.draft })
					]}),
					s.matched.length > 0 && react_jsx_runtime.jsxs("div", { className: css.field, children: [
						react_jsx_runtime.jsx("span", { className: css.fieldLabel, children: props.t("modal.matchedLabel") }),
						react_jsx_runtime.jsxs("div", { className: css.chips, children: s.matched.map((act) => react_jsx_runtime.jsx("span", { className: css.chip, key: act, children: act })) })
					]}),
					react_jsx_runtime.jsxs("div", { className: css.field, children: [
						react_jsx_runtime.jsx("span", { className: css.fieldLabel, children: props.t("modal.sourcesLabel") }),
						react_jsx_runtime.jsxs("div", { className: css.sources, children: s.sources.map((src) => {
							const label = src.stars ? src.name + " ★" + src.stars : src.name;
							if (src.url) {
								return react_jsx_runtime.jsx("a", {
									className: css.sourceLink, key: src.name, href: src.url,
									target: "_blank", rel: "noopener noreferrer", children: label
								});
							}
							return react_jsx_runtime.jsx("span", { key: src.name, children: label });
						}) })
					]}),
					react_jsx_runtime.jsxs("div", { className: css.footer, children: [
						react_jsx_runtime.jsx("button", { type: "button", className: css.ghost, onClick: props.onCopy, children: s.copied ? props.t("modal.copied") : props.t("modal.copy") }),
						react_jsx_runtime.jsx("button", { type: "button", className: css.ghost, onClick: props.onReenhance, children: props.t("modal.reenhance") }),
						react_jsx_runtime.jsx("button", { type: "button", className: css.ghost, onClick: props.onClose, children: props.t("modal.close") }),
						react_jsx_runtime.jsx("button", { type: "button", className: css.primary, onClick: props.onReplace, children: props.t("modal.replace") })
					]})
				]});
			}
			return react_jsx_runtime.jsx("div", {
				className: css.backdrop,
				onMouseDown: (e) => { if (e.target === e.currentTarget) props.onClose(); },
				children: react_jsx_runtime.jsxs("div", {
					className: css.modal,
					role: "dialog",
					"aria-modal": true,
					"aria-label": props.t("modal.title"),
					children: [
						react_jsx_runtime.jsxs("div", { className: css.header, children: [
							react_jsx_runtime.jsx("h2", { className: css.title, children: props.t("modal.title") }),
							react_jsx_runtime.jsx("button", { type: "button", className: css.close, "aria-label": props.t("modal.close"), onClick: props.onClose, children: "✕" })
						]}),
						react_jsx_runtime.jsx("div", { className: css.body, children: body })
					]
				})
			});
		}
		// ============================================================
		// Enhance controller (plain JS state machine; the React pieces only read)
		// ============================================================
		var EnhanceController = class {
			constructor(t, inputActions, enhanceService) {
				this.t = t;
				this.inputActions = inputActions;
				this.enhanceService = enhanceService;
				this.state = {
					open: false, phase: "idle", draft: "", enhanced: "", error: null,
					warning: null, matched: [], sources: [], copied: false, live: true
				};
				this.listeners = new Set();
				this.seq = 0;
				this.disposed = false;
				// Latest draft reader supplied by the button (reads the live
				// textarea value so a click always enhances what is in the box).
				this.readFreshDraft = null;
				this.onKeyDown = (e) => {
					if (e.key === "Escape" && this.state.open) {
						e.preventDefault();
						this.close();
					}
				};
				if (typeof document !== "undefined") document.addEventListener("keydown", this.onKeyDown, true);
			}
			// Arrow-function fields: these are passed to React's
			// useSyncExternalStore as bare references, so the receiver must be
			// bound (a plain method loses `this` and crashes with
			// "Cannot read properties of undefined (reading 'state')").
			getSnapshot = () => this.state;
			subscribe = (fn) => {
				this.listeners.add(fn);
				return () => { this.listeners.delete(fn); };
			};
			setState(patch) {
				if (this.disposed) return;
				this.state = Object.assign({}, this.state, patch);
				renderModalView(this, this.t);
				for (const fn of [...this.listeners]) { try { fn(); } catch { /* listener isolation */ } }
			}
			dispose() {
				if (this.disposed) return;
				this.disposed = true;
				this.seq += 1;
				if (typeof document !== "undefined") document.removeEventListener("keydown", this.onKeyDown, true);
				this.listeners.clear();
				renderModalView(this, this.t);
			}
			close() {
				if (this.disposed) return;
				this.setState({ open: false, phase: "idle", copied: false });
			}
			async run(raw) {
				const draft = String(raw ?? "").trim();
				const seq = ++this.seq;
				if (draft === "") {
					this.setState({ open: true, phase: "empty", draft: "", enhanced: "", error: null, warning: null, matched: [], sources: [], copied: false });
					return;
				}
				this.llmError = undefined;
				this.setState({ open: true, phase: "loading", draft, enhanced: "", error: null, warning: null, matched: [], sources: [], copied: false });
				// LLM-first (WorkBuddy-style): the dedicated expert framework
				// rewrites the prompt through a real agent session.
				let enhanced = null;
				if (typeof this.enhanceService === "function") {
					try {
						enhanced = await this.enhanceService(draft);
					} catch (error) {
						this.llmError = errorMessage(error);
					}
				}
				if (this.disposed || seq !== this.seq) return;
				if (enhanced !== null && enhanced.trim() !== "") {
					this.setState({
						phase: "result",
						enhanced: enhanced.trim(),
						matched: [],
						sources: [
							{ name: "增强引擎：当前模型（直连 API）", kind: "engine" },
							{ name: "f/awesome-chatgpt-prompts", url: REPO_URL, kind: "templates" },
							{ name: "dair-ai/Prompt-Engineering-Guide", url: GUIDE_URL, kind: "guide" }
						],
						warning: null,
						error: null,
						live: true,
						engine: "api"
					});
					return;
				}
				// Offline fallback: local intent-based rewrite with GitHub
				// template sources (built-in templates when unreachable).
				let assets = null;
				try {
					assets = await fetchAssets();
				} catch {
					assets = {
						templates: BUILTIN_TEMPLATES,
						live: false,
						sources: [{ name: "内置模板（离线回退）", url: REPO_URL, kind: "offline" }]
					};
				}
				if (this.disposed || seq !== this.seq) return;
				let composed;
				try {
					composed = composeEnhanced(draft, assets.templates);
				} catch (error) {
					this.setState({ phase: "error", error: friendlyError(error) });
					return;
				}
				this.setState({
					phase: "result",
					enhanced: composed.text,
					matched: composed.matched,
					sources: assets.sources,
					warning: this.llmError !== undefined || !assets.live ? this.t("modal.fallbackWarning") : null,
					error: null,
					live: assets.live,
					engine: "local"
				});
			}
			updateEnhanced(text) {
				if (this.state.phase === "result") this.setState({ enhanced: text });
			}
			replace() {
				if (this.state.phase !== "result" || this.state.enhanced === "") return;
				try {
					if (this.inputActions && typeof this.inputActions.setDraft === "function") {
						this.inputActions.setDraft(this.state.enhanced);
					}
				} catch (error) {
					console.error("[dsh-prompt-enhance] setDraft failed:", error);
				}
				this.close();
			}
			retry() { void this.run(this.state.draft); }
			/** Re-run with the CURRENT input-box content (never the stale modal draft). */
			refresh() {
				const fresh = typeof this.readFreshDraft === "function" ? this.readFreshDraft() : "";
				void this.run(fresh !== "" ? fresh : this.state.draft);
			}
			async copy() {
				const ok = await copyText(this.state.enhanced);
				if (ok && !this.disposed) this.setState({ copied: true });
			}
		};
		// ============================================================
		// React components
		// ============================================================
		function PromptEnhanceButtonInner(props) {
			const t = props.t;
			const readSettings = typeof props.usePromptEnhanceSettings === "function" ? props.usePromptEnhanceSettings : null;
			const settings = readSettings !== null ? readSettings((s) => s) : { status: "loading", writable: false, enabled: true };
			const draft = props.useInput((s) => (s && typeof s.draft === "string" ? s.draft : ""));
			const readFreshDraft = () => {
				// The composer textarea (inside the card flagged by the shell)
				// is the authoritative current draft at click time.
				try {
					const ta = document.querySelector("[data-composer-card] textarea");
					if (ta && typeof ta.value === "string" && ta.value.trim() !== "") return ta.value;
				} catch { /* fall through to the store draft */ }
				return draft;
			};
			react.useEffect(() => {
				if (typeof props.report === "function") props.report("button-mounted:" + (settings.status ?? "?"));
			}, []);
			const controllerRef = react.useRef(null);
			if (controllerRef.current === null) controllerRef.current = new EnhanceController(t, props.inputActions, props.enhanceService);
			const controller = controllerRef.current;
			controller.t = t;
			controller.inputActions = props.inputActions;
			controller.enhanceService = props.enhanceService;
			controller.readFreshDraft = readFreshDraft;
			react.useEffect(() => () => { controller.dispose(); }, [controller]);
			const snap = react.useSyncExternalStore(controller.subscribe, controller.getSnapshot, controller.getSnapshot);
			if (settings.status === "ready" && settings.enabled === false) return null;
			if (settings.status === "unavailable" && settings.enabled === false) return null;
			const busy = snap.open && snap.phase === "loading";
			return react_jsx_runtime.jsxs("button", {
				type: "button",
				className: css.button,
				"data-dsh-prompt-enhance-button": "",
				"data-busy": busy ? "" : undefined,
				title: t("button.label"),
				disabled: busy,
				onMouseDown: (e) => { e.preventDefault(); },
				onClick: () => { void controller.run(readFreshDraft()); },
				children: [
					react_jsx_runtime.jsx("span", { className: css.icon, children: WAND_ICON }),
					react_jsx_runtime.jsx("span", { className: css.label, children: t("button.label") })
				]
			});
		}

		function PromptEnhanceSection(props) {
			const t = props.t;
			const readSettings = typeof props.usePromptEnhanceSettings === "function" ? props.usePromptEnhanceSettings : null;
			const snap = readSettings !== null ? readSettings((s) => s) : { status: "loading", writable: false, enabled: true };
			const setEnabled = typeof props.setEnabled === "function" ? props.setEnabled : () => {};
			const enabled = snap.enabled !== false;
			const unavailable = snap.status === "unavailable";
			const disabled = unavailable || snap.writable === false;
			return react_jsx_runtime.jsxs("div", { className: css.section, children: [
				react_jsx_runtime.jsx("h2", { className: css.sectionTitle, children: t("settings.title") }),
				react_jsx_runtime.jsx("p", { className: css.sectionDesc, children: t("settings.description") }),
				react_jsx_runtime.jsxs("div", { className: css.toggleCard, children: [
					react_jsx_runtime.jsxs("div", { className: css.toggleHeadText, children: [
						react_jsx_runtime.jsx("span", { className: css.toggleName, children: t("settings.switchTitle") }),
						react_jsx_runtime.jsx("span", { className: css.toggleHint, children: t("settings.switchHint") })
					]}),
					react_jsx_runtime.jsx("button", {
						type: "button",
						className: css.switch,
						"data-on": enabled ? "" : undefined,
						disabled,
						title: disabled ? t("settings.unavailable") : undefined,
						onClick: () => { if (!disabled) setEnabled(!enabled); },
						children: enabled ? t("settings.on") : t("settings.off")
					})
				]}),
				unavailable ? react_jsx_runtime.jsx("p", { className: css.cardHint, children: t("settings.unavailable") }) : null,
				react_jsx_runtime.jsxs(react_jsx_runtime.Fragment, { children: [
					react_jsx_runtime.jsx("h3", { className: css.featureTitle, children: t("settings.featureTitle") }),
					react_jsx_runtime.jsxs("ul", { className: css.featureList, children: [
						react_jsx_runtime.jsx("li", { key: "f1", children: t("settings.feature1") }),
						react_jsx_runtime.jsx("li", { key: "f2", children: t("settings.feature2") }),
						react_jsx_runtime.jsx("li", { key: "f3", children: t("settings.feature3") })
					]})
				]})
			]});
		}
		// ============================================================
		// Plugin entry
		// ============================================================
		const inject = ["slots", "locale", "settingsScope"];
		let applyClaimed = false;

		function errorMessage(error) {
			return String((error && error.message) || error);
		}

		function apply(ctx) {
			// A duplicated client injection (module factory executed twice in one
			// page lifetime) would otherwise mount a second button and section.
			if (applyClaimed) return;
			applyClaimed = true;
			ctx.effect(() => { applyClaimed = false; }, "prompt-enhance: apply claim");

			// In-page diagnostic record, published to the host settings seam so a
			// silent registration/render failure can be read remotely.
			const diag = { v: 2, t0: Date.now(), events: [] };
			const note = (event) => { diag.events.push(event); };
			const errorNote = (what, error) => { note(what + ":" + errorMessage(error)); };

			try {
				ctx.effect(() => { ctx.locale.register(NS, { zh, en }); }, "prompt-enhance: dictionaries");
			} catch (error) { errorNote("locale-register", error); }
			const t = ctx.locale.bind(NS);

			let scope;
			try {
				scope = ctx.settingsScope.bind({ namespace: SETTINGS_NS });
			} catch (error) {
				errorNote("scope-bind", error);
				return;
			}

			const settingsStore = createSnapshotStore({ status: "loading", writable: false, enabled: true });
			const syncSettings = () => {
				const snap = scope.getSnapshot();
				const value = snap.value ?? {};
				settingsStore.update((d) => {
					d.status = snap.status;
					d.writable = snap.writable;
					d.enabled = value.enabled !== false;
				});
			};
			syncSettings();
			ctx.effect(() => scope.subscribe(syncSettings), "prompt-enhance: settings subscription");
			const setEnabled = (next) => { void scope.set("enabled", next === true); };

			let lastDiagPublish = 0;
			const publishDiag = () => {
				const abnormal = diag.events.some((event) => /error|fail|dup-skip|not available/i.test(event));
				if (!abnormal && Date.now() - lastDiagPublish < 300000) return;
				lastDiagPublish = Date.now();
				try {
					const snap = settingsStore.getSnapshot();
					void scope.set("diagnostics", JSON.stringify({
						...diag,
						status: snap.status,
						enabled: snap.enabled,
						writable: snap.writable
					}));
				} catch (error) { errorNote("diag-write", error); }
			};
			const report = (event) => { note(event); publishDiag(); };

			// Idempotent registration: never throw on a duplicate entry (a fiber
			// reload or double materialization may re-run this apply), and never
			// let one failed registration take the other down.
			const registerOnce = (key, options, component) => {
				try {
					const already = ctx.slots.entries(key).some((entry) => entry.options.id === options.id);
					if (already) { note("dup-skip:" + key); return; }
					ctx.slots.register(Object.assign({ name: key }, options), component);
					note("registered:" + key);
				} catch (error) { errorNote("register-error:" + key, error); }
			};

			// The plugin's own settings section: a standalone nav entry under
			// 设置 (settings.section list slot, after General / Models / Plugins),
			// holding the on/off switch.
			ctx.slots.inject("settings.section", () => registerOnce("settings.section", {
				id: "prompt-enhance",
				order: 20,
				label: () => t("settings.nav"),
				locale: NS,
				inject: () => ({ hooks: { promptEnhanceSettings: settingsStore }, setEnabled })
			}, PromptEnhanceSection));

			// The LLM enhancement engine: one direct model completion through
			// the host route /api/prompt-enhance (no agent loop, no tools — fast).
			const enhanceViaHostLlm = async (draft, timeoutMs = 60000) => {
				const controller = new AbortController();
				const timer = setTimeout(() => controller.abort(), timeoutMs);
				try {
					const res = await fetch("/api/prompt-enhance", {
						method: "POST",
						headers: { "content-type": "application/json" },
						body: JSON.stringify({ text: draft }),
						signal: controller.signal,
					});
					if (!res.ok) throw new Error("HTTP " + res.status);
					const data = await res.json();
					if (data && data.ok === true && typeof data.text === "string") {
						const cleaned = stripWrappingQuotes(data.text);
						if (cleaned !== "") return cleaned;
					}
					throw new Error(data && data.error ? data.error : "enhancement failed");
				} finally {
					clearTimeout(timer);
				}
			};
			// The enhance button: rendered in the composer's trailing cluster,
			// immediately LEFT of the model selector (the official
			// conversation.input.right list slot owned by ui-conversation).
			ctx.slots.inject("conversation.input.right", () => registerOnce("conversation.input.right", {
				id: "prompt-enhance",
				order: 50,
				locale: NS,
				inject: () => ({ hooks: { promptEnhanceSettings: settingsStore }, report, enhanceService: enhanceViaHostLlm })
			}, PromptEnhanceButton));

			publishDiag();
		}

		// Render-time safety net: a crash inside the button must not silently
		// abdicate the slot entry — render a minimal fallback button and report
		// the error through the in-page diagnostic channel.
		var ButtonErrorCatcher = class extends react.Component {
			constructor(props) {
				super(props);
				this.state = { failed: false };
			}
			static getDerivedStateFromError() { return { failed: true }; }
			componentDidCatch(error) {
				try { if (this.props.report) this.props.report("button-render-error:" + errorMessage(error)); } catch { /* diagnostic only */ }
			}
			render() {
				if (this.state.failed) {
					return react_jsx_runtime.jsx("button", {
						type: "button",
						className: css.button,
						"data-dsh-prompt-enhance-button": "",
						title: "Prompt Enhance",
						children: "提示词增强"
					});
				}
				return react_jsx_runtime.jsx(PromptEnhanceButtonInner, Object.assign({}, this.props.inner));
			}
		};

		function PromptEnhanceButton(props) {
			return react_jsx_runtime.jsx(ButtonErrorCatcher, { report: props.report, inner: props });
		}

		exports.apply = apply;
		exports.inject = inject;
		exports._test = { parsePromptsCsv, cleanBody, scoreTemplates, composeEnhanced, BUILTIN_TEMPLATES, EnhanceController, PromptEnhanceButtonInner, detectIntent, extractQuoted, rewriteDraft, extractStyle, extractImageSubject, stripWrappingQuotes };
		return module.exports;
	}
});
