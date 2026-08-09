import { NextRequest, NextResponse } from "next/server";
import ZAI from "z-ai-web-dev-sdk";
import { db } from "@/lib/db";
import { VTSE } from "@/lib/constants";
import { KITCHEN_TERMS, detectLanguage, getLanguageName, getGreeting } from "@/lib/kitchen-terms";
import { getAISettings, getLearnedRules, buildSystemPrompt } from "@/lib/ai-settings";

export const runtime = "nodejs";
export const maxDuration = 60;
export const dynamic = "force-dynamic";

interface Msg { role: "user" | "assistant"; content: string; }

const STOPWORDS = new Set([
  "the","a","an","is","are","was","were","be","been","have","has","had","do","does","did",
  "will","would","could","should","may","might","can","i","you","he","she","it","we","they",
  "me","him","her","us","them","my","your","his","its","our","their","this","that","these",
  "those","and","or","but","in","on","at","to","for","of","with","by","from","up","about",
  "how","what","when","where","why","who","which","hello","hi","hey","namaste","namaskar",
  "please","thanks","thank","tell","show","give","get","want","need","like","know","see",
  "good","bad","ok","okay","yes","no","not","very","just","also","there","here","now","then",
  "so","if","as","than","too","more","some","any","all","each","every","both","few","many",
  "much","help","about","company","your","name","who","are","you","one","machine","mango","che","thase",
  "factory","restaurant","hotel","business","use","using","work","working","make","making","production","per","day","daily",
  "looking","searching","find","finding","best","suitable","perfect","right","quality",
]);

async function getZai() {
  try { return await ZAI.create(); } catch {
    try {
      const { readFileSync } = await import("fs");
      const { join } = await import("path");
      const paths = [join(process.cwd(), ".z-ai-config"), "/etc/.z-ai-config"];
      let config: any = null;
      for (const p of paths) { try { const s = readFileSync(p, "utf-8"); config = JSON.parse(s); if (config.baseUrl && config.apiKey) break; } catch {} }
      if (!config) return null;
      return new (ZAI as any)(config);
    } catch { return null; }
  }
}

function buildCatalog(products: any[]): string {
  return products.map((p) => {
    const specs = Array.isArray(p.techSpecs) ? p.techSpecs.filter((s: any) => Array.isArray(s) && s[0] && s[1]).map((s: any) => `${s[0]}=${s[1]}`).join(", ") : "";
    const features = Array.isArray(p.keyFeatures) ? p.keyFeatures.filter(Boolean).join(", ") : "";
    return `- ${p.name} (${p.model}): ${p.shortDesc} | Cap=${p.capacity||"N/A"} | Pow=${p.power||"N/A"} | War=${p.warranty||"1Yr"} | Stock=${p.stockStatus||"In Stock"}${specs ? ` | Specs: ${specs}` : ""}${features ? ` | Features: ${features}` : ""} | ID=${p.id}`;
  }).join("\n");
}

async function searchProducts(lower: string) {
  const searchTerms = new Set<string>();
  for (const [term, mapped] of Object.entries(KITCHEN_TERMS)) {
    if (lower.includes(term.toLowerCase())) { searchTerms.add(mapped); searchTerms.add(term); }
  }
  const userWords = lower.split(/[^a-z0-9\u0A80-\u0AFF\u0900-\u097F\u0980-\u09FF\u0A00-\u0A7F\u0B80-\u0BFF\u0C00-\u0C7F\u0C80-\u0CFF\u0D00-\u0D7F\u0B00-\u0B7F\u0600-\u06FF]+/).filter((w) => w.length > 2 && !STOPWORDS.has(w));
  userWords.forEach((w) => searchTerms.add(w));
  const typos: Record<string,string> = { "namkimachine":"namkeen","namkin":"namkeen","namki":"namkeen","kettel":"kettle","katel":"kettle" };
  for (const [t,c] of Object.entries(typos)) { if (lower.includes(t)) searchTerms.add(c); }
  if (searchTerms.size === 0) return [];
  const allProducts = await db.product.findMany({ where: { active: true }, take: 200 });
  const scored = allProducts.map((p) => {
    let score = 0;
    const haystack = `${p.name} ${p.model} ${p.shortDesc} ${p.fullDesc||""} ${(p.seoHashtags||[]).join(" ")}`.toLowerCase();
    for (const term of searchTerms) {
      if (term.length > 3 && haystack.includes(term.toLowerCase())) score += 5;
      for (const w of term.split(/\s+/).filter((x) => x.length > 2)) {
        if (haystack.includes(w.toLowerCase())) score += 2;
        if (w.length >= 4 && haystack.includes(w.slice(0,4).toLowerCase())) score += 1;
      }
    }
    if (p.featured) score += 1;
    return { p, score };
  });
  return scored.filter((x) => x.score >= 3).sort((a,b) => b.score - a.score).slice(0, 5).map((x) => x.p);
}

export async function POST(req: NextRequest) {
  try {
    const { message, history = [], cartItems = [] } = await req.json();
    if (!message || typeof message !== "string") {
      return NextResponse.json({ error: "Message required" }, { status: 400 });
    }

    const lower = message.toLowerCase().trim();
    const lang = detectLanguage(message);
    const langName = getLanguageName(lang);
    const greeting = getGreeting(lang);

    // STEP 0: Greeting detection (works without AI)
    const greetings = ["hello","hi","hey","namaste","namaskar","kem cho","kemcho","good morning","suprabhat"];
    const isGreeting = greetings.some((g) => lower === g || lower.startsWith(g + " ") || lower.startsWith(g + "!"));
    const isRegionalGreeting = /નમસ્તે|કેમ છો|नमस्ते|नमस्कार|कैसे हो|வணக்கம்|నమస్తే|ನಮಸ್ಕಾರ|നമസ്കാരം|ਸਤ ਸ੍ਰੀ ਅਕਾਲ|নমস্কার|ନମସ୍କାର|السلام/.test(message);

    if ((isGreeting || isRegionalGreeting) && message.split(/\s+/).length <= 5) {
      if (cartItems && cartItems.length > 0) {
        const cartList = cartItems.map((c: any) => `• ${c.name} (${c.model})`).join("\n");
        const cartReplies: Record<string, string> = {
          gujarati: `${greeting}! 🙏 VTSE માં પાછા સ્વાગત છે! 😊\n\nતમારા કાર્ટમાં ${cartItems.length} મશીન છે:\n${cartList}\n\nભાવ માટે WhatsApp પર સંપર્ક કરો! 🤔`,
          hindi: `${greeting}! 🙏 VTSE में वापस स्वागत है! 😊\n\nआपके कार्ट में ${cartItems.length} मशीन हैं:\n${cartList}\n\nकीमत के लिए WhatsApp पर संपर्क करें! 🤔`,
          english: `${greeting}! 🙏 Welcome back to VTSE! 😊\n\nYou have ${cartItems.length} machine(s) in cart:\n${cartList}\n\nWant a quote? 🤔`,
        };
        return NextResponse.json({ reply: cartReplies[lang] || cartReplies.english, chips: [{ label: "Get quote on WhatsApp" }, { label: "Show more machines" }] });
      }
      const greetReplies: Record<string, string> = {
        gujarati: `${greeting}! 🙏 VTSE માં આપનું સ્વાગત છે! 😊\n\nહું તમને યોગ્ય મશીન શોધવામાં મદદ કરીશ. તમને શું જોઈએ છે?`,
        hindi: `${greeting}! 🙏 VTSE में आपका स्वागत है! 😊\n\nमैं आपको सही मशीन खोजने में मदद करूंगा। आपको क्या चाहिए?`,
        english: `${greeting}! 🙏 Welcome to VTSE! 😊\n\nI'm here to help you find the perfect machine. What are you looking for?`,
      };
      return NextResponse.json({
        reply: greetReplies[lang] || greetReplies.english,
        chips: [{ label: "Show namkeen machines" }, { label: "Show cooking kettles" }, { label: "Show fryers" }, { label: "Get quote on WhatsApp" }],
      });
    }

    // STEP 1: Check admin training data (works without AI)
    const training = await db.aiTraining.findMany({ where: { active: true } });
    let bestTrainingMatch: any = null;
    let bestMatchScore = 0;
    for (const t of training) {
      const keywords = (t.keywords || "").toLowerCase().split(/[,\s]+/).filter(Boolean);
      if (keywords.length === 0) continue;
      let matchCount = 0;
      for (const k of keywords) {
        if (k.length <= 2) continue;
        const isMatch = k.length <= 4
          ? new RegExp(`\\b${k}\\b`, "i").test(message)
          : lower.includes(k);
        if (isMatch) matchCount++;
      }
      const hasVerySpecificKeyword = keywords.some((k) => k.length > 8);
      const threshold = hasVerySpecificKeyword ? 1 : 2;
      if (matchCount >= threshold && matchCount > bestMatchScore) {
        bestMatchScore = matchCount;
        bestTrainingMatch = t;
      }
    }
    if (bestTrainingMatch) {
      return NextResponse.json({
        reply: bestTrainingMatch.answer,
        chips: [{ label: "Browse products" }, { label: "Get quote on WhatsApp" }],
      });
    }

    // STEP 2: Specific product by model number
    const modelMatch = message.match(/VTSE-[A-Z]+-\d+/i);
    if (modelMatch) {
      const model = modelMatch[0].toUpperCase();
      const product = await db.product.findFirst({ where: { active: true, model } });
      if (product) {
        // Try AI for detailed response, fallback to direct specs
        const zai = await getZai();
        if (zai) {
          try {
            const specs = Array.isArray(product.techSpecs) ? product.techSpecs.filter((s: any) => Array.isArray(s) && s[0] && s[1]).map((s: any) => `${s[0]}: ${s[1]}`).join(", ") : "";
            const features = Array.isArray(product.keyFeatures) ? product.keyFeatures.filter(Boolean).join(", ") : "";
            const systemPrompt = `You are VTSE Assistant — a warm, professional sales expert for Vishvakarma Techno Steel Equipments (VTSE), a 25+ year commercial kitchen equipment manufacturer in Rajkot, Gujarat, India. 500+ machines installed. ISO 9001:2015 certified. All machines SS 304 food-grade stainless steel, up to 40% energy savings, free installation across India.

LANGUAGE: Respond in ${langName}. Be natural and conversational.

The user is asking about a specific product. Here are the FULL DETAILS:

Product: ${product.name}
Model: ${product.model}
Short Description: ${product.shortDesc}
Full Description: ${product.fullDesc || "N/A"}
Capacity: ${product.capacity || "N/A"}
Power: ${product.power || "N/A"}
Warranty: ${product.warranty || "1 Year"}
Weight: ${product.weight || "N/A"}
Dimensions: ${product.dimensions || "N/A"}
Stock Status: ${product.stockStatus || "In Stock"}
Technical Specs: ${specs || "Standard SS 304 construction"}
Key Features: ${features || "Energy efficient, easy to clean"}

ANSWER THE USER'S SPECIFIC QUESTION using this product data. Be specific, factual, and helpful. Keep it concise (2-4 sentences). Mention "Quote on Request" for pricing. Don't say "As an AI".`;

            const completion = await zai.chat.completions.create({
              model: "glm-4-flash",
              messages: [
                { role: "system", content: systemPrompt },
                ...history.slice(-6).map((m) => ({ role: m.role, content: m.content })),
                { role: "user", content: message },
              ] as any,
              temperature: 0.4,
              max_tokens: 400,
              thinking: { type: "disabled" },
            } as any);
            const reply = (completion as any)?.choices?.[0]?.message?.content;
            if (reply && reply.trim()) {
              return NextResponse.json({
                reply: reply.trim(),
                chips: [{ label: `View ${product.model} →`, productId: product.id }, { label: "Get quote on WhatsApp" }],
              });
            }
          } catch (e) {
            console.error("Product details AI error:", e);
          }
        }
        // Fallback: direct specs
        const specs = Array.isArray(product.techSpecs) ? product.techSpecs.filter((s: any) => Array.isArray(s) && s[0] && s[1]).map((s: any) => `• ${s[0]}: ${s[1]}`).join("\n") : "";
        const features = Array.isArray(product.keyFeatures) ? product.keyFeatures.filter(Boolean).map((f: string) => `• ${f}`).join("\n") : "";
        return NextResponse.json({
          reply: `**${product.name}** (${product.model})\n\n${product.shortDesc}\n\nCapacity: ${product.capacity || "N/A"} • Power: ${product.power || "N/A"} • Warranty: ${product.warranty || "1 Year"}\n${specs ? `\nTechnical Specs:\n${specs}\n` : ""}${features ? `\nKey Features:\n${features}\n` : ""}\nFor pricing, please contact us on WhatsApp.`,
          chips: [{ label: `View ${product.model} →`, productId: product.id }, { label: "Get quote on WhatsApp" }],
        });
      }
    }

    // STEP 3: Product search (works without AI — has fallback)
    const productMatches = await searchProducts(lower);
    if (productMatches.length > 0) {
      const top = productMatches[0];
      const others = productMatches.slice(1, 4);

      // Try AI for rich recommendations
      const zai = await getZai();
      if (zai) {
        try {
          const [settings, learnedRules] = await Promise.all([getAISettings(), getLearnedRules()]);
          const productContext = productMatches.slice(0, 5).map((p) => {
            const specs = Array.isArray(p.techSpecs) ? p.techSpecs.filter((s: any) => Array.isArray(s) && s[0] && s[1]).map((s: any) => `${s[0]}: ${s[1]}`).join(", ") : "";
            const features = Array.isArray(p.keyFeatures) ? p.keyFeatures.filter(Boolean).join(", ") : "";
            return `Product: ${p.name} (${p.model})\n  Description: ${p.shortDesc}\n  Capacity: ${p.capacity || "N/A"} | Power: ${p.power || "N/A"} | Warranty: ${p.warranty || "1 Year"}\n  Badge: ${p.badge || "Standard"} | Stock: ${p.stockStatus || "In Stock"}\n  Specs: ${specs || "Standard SS 304 construction"}\n  Features: ${features || "Energy efficient, easy to clean"}\n  ID: ${p.id}`;
          }).join("\n\n");

          const systemPrompt = `You are VTSE Assistant — a warm, professional sales expert for Vishvakarma Techno Steel Equipments (VTSE), a 25+ year commercial kitchen equipment manufacturer in Rajkot, Gujarat, India. 500+ machines installed. ISO 9001:2015 certified. All machines SS 304 food-grade stainless steel, up to 40% energy savings, free installation across India.

LANGUAGE: Respond in ${langName}. Be natural and conversational.

The user is looking for a machine. Here are ${productMatches.length} relevant products:

${productContext}

${learnedRules.length > 0 ? `BEHAVIOR RULES (follow strictly):\n${learnedRules.map((r) => `- ${r}`).join("\n")}\n` : ""}

YOUR TASK: Recommend the BEST 2 products — one Premium (high-end) and one Budget-Friendly option. Use **bold** for product names. Mention SS 304, energy savings, warranty. Close with an engaging question in ${langName}. Use emojis naturally. Don't say "As an AI".`;

          const completion = await zai.chat.completions.create({
            model: "glm-4-flash",
            messages: [
              { role: "system", content: systemPrompt },
              ...history.slice(-6).map((m) => ({ role: m.role, content: m.content })),
              { role: "user", content: message },
            ] as any,
            temperature: 0.6,
            max_tokens: 600,
            thinking: { type: "disabled" },
          } as any);
          const reply = (completion as any)?.choices?.[0]?.message?.content;
          if (reply && reply.trim()) {
            const chips: { label: string; productId?: string }[] = [
              { label: `View ${top.model} →`, productId: top.id },
              { label: "Get quote on WhatsApp" },
            ];
            if (others[0]) chips.splice(1, 0, { label: `View ${others[0].model} →`, productId: others[0].id });
            return NextResponse.json({ reply: reply.trim(), chips });
          }
        } catch (e) {
          console.error("Product recommendation AI error:", e);
        }
      }

      // Fallback: canned response with product details (works without AI)
      const matchReplies: Record<string, string> = {
        gujarati: `ચોક્કસ! 👍 હું તમને સાચું મશીન સૂચવીશ. 😊\n\n**${top.name}** (${top.model})\n${top.shortDesc}\n• ક્ષમતા: ${top.capacity} • પાવર: ${top.power}\n• વોરંટી: ${top.warranty || "1 વર્ષ"}`,
        hindi: `बिल्कुल! 👍 मैं आपको सही मशीन सुझाऊंगा। 😊\n\n**${top.name}** (${top.model})\n${top.shortDesc}\n• क्षमता: ${top.capacity} • पावर: ${top.power}\n• वारंटी: ${top.warranty || "1 वर्ष"}`,
        english: `Sure! 👍 I'll suggest the right machine. 😊\n\n**${top.name}** (${top.model})\n${top.shortDesc}\n• Capacity: ${top.capacity} • Power: ${top.power}\n• Warranty: ${top.warranty || "1 Year"}`,
      };
      let reply = matchReplies[lang] || matchReplies.english;
      if (others.length > 0) {
        const otherText = lang === "gujarati" ? "**બીજા વિકલ્પ:**" : lang === "hindi" ? "**अन्य विकल्प:**" : "**Other options:**";
        reply += `\n\n${otherText}\n${others.map((p) => `• ${p.name} (${p.model})`).join("\n")}`;
      }
      return NextResponse.json({
        reply,
        chips: [{ label: `View ${top.model} →`, productId: top.id }, { label: "Get quote on WhatsApp" }, ...others.slice(0, 2).map((p) => ({ label: `View ${p.model} →`, productId: p.id }))],
      });
    }

    // STEP 4: General AI fallback (with rich context)
    const zai = await getZai();
    if (!zai) {
      // No AI available — use smart fallback
      const fallbacks: Record<string,string> = {
        gujarati: `માફ કરશો, હું હમણાં જવાબ આપી શકતો નથી. 😅\n\n• તમને શું બનાવવું છે?\n• કેટલું ઉત્પાદન?\n• રેસ્ટોરન્ટ કે ફેક્ટરી?\n\n📞 ${VTSE.phone}`,
        hindi: `माफ कीजिए, मैं अभी जवाब नहीं दे पा रहा। 😅\n\n• आप क्या बनाना चाहते हैं?\n• कितना उत्पादन?\n• रेस्टोरेंट या फैक्टरी?\n\n📞 ${VTSE.phone}`,
        english: `I'd love to help! 😊 Could you tell me:\n\n• What will you be making?\n• How much production?\n• Restaurant or factory?\n\n📞 ${VTSE.phone}`,
      };
      return NextResponse.json({
        reply: fallbacks[lang] || fallbacks.english,
        chips: [{ label: "Open WhatsApp" }, { label: "Browse products" }],
      });
    }

    // AI available — full rich response with settings + catalog
    const [settings, learnedRules, products] = await Promise.all([
      getAISettings(),
      getLearnedRules(),
      db.product.findMany({ where: { active: true }, take: 200 }),
    ]);

    const catalog = buildCatalog(products);
    const systemPrompt = buildSystemPrompt({
      settings,
      catalog,
      learnedRules,
      userLanguage: langName,
      isCustomerChat: true,
    });

    const trainingContext = training.length > 0
      ? `\n\nADMIN-TRAINED Q&A (use these answers as reference, adapt naturally):\n${training.map((t) => `Q: ${t.question}\nA: ${t.answer}`).join("\n\n")}`
      : "";
    const cartContext = cartItems && cartItems.length > 0
      ? `\n\nUSER'S CART (${cartItems.length} items): ${cartItems.map((c: any) => `${c.name} (${c.model})`).join(", ")}`
      : "";
    const fullSystemPrompt = systemPrompt + trainingContext + cartContext;

    const messages = [
      { role: "system", content: fullSystemPrompt },
      ...history.slice(-20).map((m: Msg) => ({ role: m.role, content: m.content })),
      { role: "user", content: message },
    ];

    try {
      const completion = await zai.chat.completions.create({
        model: "glm-4-flash",
        messages: messages as any,
        temperature: 0.6,
        max_tokens: 600,
        thinking: { type: "disabled" },
      } as any);
      const reply = (completion as any)?.choices?.[0]?.message?.content;
      if (!reply || !reply.trim()) throw new Error("Empty AI response");

      const chips: { label: string; productId?: string }[] = [
        { label: "Get quote on WhatsApp" },
        { label: "Browse products" },
      ];
      const modelMatches = reply.match(/VTSE-[A-Z]+-\d+/g);
      if (modelMatches) {
        const uniqueModels = [...new Set(modelMatches)].slice(0, 3);
        uniqueModels.forEach((model) => {
          const product = products.find((p: any) => p.model === model);
          if (product) {
            chips.unshift({ label: `View ${model} →`, productId: product.id });
          }
        });
      }

      return NextResponse.json({ reply: reply.trim(), chips, language: langName });
    } catch (e) {
      console.error("AI chat completion error:", e);
      const errFallbacks: Record<string,string> = {
        gujarati: `માફ કરશો, જવાબમાં સમય લાગી રહ્યો છે. 😅\n\n• તમને શું બનાવવું છે?\n• કેટલું ઉત્પાદન?\n\n📞 ${VTSE.phone}`,
        hindi: `माफ कीजिए, जवाब में समय लग रहा है। 😅\n\n• आप क्या बनाना चाहते हैं?\n• कितना उत्पादन?\n\n📞 ${VTSE.phone}`,
        english: `I'd love to help! 😊 Could you tell me:\n\n• What will you be making?\n• How much production?\n\n📞 ${VTSE.phone}`,
      };
      return NextResponse.json({
        reply: errFallbacks[lang] || errFallbacks.english,
        chips: [{ label: "Open WhatsApp" }, { label: "Browse products" }],
      });
    }
  } catch (e) {
    console.error("AI chat error:", e);
    return NextResponse.json({
      reply: `I'm here to help! 😊 Please contact us at 📞 ${VTSE.phone} or WhatsApp ${VTSE.whatsapp}`,
      chips: [{ label: "Open WhatsApp" }, { label: "Browse products" }],
    });
  }
}
