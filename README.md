# dsh-prompt-enhancement

[English](./README.md) | [简体中文](./README.zh-CN.md)

A standalone **Prompt Enhancement** plugin for the DeepSeek Harness (DSH) Web GUI: adds an intuitive button at the bottom row of the composer toolbar (immediately to the left of the model selector). Clicking it uses an **expert prompt engineering framework** to rewrite and expand your current draft into a clearer, more effective prompt. A confirmation modal lets you inspect, edit, or replace the input draft. The host side features a fast direct-model completion endpoint (sub-second response) with a robust offline local fallback.

> A standalone DSH web plugin: a Prompt-Enhance button next to the model selector that rewrites and
> expands the current input draft through a prompt-engineering expert framework, with a confirmation dialog,
> a fast direct-model engine, an offline fallback, and its own on/off switch in Settings.

## Core Features

- **Composer Toolbar Button**: Registered in the official `conversation.input.right` slot (directly left of the model selector). Seamlessly integrates with the composer, utilizing shell `--dsw-*` design tokens matching surrounding controls (permissions, model selector) in typography and height.
- **Real LLM Rewriting (Fast Engine)**: Registers a host-side loopback HTTP route `/api/prompt-enhance` that performs a **direct single-turn completion** with the currently active model (no agent loops, no tool calling overhead, sub-second latency). The system prompt adopts the proven prompt-engineering expert framework: clarifies objectives, enriches context, specifies constraints and output formats, strictly matches the input language, keeps length within ~800 characters, and outputs only the enhanced prompt without commentary.
- **Offline Fallback**: When the model or network is unavailable, automatically falls back to a local intent rewrite engine (covering 17 intent categories: packaging/deployment, translation, summarization, bug fixing, testing, programming, writing, text-to-image, analysis, planning, email, design, etc.). On demand, it fetches community prompt-engineering resources (templates from `f/awesome-chatgpt-prompts`, `dair-ai/Prompt-Engineering-Guide`, and the GitHub Search API) for reference display. If GitHub is also unreachable, built-in offline templates are used seamlessly.
- **Confirmation-First Interaction**: Enhanced results are displayed in a clean modal where you can continue refining the text. Options include **Copy**, **Re-enhance**, **Close**, and **Replace Draft**. "Replace Draft" safely updates the composer without automatically submitting; "Re-enhance" always reads the latest real-time text from the composer.
- **Dedicated Settings Section**: Registers an independent "Prompt Enhance" section under Settings with a master toggle switch. Disabling immediately hides the composer button and agent guidance announcement, with state persisted in `settings.yaml`.
- **Self-Diagnostics**: Automatically records slot registration status, mounting events, and render anomalies into the `prompt-enhance.diagnostics` settings field (only on anomalies or throttled every 5 minutes) for frictionless troubleshooting.

## Installation

```bash
# 1. Link this directory into the web profile (equivalent to pnpm add link:<this-dir> and bundle registration)
dsh plugin --profile web add link:$(pwd)

# 2. (One-time) Allow the Web Settings UI to read and write this plugin's settings switch:
#    In your dsh installation directory, open @deepseek-ai/dsh-host-apiproxy/lib/index.js,
#    add "prompt-enhance" to the WEB_SETTINGS_NAMESPACES array, then restart dsh.
#    If skipped, the switch UI will display as unavailable; you can instead edit
#    ~/.dsh/settings.yaml directly: prompt-enhance.enabled: true / false.
```

After refreshing the Web GUI:
- A "✨ Prompt Enhance" (✨ 提示词增强) button appears in the composer toolbar.
- A dedicated "Prompt Enhance" section appears in the Settings navigation sidebar.

## Usage Guide

1. Type your initial draft in the composer and click the **✨ Prompt Enhance** button.
2. The modal displays "Analyzing and enhancing prompt...", and the active model returns the rewritten prompt within seconds.
3. Review and edit the prompt directly inside the modal. If you modified the composer draft in the background, click **Re-enhance** to re-run with the latest draft.
4. Click **Replace Draft** to insert the enhanced prompt into the composer (never auto-submits), or click **Copy** / **Close** to leave the draft unchanged.
5. Toggle the feature on or off at any time under **Settings → Prompt Enhance**.

## Directory Structure

```
cordis.patch.yml      Patch composition: registers the ui-prompt-enhance row (Node host + browser client)
lib/index.js          Host entry: agent prompt guidance, settings namespace, /api/prompt-enhance fast LLM route
lib/client.js         Browser entry (ModuleLoader bundle): toolbar button, modal, local intent engine, settings section
package.json          DSH manifest (dsh.bundle.patch / dsh.client declaration), dependencies, and files whitelist
README.md             English documentation
README.zh-CN.md       Chinese documentation
LICENSE               MIT License
```

## Tech Stack & Architecture

- **Host (Node / ESM)**: `@deepseek-ai/dsh-settings` (settings namespace), `@deepseek-ai/dsh-llm` (direct model streaming + BlockAssembler), `schemastery` (config validation). Injected services: `systemPrompt`, `webServer`, `llm`, `agentDefaultModel`.
- **Browser**: Official client slot system (`conversation.input.right`, `settings.section`), React (peer `react@^18.2`, injected by shell). Service dependencies: `slots` (provided by `dsh-client-runtime`), `settingsScope` (provided by `dsh-client-ui-settings`), `locale` (provided by `dsh-client-locale`). Features an inlined snapshot store with zero external client bundle dependencies.
- **Enhancement Engine**: Driven by the currently selected model (`agentDefaultModel.currentSelection()`, direct API completion, temperature 0.7, maxTokens 1200, 60s timeout).

## Configuration Reference

| Setting | Location | Description |
|---|---|---|
| Enable / Disable | Web UI "Settings → Prompt Enhance" or `settings.yaml` (`prompt-enhance.enabled`) | Immediately hides/shows the toolbar button and agent announcement |
| Diagnostics | `settings.yaml` (`prompt-enhance.diagnostics`, read-only) | Logs slot registrations, mounting, and render errors for debugging |
| Enhancement Model | Global Model Selector | Route automatically uses the currently selected default model |
| API Credentials | Handled by DSH's built-in model credentials | The plugin does not handle or store any API keys |

## Frequently Asked Questions (FAQ)

**Q: The button or settings section does not appear after restarting?**  
A: The host only discovers plugin manifests during startup. Please completely restart DSH (if the "Service failed to start" page appears, click "Retry"), and ensure index responses include `cache-control: no-store` (built-in on newer DSH versions).

**Q: Clicking the button always shows the previous result?**  
A: Click "Re-enhance" inside the modal to re-run enhancement with the composer's current text. Clicking the button from the composer also always reads the live textarea value.

**Q: Enhancement is slow?**  
A: Enhancement is a direct, single-turn completion (typically seconds). If it exceeds 60 seconds, it will time out and automatically fall back to local intent rewriting. Please check your model network connection or try selecting a different model.

**Q: The switch in Settings says "Settings temporarily unavailable"?**  
A: The host has not exposed the `prompt-enhance` namespace to the web API proxy. Follow step 2 in "Installation" to add `prompt-enhance` to `WEB_SETTINGS_NAMESPACES` in apiproxy, or edit `settings.yaml` directly (`prompt-enhance.enabled: true`).

**Q: Why does a "Failed to fetch GitHub content" warning appear?**  
A: This occurs only on the offline fallback path when GitHub cannot be reached. The plugin falls back to built-in templates; your original draft is completely safe, and you can click "Re-enhance" to retry.

## Privacy & Model Experience

When enabled, the host injects a brief guidance section into the system prompt to announce plugin capabilities to the assistant. Browser draft enhancement requests are performed through an isolated one-off completion and never pollute conversational chat history.

## License

MIT
