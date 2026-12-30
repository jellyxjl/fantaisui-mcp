import taiSuiData from "./data/tai-sui.json" with { type: "json" };
import { lichunRows } from "./data/lichun-table.mjs";
import { temples2027, templesCheckedDate, zodiacSchools } from "./data/temples-2027.mjs";
import { signMonths } from "./data/almanac.mjs";

export const MCP_SERVER_INFO = {
  name: "fantaisui-almanac-mcp",
  version: "1.0.0",
};

const SUPPORTED_PROTOCOLS = new Set(["2025-06-18", "2025-03-26", "2024-11-05"]);

const SIGN_BY_ID = Object.fromEntries(taiSuiData.signs.map((s, idx) => [s.id, { ...s, index: idx }]));
const SIGN_BY_ZH = Object.fromEntries(taiSuiData.signs.map((s, idx) => [s.zh, { ...s, index: idx }]));
const SIMPLIFIED_TO_TRAD = {
  龙: "龍",
  马: "馬",
  鸡: "雞",
  猪: "豬",
};

export function resolveSign(input) {
  if (typeof input !== "string") return null;
  const raw = input.trim().toLowerCase().replace(/^屬|^属/, "");
  if (SIGN_BY_ID[raw]) return SIGN_BY_ID[raw];
  const zh = SIMPLIFIED_TO_TRAD[raw] || raw;
  return SIGN_BY_ZH[zh] || null;
}

const LICHUN_BY_YEAR = Object.fromEntries(lichunRows.map((r) => [r.year, r]));

export const MCP_TOOLS = [
  {
    name: "lookup_birth_zodiac",
    description:
      "Deterministically calculate Chinese zodiac (十二生肖) and Stem-Branch year (干支年) for birth years 1945–2028 (or Taiwan ROC years 34–117), explicitly comparing the astronomical Lichun (立春) solar-term boundary against Lunar New Year Day 1 (農曆正月初一) so January/February births are never misclassified.",
    inputSchema: {
      type: "object",
      properties: {
        birth_year: {
          type: "integer",
          description: "Gregorian birth year (1945–2028) or Taiwan Minguo/ROC year (34–117 when is_roc_year=true).",
        },
        is_roc_year: {
          type: "boolean",
          description: "Set true if birth_year is a Taiwan Minguo (民國) year such as 79 for 1990.",
        },
        birth_month: {
          type: "integer",
          minimum: 1,
          maximum: 12,
          description: "Optional Gregorian birth month (1–12) for exact Lichun vs Lunar New Year boundary check.",
        },
        birth_day: {
          type: "integer",
          minimum: 1,
          maximum: 31,
          description: "Optional Gregorian birth day (1–31) for exact Lichun vs Lunar New Year boundary check.",
        },
        before_lichun: {
          type: "boolean",
          description: "Optional explicit override when only birth year is known and birth occurred before Lichun.",
        },
      },
      required: ["birth_year"],
    },
    annotations: {
      title: "Lookup Birth Zodiac & Lichun Boundary",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
  },
  {
    name: "check_fan_tai_sui",
    description:
      "Check deterministic 5-category Fan Tai Sui (犯太歲：值、沖、刑、害、破) status for one or multiple family zodiac signs in 2026 (丙午馬年), 2027 (丁未羊年), or 2028 (戊申猴年). For 2027, also returns deduplicated solar-term reminder dates and notes Taiwan temple list differences (e.g. Dragon vs Rat).",
    inputSchema: {
      type: "object",
      properties: {
        target_year: {
          type: "string",
          enum: ["2026", "2027", "2028"],
          description: "Target lunar/solar-term year to check (defaults to '2027').",
        },
        signs: {
          type: "array",
          items: { type: "string" },
          minItems: 1,
          maxItems: 12,
          description:
            "One or more zodiac signs in English or Chinese, e.g. ['ox', 'dragon', 'rat'] or ['牛', '龍', '鼠'].",
        },
      },
      required: ["signs"],
    },
    annotations: {
      title: "Check Fan Tai Sui & Family Dates",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
  },
  {
    name: "list_taiwan_temples_2027",
    description:
      "Query verified 2027 (民國 116 年丁未羊年) An Tai Sui (安太歲) and lamp-lighting announcements across 20 major Taiwan temples (龍山寺、行天宮、松山慈祐宮、大龍峒保安宮、關渡宮、烘爐地、中壢仁海宮、大甲鎮瀾宮、鹿港天后宮、西螺福興宮、竹山紫南宮、北港朝天宮、北港武德宮、新港奉天宮、新營太子宮、鹿耳門天后宮、高雄三鳳宮、高雄關帝廟、東港東隆宮、鹿野聖安宮), including opening dates, fees, listed zodiacs, and official URLs.",
    inputSchema: {
      type: "object",
      properties: {
        sign: {
          type: "string",
          description: "Optional zodiac filter (e.g. 'dragon' / '龍' or 'rat' / '鼠') to find temples listing that sign.",
        },
        region: {
          type: "string",
          enum: ["北部", "中部", "南部", "東部"],
          description: "Optional Taiwan region filter.",
        },
        temple_slug: {
          type: "string",
          description:
            "Optional temple slug (e.g. 'lungshan', 'hsingtian', 'songshan-ciyou', 'baoan', 'lugang-mazu', 'dajia-zhenlan', 'zhushan-zinan', 'beigang-wude', 'kaohsiung-sunfong', 'kaohsiung-guandi', 'donggang-donglong') for full details and FAQs.",
        },
      },
    },
    annotations: {
      title: "List 2027 Taiwan Temple Announcements",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
  },
  {
    name: "get_xie_tai_sui_guide",
    description:
      "Return verified Gregorian and Lunar dates for year-end Xie Tai Sui (謝太歲 / 送神日) closing 2026 Bingwu Horse Year (2027-01-31) and 2027 Dingwei Goat Year (2028-01-20), comparing temple-lamp unified closing ceremonies vs home-worship talisman procedures (e.g. Hsingtian Temple).",
    inputSchema: {
      type: "object",
      properties: {
        worship_type: {
          type: "string",
          enum: ["temple_lamp", "home_talisman", "both"],
          description: "Filter by temple lamp ('temple_lamp'), home talisman ('home_talisman'), or 'both' (default).",
        },
      },
    },
    annotations: {
      title: "Get Xie Tai Sui Dates & Etiquette",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
  },
];

export function executeMcpTool(name, args = {}) {
  if (name === "lookup_birth_zodiac") {
    const rawYear = Number(args.birth_year);
    if (!Number.isInteger(rawYear)) {
      throw new Error("birth_year must be an integer (e.g. 1990, or 79 with is_roc_year=true).");
    }
    const gregorianYear = args.is_roc_year ? rawYear + 1911 : rawYear;
    const row = LICHUN_BY_YEAR[gregorianYear];
    if (!row) {
      throw new Error(`Supported Gregorian year range is 1945–2028 (ROC 34–117); received ${gregorianYear}.`);
    }

    let lichunZodiacZh = row.currSign;
    let cnyZodiacZh = row.currSign;
    let boundaryStatus = "after_both_boundaries";
    let explanation = `${gregorianYear} 年（民國 ${row.roc} 年）立春為 ${row.lichun}，農曆正月初一為 ${row.cny}。`;

    if (args.birth_month !== undefined && args.birth_day !== undefined) {
      const m = Number(args.birth_month);
      const d = Number(args.birth_day);
      if (!Number.isInteger(m) || m < 1 || m > 12 || !Number.isInteger(d) || d < 1 || d > 31) {
        throw new Error("birth_month (1-12) and birth_day (1-31) must be valid calendar integers.");
      }
      const md = `${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
      const beforeLichun = md < row.lichun;
      const beforeCny = md < row.cny;
      lichunZodiacZh = beforeLichun ? row.prevSign : row.currSign;
      cnyZodiacZh = beforeCny ? row.prevSign : row.currSign;

      if (md === row.lichun) {
        boundaryStatus = "on_lichun_day";
        explanation += ` 出生日 ${md} 恰好是立春交節當日：交節時刻前屬${row.prevSign}，交節時刻後屬${row.currSign}；去宮廟點燈建議直接填寫農曆出生年月日由廟方系統判定。`;
      } else if (lichunZodiacZh !== cnyZodiacZh) {
        boundaryStatus = "between_lichun_and_lunar_new_year";
        explanation += ` 出生日 ${md} 落在立春（${row.lichun}）與農曆正月初一（${row.cny}）之間：按八字節氣立春口徑屬${lichunZodiacZh}，按民間農曆初一口徑屬${cnyZodiacZh}。去宮廟安太歲填寫農曆生日即可。`;
      } else if (beforeLichun && beforeCny) {
        boundaryStatus = "before_both_boundaries";
        explanation += ` 出生日 ${md} 尚未到立春也未過農曆正月初一，兩種口徑皆明確屬${row.prevSign}（前一年生肖）。`;
      } else {
        boundaryStatus = "after_both_boundaries";
        explanation += ` 出生日 ${md} 已過立春與農曆正月初一，兩種口徑皆明確屬${row.currSign}。`;
      }
    } else if (args.before_lichun === true) {
      lichunZodiacZh = row.prevSign;
      cnyZodiacZh = row.prevSign;
      boundaryStatus = "before_lichun_flag";
      explanation += ` 已指定立春前出生，按節氣口徑屬${row.prevSign}。`;
    } else {
      explanation += ` 若出生於 1 月或 2 月中旬前，請一併提供 birth_month 與 birth_day 核對分界。`;
    }

    const resolvedSign = resolveSign(lichunZodiacZh);
    return {
      gregorian_year: gregorianYear,
      roc_year: row.roc,
      stem_branch_year: `${row.ganzhi}年`,
      lichun_date: `${gregorianYear}-${row.lichun}`,
      lunar_new_year_date: `${gregorianYear}-${row.cny}`,
      zodiac_by_lichun: {
        id: resolvedSign?.id,
        zh: lichunZodiacZh,
      },
      zodiac_by_lunar_new_year: {
        id: resolveSign(cnyZodiacZh)?.id,
        zh: cnyZodiacZh,
      },
      boundary_status: boundaryStatus,
      explanation,
      reference_urls: {
        lichun_table: "https://fantaisui.app/lichun/",
        sign_2027_detail: resolvedSign ? `https://fantaisui.app/2027/${resolvedSign.id}/` : "https://fantaisui.app/2027/",
      },
    };
  }

  if (name === "check_fan_tai_sui") {
    const year = String(args.target_year || "2027");
    if (!["2026", "2027", "2028"].includes(year)) {
      throw new Error("target_year must be '2026', '2027', or '2028'.");
    }
    if (!Array.isArray(args.signs) || args.signs.length === 0) {
      throw new Error("signs must be a non-empty array of zodiac signs.");
    }

    const yd = taiSuiData.years[year];
    const resolved = [];
    const seen = new Set();
    for (const raw of args.signs) {
      const s = resolveSign(String(raw));
      if (!s) throw new Error(`Unrecognized zodiac sign: ${raw}`);
      if (!seen.has(s.id)) {
        seen.add(s.id);
        resolved.push(s);
      }
    }

    const members = resolved.map((s) => {
      const relKeys = Object.keys(yd.relations).filter((rk) => yd.relations[rk].includes(s.id));
      const relLabels = relKeys.map((rk) => taiSuiData.relationTypes[rk].zh);
      const templesListing =
        year === "2027"
          ? temples2027
              .filter((t) => t.listedSignIds.includes(s.id))
              .map((t) => ({ name: t.name, url: `https://fantaisui.app/temples/${t.slug}/` }))
          : [];

      let note =
        relLabels.length > 0
          ? `列入本站 ${year} 五類對照（${relLabels.join("、")}）。`
          : `未列入本站 ${year} 五類對照（傳統分類不等於保證整年運勢）。`;
      if (relKeys.length > 1) {
        note += " 同時出現兩個分類名稱不代表風險相加，去同一宮廟只需辦理一份太歲燈即可，無須付兩份費用。";
      }
      if (year === "2027" && s.id === "dragon") {
        note += " 注意：屬龍雖未入地支五類，但在松山慈祐宮、鹿港天后宮、中壢仁海宮、新營太子宮等傳統四生肖公告中被點名。";
      }
      if (year === "2027" && s.id === "rat") {
        note += " 注意：屬鼠在大甲鎮瀾宮、北港武德宮、鹿野聖安宮名單中點名，但在保安宮、鹿港天后宮等未列入太歲主表。";
      }

      return {
        sign_id: s.id,
        sign_zh: `屬${s.zh}`,
        listed_in_five_categories: relKeys.length > 0,
        categories: relLabels,
        note,
        detail_url: year === "2027" ? `https://fantaisui.app/2027/${s.id}/` : `https://fantaisui.app/${year}/`,
        ...(year === "2027" ? { verified_temples_listing_sign: templesListing } : {}),
      };
    });

    let reminderDates2027 = undefined;
    if (year === "2027") {
      const dateMap = new Map();
      for (const s of resolved) {
        const { same, opposite } = signMonths(s.index);
        for (const [kind, termObj] of [
          ["本命提醒月", same],
          ["對沖提醒月", opposite],
        ]) {
          const existing = dateMap.get(termObj.date) || {
            solar_term: termObj.term,
            date: termObj.date,
            taiwan_time: termObj.time,
            lunar_branch_month: `${termObj.branch}月`,
            applies_to: [],
          };
          existing.applies_to.push(`屬${s.zh}（${kind}）`);
          dateMap.set(termObj.date, existing);
        }
      }
      reminderDates2027 = {
        raw_date_count: resolved.length * 2,
        merged_unique_date_count: dateMap.size,
        dates: [...dateMap.values()].sort((a, b) => a.date.localeCompare(b.date)),
      };
    }

    const idsParam = resolved.map((s) => s.id).join(",");
    return {
      target_year: year,
      ganzhi: `${yd.ganzhi}${yd.signZh}`,
      presiding_taisui_general: yd.taisuiName,
      taisui_direction: yd.direction,
      suipo_direction: yd.suipoDirection,
      results: members,
      ...(reminderDates2027 ? { family_merged_solar_term_dates_2027: reminderDates2027 } : {}),
      interactive_family_card_url: `https://fantaisui.app/?ty=${year}&signs=${encodeURIComponent(idsParam)}`,
      year_overview_url: `https://fantaisui.app/${year}/`,
    };
  }

  if (name === "list_taiwan_temples_2027") {
    if (args.temple_slug) {
      const slug = String(args.temple_slug).trim().toLowerCase();
      const t = temples2027.find((item) => item.slug === slug);
      if (!t) {
        throw new Error(
          `Unknown temple_slug '${slug}'. Available slugs: ${temples2027.map((x) => x.slug).join(", ")}`,
        );
      }
      return {
        checked_date: templesCheckedDate,
        temple: {
          slug: t.slug,
          name: t.name,
          region: t.region,
          city: t.city,
          address: t.address,
          phone: t.phone,
          zodiac_school: t.schoolLabel,
          open_time_2027: t.openTime2027,
          light_period_2027: t.lightPeriod2027,
          listed_signs_summary: t.listedSignsSummary,
          fee_summary: t.feeSummary,
          registration_channels: t.channels,
          highlights: t.highlights,
          family_tip: t.familyTip,
          faqs: t.faqs,
          official_sources: t.sources,
          guide_url: `https://fantaisui.app/temples/${t.slug}/`,
        },
      };
    }

    let list = temples2027;
    if (args.region) {
      list = list.filter((t) => t.region === args.region);
    }
    let signFilter = null;
    if (args.sign) {
      signFilter = resolveSign(String(args.sign));
      if (!signFilter) throw new Error(`Unrecognized zodiac sign: ${args.sign}`);
      list = list.filter(
        (t) => t.listedSignIds.includes(signFilter.id) || t.extraSignIds.includes(signFilter.id),
      );
    }

    return {
      checked_date: templesCheckedDate,
      hub_url: "https://fantaisui.app/temples/",
      four_zodiac_schools_in_taiwan: zodiacSchools,
      filter_applied: {
        region: args.region || null,
        sign: signFilter ? `屬${signFilter.zh} (${signFilter.id})` : null,
      },
      count: list.length,
      temples: list.map((t) => ({
        slug: t.slug,
        name: t.name,
        region: t.region,
        city: t.city,
        zodiac_school: t.schoolLabel,
        open_time_2027: t.openTime2027,
        listed_signs_summary: t.listedSignsSummary,
        fee_summary: t.feeSummary,
        channels: t.channels,
        official_url: t.sources[0]?.url,
        guide_url: `https://fantaisui.app/temples/${t.slug}/`,
      })),
    };
  }

  if (name === "get_xie_tai_sui_guide") {
    const mode = args.worship_type || "both";
    const data = {
      key_dates: {
        close_2026_horse_year: {
          gregorian_date: "2027-01-31",
          weekday: "Sunday",
          lunar_date: "丙午馬年農曆十二月廿四（送神日）",
          window_note: "傳統多於臘月廿四早晨至中午前完成；不便者於農曆十二月十五至除夕（2027-02-05）前依原廟規矩完成即可。",
          presiding_general_to_thank: "丙午年文哲太歲星君",
        },
        close_2027_goat_year: {
          gregorian_date: "2028-01-20",
          weekday: "Thursday",
          lunar_date: "丁未羊年農曆十二月廿四（送神日）",
          presiding_general_to_thank: "丁未年繆丙太歲星君",
        },
      },
      handoff_2026_to_2027: {
        graduating_signs: ["屬馬", "屬兔"],
        continuing_two_years_in_a_row: ["屬牛（2026害 → 2027沖兼刑）", "屬鼠（2026沖 → 2027害）"],
        newly_entering_2027: ["屬羊（值太歲本命年）", "屬狗（刑兼破）", "屬龍（傳統四生肖宮廟如鹿港天后宮、松山慈祐宮、仁海宮、新營太子宮點名）"],
      },
      guide_url: "https://fantaisui.app/xie-tai-sui/",
    };

    if (mode === "temple_lamp" || mode === "both") {
      data.temple_lamp_procedure = {
        must_return_in_person_on_jan_31: false,
        summary:
          "在龍山寺、鹿港天后宮、保安宮、鎮瀾宮、北港武德宮、西螺福興宮等宮廟付費點太歲燈者，廟方會於農曆十二月中旬至廿四送神日統一舉行謝燈／圓經科儀（如松山慈祐宮於 2027/1/20–1/24 辦五天歲末圓經法會，關渡宮於農曆 12/15 謝燈）。外縣市信眾不必焦慮趕回；順路回廟時帶清茶鮮果或雙手合十向主神與太歲星君致謝即可。",
      };
    }
    if (mode === "home_talisman" || mode === "both") {
      data.home_talisman_procedure = {
        must_complete_at_home: true,
        summary:
          "在自宅安奉太歲神位或太歲符者（如臺北行天宮免費請領神位），建議於 2027-01-31（農曆臘月廿四）上午備清茶三小杯、當季水果三至四樣稟報感謝丙午年文哲太歲星君一年護佑，取下神位連同壽金焚化恭送；若公寓禁燒金紙，用乾淨紅紙袋裝妥並提前洽詢原宮廟金紙集中處代化。",
      };
    }
    return data;
  }

  throw new Error(`Unknown tool: ${name}`);
}

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Accept, Mcp-Session-Id, MCP-Protocol-Version",
};

function rpcResult(id, result) {
  return { jsonrpc: "2.0", id, result };
}

function rpcError(id, code, message) {
  return { jsonrpc: "2.0", id: id ?? null, error: { code, message } };
}

function handleSingleRpc(msg) {
  if (!msg || typeof msg !== "object" || msg.jsonrpc !== "2.0" || typeof msg.method !== "string") {
    return rpcError(msg?.id ?? null, -32600, "Invalid JSON-RPC 2.0 request");
  }

  const isNotification = msg.id === undefined;
  const { id, method, params } = msg;

  if (isNotification) {
    return null;
  }

  if (method === "initialize") {
    const requested = params?.protocolVersion;
    const protocolVersion = SUPPORTED_PROTOCOLS.has(requested) ? requested : "2025-03-26";
    return rpcResult(id, {
      protocolVersion,
      capabilities: {
        tools: { listChanged: false },
      },
      serverInfo: MCP_SERVER_INFO,
      instructions:
        "Deterministic Chinese Almanac (干支/立春), Fan Tai Sui (犯太歲五類), and verified 2027 Taiwan 20 major temples An Tai Sui reference powered by https://fantaisui.app. Always call lookup_birth_zodiac for Jan/Feb births instead of guessing zodiac boundaries.",
    });
  }

  if (method === "ping") {
    return rpcResult(id, {});
  }

  if (method === "tools/list") {
    return rpcResult(id, { tools: MCP_TOOLS });
  }

  if (method === "tools/call") {
    const toolName = params?.name;
    if (typeof toolName !== "string") {
      return rpcError(id, -32602, "Missing tool name");
    }
    const exists = MCP_TOOLS.some((t) => t.name === toolName);
    if (!exists) {
      return rpcError(id, -32602, `Unknown tool: ${toolName}`);
    }
    try {
      const data = executeMcpTool(toolName, params?.arguments || {});
      return rpcResult(id, {
        content: [{ type: "text", text: JSON.stringify(data, null, 2) }],
        structuredContent: data,
        isError: false,
      });
    } catch (err) {
      return rpcResult(id, {
        content: [{ type: "text", text: err instanceof Error ? err.message : String(err) }],
        isError: true,
      });
    }
  }

  if (method === "resources/list") {
    return rpcResult(id, { resources: [] });
  }

  if (method === "prompts/list") {
    return rpcResult(id, { prompts: [] });
  }

  return rpcError(id, -32601, `Method not found: ${method}`);
}

export function getMcpDiscoveryMetadata() {
  return {
    name: MCP_SERVER_INFO.name,
    version: MCP_SERVER_INFO.version,
    title: "Fantaisui Chinese Almanac & Taiwan Temples 2027 MCP Server",
    description:
      "Deterministic Chinese zodiac Lichun (立春) boundary calculator (1945–2028), 5-category Fan Tai Sui (犯太歲) family planner, and verified 2027 Taiwan 20 major temples An Tai Sui directory.",
    homepage: "https://fantaisui.app/",
    repository: "https://github.com/jellyxjl/fantaisui-mcp",
    transport: "streamable-http",
    endpoint: "https://fantaisui.app/mcp",
    authentication: "none",
    tools: MCP_TOOLS.map((t) => ({ name: t.name, description: t.description })),
    links: {
      checker: "https://fantaisui.app/",
      overview_2027: "https://fantaisui.app/2027/",
      taiwan_temples_2027: "https://fantaisui.app/temples/",
      lichun_boundary_table: "https://fantaisui.app/lichun/",
      xie_tai_sui_guide: "https://fantaisui.app/xie-tai-sui/",
    },
  };
}

export async function handleMcpHttpRequest(request) {
  if (request.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: CORS_HEADERS });
  }

  if (request.method === "GET") {
    const accept = request.headers.get("accept") || "";
    // Stateless Streamable HTTP MCP spec: return 405 when client opens SSE listener stream
    if (accept.includes("text/event-stream") && !accept.includes("application/json") && !accept.includes("text/html")) {
      return new Response("Stateless MCP endpoint does not open server-push SSE streams; send JSON-RPC via POST.", {
        status: 405,
        headers: { ...CORS_HEADERS, Allow: "POST, OPTIONS, GET" },
      });
    }
    return new Response(JSON.stringify(getMcpDiscoveryMetadata(), null, 2), {
      status: 200,
      headers: {
        ...CORS_HEADERS,
        "Content-Type": "application/json; charset=utf-8",
        "Cache-Control": "public, max-age=300",
      },
    });
  }

  if (request.method !== "POST") {
    return new Response("Method Not Allowed", {
      status: 405,
      headers: { ...CORS_HEADERS, Allow: "GET, POST, OPTIONS" },
    });
  }

  let payload;
  try {
    const raw = await request.text();
    if (raw.length > 65536) {
      return new Response(JSON.stringify(rpcError(null, -32600, "Payload too large")), {
        status: 413,
        headers: { ...CORS_HEADERS, "Content-Type": "application/json; charset=utf-8" },
      });
    }
    payload = JSON.parse(raw);
  } catch {
    return new Response(JSON.stringify(rpcError(null, -32700, "Parse error")), {
      status: 400,
      headers: { ...CORS_HEADERS, "Content-Type": "application/json; charset=utf-8" },
    });
  }

  if (Array.isArray(payload)) {
    if (payload.length === 0 || payload.length > 20) {
      return new Response(JSON.stringify(rpcError(null, -32600, "Invalid batch size")), {
        status: 400,
        headers: { ...CORS_HEADERS, "Content-Type": "application/json; charset=utf-8" },
      });
    }
    const responses = payload.map(handleSingleRpc).filter(Boolean);
    if (responses.length === 0) {
      return new Response(null, { status: 202, headers: CORS_HEADERS });
    }
    return new Response(JSON.stringify(responses), {
      status: 200,
      headers: { ...CORS_HEADERS, "Content-Type": "application/json; charset=utf-8" },
    });
  }

  const response = handleSingleRpc(payload);
  if (!response) {
    return new Response(null, { status: 202, headers: CORS_HEADERS });
  }
  return new Response(JSON.stringify(response), {
    status: 200,
    headers: { ...CORS_HEADERS, "Content-Type": "application/json; charset=utf-8" },
  });
}

export function handleRpcPayload(rawJson) {
  let payload;
  try {
    payload = JSON.parse(rawJson);
  } catch {
    return rpcError(null, -32700, "Parse error");
  }
  if (Array.isArray(payload)) {
    const replies = payload.map(handleSingleRpc).filter(Boolean);
    return replies.length ? replies : null;
  }
  return handleSingleRpc(payload);
}
