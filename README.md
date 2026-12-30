# Fantaisui Chinese Almanac & Taiwan Temples MCP Server (`fantaisui-mcp`)

[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](https://opensource.org/licenses/MIT)
[![Remote MCP](https://img.shields.io/badge/MCP-Streamable%20HTTP%20%2B%20Stdio-9b402d)](https://fantaisui.app/mcp)
[![Powered by Fantaisui](https://img.shields.io/badge/Web%20Tool-fantaisui.app-18392f)](https://fantaisui.app/)
[![fantaisui-mcp MCP server](https://glama.ai/mcp/servers/jellyxjl/fantaisui-mcp/badges/score.svg)](https://glama.ai/mcp/servers/jellyxjl/fantaisui-mcp)
[![Fantaisui MCP connector](https://glama.ai/mcp/connectors/io.github.jellyxjl/fantaisui-mcp/badges/score.svg)](https://glama.ai/mcp/connectors/io.github.jellyxjl/fantaisui-mcp)

A **deterministic, zero-hallucination Model Context Protocol (MCP) server** for Chinese zodiac calculation across the **Lichun (立春) solar-term boundary vs. Lunar New Year Day 1 (1945–2028)**, 5-category **Fan Tai Sui (犯太歲：值、沖、刑、害、破)** family lookups (2026–2028), **Xie Tai Sui (謝太歲)** ritual dates, and **verified 2027 (民國 116 年) Taiwan 20 major temples An Tai Sui (安太歲／點燈)** announcements.

Built and maintained by **[Fantaisui 犯太歲查詢 (fantaisui.app)](https://fantaisui.app/)**.

---

## Why This MCP Server Exists

Large Language Models routinely fail at three deterministic Chinese almanac questions:

1. **January & early-February birth zodiacs**: Someone born on `1990-01-15` (Taiwan ROC Year 79) is a **Snake (己巳蛇)**, not a Horse — because neither Lichun (`1990-02-04`) nor Lunar New Year (`1990-01-27`) had occurred yet. And in years like `2025` (`CNY 01-29`, `Lichun 02-03`) vs. `2027` (`Lichun 02-04`, `CNY 02-06`), the order flips.
2. **Earthly Branch Fan Tai Sui rules**: LLMs frequently confuse `沖/刑/害/破` across years or invent double fees when a zodiac hits two relations (such as **Ox 沖兼刑** or **Dog 刑兼破** in 2027 Dingwei Goat Year).
3. **Real Taiwan temple registration rules**: Taiwan's major temples follow four distinct classical schools in 2027 — e.g., [大龍峒保安宮](https://fantaisui.app/temples/baoan/) lists only **Goat & Ox**, [鹿港天后宮](https://fantaisui.app/temples/lugang-mazu/) & [松山慈祐宮](https://fantaisui.app/temples/songshan-ciyou/) list **Goat, Ox, Dragon, Dog**, [大甲鎮瀾宮](https://fantaisui.app/temples/dajia-zhenlan/) & [北港武德宮](https://fantaisui.app/temples/beigang-wude/) list **Goat, Ox, Dog, Rat**, and [臺北行天宮](https://fantaisui.app/temples/hsingtian/) offers free home-worship tablets instead of paid lamps.

`fantaisui-mcp` replaces LLM guesswork with verified astronomical tables (Hong Kong Observatory 1901–2100 calendar tables & Taipei Astronomical Museum 2027 ephemeris) and primary temple announcements.

---

## Quick Start (Zero-Install Remote MCP or Local `npx`)

### Option 1: Remote Streamable HTTP MCP (No installation, zero auth)

Add directly to **Cursor**, **Claude Code**, **Windsurf**, or any Streamable HTTP MCP client:

```json
{
  "mcpServers": {
    "fantaisui": {
      "url": "https://fantaisui.app/mcp"
    }
  }
}
```

Or with Claude Code CLI:

```bash
claude mcp add --transport http fantaisui https://fantaisui.app/mcp
```

### Option 2: Local Stdio MCP via `npx` (Zero external npm dependencies, offline-capable)

```json
{
  "mcpServers": {
    "fantaisui": {
      "command": "npx",
      "args": ["-y", "github:jellyxjl/fantaisui-mcp"]
    }
  }
}
```

---

## Available Tools (4 Read-Only Deterministic Tools)

| Tool | What It Computes | Primary Web Reference |
|---|---|---|
| `lookup_birth_zodiac` | Exact Chinese zodiac & Stem-Branch year for **1945–2028** (or Taiwan ROC **34–117**), comparing **Lichun (立春)** vs. **Lunar New Year Day 1 (農曆正月初一)** to catch Jan/Feb boundary births. | [1945–2028 立春與初一生肖分界表](https://fantaisui.app/lichun/) |
| `check_fan_tai_sui` | Single or multi-member family **Fan Tai Sui (值、沖、刑、害、破)** check for **2026 / 2027 / 2028**, deduplicated 2027 solar-term reminder dates, and shareable family card URL. | [2027 犯太歲查詢與全家對照](https://fantaisui.app/) · [2027 生肖總覽](https://fantaisui.app/2027/) |
| `list_taiwan_temples_2027` | Verified 2027 (民國 116 年) schedules, listed zodiacs, fees, and primary official URLs across **20 major Taiwan temples**, filterable by zodiac sign, region, or temple slug. | [2027 全臺 20 間熱門宮廟點燈總覽](https://fantaisui.app/temples/) |
| `get_xie_tai_sui_guide` | Exact Gregorian & Lunar **Xie Tai Sui (謝太歲 / 送神日)** dates (`2027-01-31` closing 2026 Horse Year; `2028-01-20` closing 2027 Goat Year) and temple-lamp vs. home-talisman procedures. | [2027 謝太歲時間與流程](https://fantaisui.app/xie-tai-sui/) |

---

## Example Prompts

- *"I was born on January 15,民國 79 年 (1990). What is my exact Chinese zodiac sign by Lichun vs Lunar New Year, and do I have Fan Tai Sui in 2027?"*
- *"My family has Ox, Rabbit, Dragon, and Dog. Check our 2027 Fan Tai Sui status, merge our 2027 solar-term reminder dates, and tell us why some Taiwan temples list Dragon while others list Rat."*
- *"Compare 2027 An Tai Sui opening hours, listed zodiacs, and fees for 鹿港天后宮, 大龍峒保安宮, 松山慈祐宮, 北港朝天宮, and 行天宮."*
- *"We lit a Tai Sui lamp in 2026 and also brought home a Hsingtian Temple Tai Sui tablet. When is Xie Tai Sui in early 2027 and what do we need to do?"*

---

## Data Sources & Verification

- **Astronomical Solar Terms & Lunar New Year Dates (1945–2028)**: Verified against the Hong Kong Observatory 1901–2100 Gregorian-Lunar Conversion Tables and the Taipei Astronomical Museum 2027 Ephemeris (`UTC+8`).
- **2027 (民國 116 年丁未羊年) Taiwan Temple Announcements**: Directly verified against official announcements from 艋舺龍山寺, 臺北行天宮, 松山慈祐宮, 大龍峒保安宮, 臺北關渡宮, 中和烘爐地南山福德宮, 中壢仁海宮, 大甲鎮瀾宮, 鹿港天后宮, 西螺福興宮, 南投竹山紫南宮, 北港朝天宮, 北港武德宮, 嘉義新港奉天宮, 新營太子宮, 臺南鹿耳門天后宮, 高雄三鳳宮, 高雄關帝廟（武廟）, 屏東東港東隆宮, and 鹿野聖安宮. Full human-readable guides and family comparison cards are available at **[fantaisui.app](https://fantaisui.app/)**.

---

## Try Online on Glama

You can inspect and test `fantaisui-mcp` online before installing it via the **[Glama MCP Server Listing](https://glama.ai/mcp/servers/jellyxjl/fantaisui-mcp)** and **[Glama Remote Connector](https://glama.ai/mcp/connectors/io.github.jellyxjl/fantaisui-mcp)**:

- Browse all 4 deterministic almanac & temple tools and check the server's quality score.
- Test tool calls interactively in your browser using **[MCP Inspector](https://glama.ai/mcp/inspector)**.

---

## Local Development & Testing

```bash
git clone https://github.com/jellyxjl/fantaisui-mcp.git
cd fantaisui-mcp
npm test
```

## License

[MIT](./LICENSE) © [Fantaisui 犯太歲查詢](https://fantaisui.app/)
