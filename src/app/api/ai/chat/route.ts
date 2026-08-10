import { NextRequest, NextResponse } from "next/server";
import ZAI from "z-ai-web-dev-sdk";
import { db } from "@/lib/db";
import { VTSE } from "@/lib/constants";
import { KITCHEN_TERMS, detectLanguage, getLanguageName, getGreeting } from "@/lib/kitchen-terms";
import { getAITraining, buildSystemPrompt, buildCatalog } from "@/lib/ai-settings";

export const runtime = "nodejs";
export const maxDuration = 60;
export const dynamic = "force-dynamic";

interface Msg { role: string; content: string; }

const STOPWORDS = new Set([
  "the","a","an","is","are","was","were","be","been","have","has","had","do","does","did",
  "will","would","could","should","may","might","can","i","you","he","she","it","we","they",
  "me","him","her","us","them","my","your","his","its","our","their","this","that","these",
  "those","and","or","but","in","on","at","to","for","of","with","by","from","up","about",
  "how","what","when","where","why","who","which","hello","hi","hey","namaste","namaskar",
  "please","thanks","thank","tell","show","give","get","want","need","like","know","see",
  "good","bad","ok","okay","yes","no","not","very","just","also","there","here","now","then",
  "so","if","as","than","too","more","some","any","all","each","every","both","few","many",
  "much","help","about","company","your","name","who","are","you","one","machine","che","thase",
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
    const body = await req.json();
    const { messages, cartItems = [] } = body as { messages: Msg[]; cartItems?: any[] };

    // Support both new format (messages array) and old format (message + history) for backward compat
    let msgs: Msg[];
    if (messages && Array.isArray(messages) && messages.length > 0) {
      msgs = messages;
    } else {
      const { message, history = [] } = body as any;
      if (!message) return NextResponse.json({ error: "messages array or message string required" }, { status: 400 });
      msgs = [...history, { role: "user", content: message }];
    }

    const lastUserMsg = [...msgs].reverse().find((m) => m.role === "user");
    if (!lastUserMsg) return NextResponse.json({ error: "No user message found" }, { status: 400 });
    const message = lastUserMsg.content;
    const lower = message.toLowerCase().trim();
    const lang = detectLanguage(message);
    const langName = getLanguageName(lang);
    const greeting = getGreeting(lang);

    // STEP 0: Greeting + Introduction detection (works without AI — production fallback)
    const greetings = ["hello","hi","hey","namaste","namaskar","kem cho","kemcho","good morning","suprabhat"];
    const isGreeting = greetings.some((g) => lower === g || lower.startsWith(g + " ") || lower.startsWith(g + "!"));
    const isRegionalGreeting = /નમસ્તે|કેમ છો|नमस्ते|नमस्कार|कैसे हो|வணக்கம்|నమస్తే|ನಮಸ್ಕಾರ|നമസ്കാരം|ਸਤ ਸ੍ਰੀ ਅਕਾਲ|নমস্কার|ନମସ୍କାର|السلام/.test(message);

    // Detect introductions (my name is, I am, I'm, mera naam, maru naam, etc.)
    // Cover common Gujarati/Hindi transliterations: maru name, maru naam, mara naam, mero naam, mera naam, mera name
    const introPatterns = [
      /\bmy name is\b/i, /\bi am\b/i, /\bi'm\b/i, /\bthis is\b/i,
      /\bmera naam\b/i, /\bmera name\b/i, /\bmero naam\b/i, /\bmero name\b/i,
      /\bmaru naam\b/i, /\bmaru name\b/i, /\bmara naam\b/i, /\bmara name\b/i,
      /\bhamro naam\b/i, /\bhamro name\b/i, /\bamar naam\b/i, /\bamar name\b/i,
      /\bनाम\s*[:\-]?\s*\w+/i, /\bનામ\s*[:\-]?\s*\w+/i, /\bਨਾਮ\s*[:\-]?\s*\w+/i,
      /\bনাম\s*[:\-]?\s*\w+/i, /\bபெயர்\s*[:\-]?\s*\w+/i, /\bపేరు\s*[:\-]?\s*\w+/i,
    ];
    const isIntroduction = introPatterns.some((p) => p.test(message));

    // Extract name from introduction — broad pattern covering all transliterations
    let extractedName = "";
    const nameMatch = message.match(/(?:my name is|i am|i'm|this is|mera naam|mera name|mero naam|mero name|maru naam|maru name|mara naam|mara name|hamro naam|hamro name|amar naam|amar name|naam|name)\s*[:\-]?\s+([a-zA-Z]+)/i);
    if (nameMatch && nameMatch[1]) {
      const name = nameMatch[1].charAt(0).toUpperCase() + nameMatch[1].slice(1).toLowerCase();
      const notNames = ["a","an","the","from","and","looking","running","have","want","need","interested","based","living","working","into","che","hai","thase","thay","hu","me","i","my"];
      if (!notNames.includes(name.toLowerCase()) && name.length > 1) {
        extractedName = name;
      }
    }

    // Detect location (Indian cities)
    const locationMatch = message.match(/\b(surat|rajkot|mumbai|delhi|ahmedabad|vadodara|baroda|pune|bangalore|bengaluru|chennai|hyderabad|kolkata|jaipur|indore|bhopal|nashik|nagpur|kanpur|lucknow|patna|jamnagar|junagadh|gandhinagar|bhavnagar|morbi|gondal|jetpur|botad|veraval|porbandar|amreli|anand|nadiad|bharuch|valsad|vapi|navsari|mahesana|palanpur|patan|godhra|dahod|limbdi|wadhwan|morvi|wankaner)\b/i);
    let extractedLocation = "";
    if (locationMatch && locationMatch[1]) {
      extractedLocation = locationMatch[1].charAt(0).toUpperCase() + locationMatch[1].slice(1).toLowerCase();
    }

    // If greeting OR introduction, respond conversationally (NO machine suggestions)
    // Word limit 15 to catch introductions like "hello my name is Jatin and I live in Surat"
    if ((isGreeting || isRegionalGreeting || isIntroduction) && message.split(/\s+/).length <= 15) {
      if (cartItems && cartItems.length > 0) {
        const cartList = cartItems.map((c: any) => `• ${c.name} (${c.model})`).join("\n");
        const cartReplies: Record<string, string> = {
          gujarati: `${greeting}! 🙏 VTSE માં પાછા સ્વાગત છે! 😊\n\nતમારા કાર્ટમાં ${cartItems.length} મશીન છે:\n${cartList}\n\nભાવ માટે WhatsApp પર સંપર્ક કરો! 🤔`,
          hindi: `${greeting}! 🙏 VTSE में वापस स्वागत है! 😊\n\nआपके कार्ट में ${cartItems.length} मशीन हैं:\n${cartList}\n\nकीमत के लिए WhatsApp पर संपर्क करें! 🤔`,
          english: `${greeting}! 🙏 Welcome back to VTSE! 😊\n\nYou have ${cartItems.length} machine(s) in cart:\n${cartList}\n\nWant a quote? 🤔`,
        };
        return NextResponse.json({ reply: cartReplies[lang] || cartReplies.english, chips: [{ label: "Get quote on WhatsApp" }, { label: "Show more machines" }] });
      }
      const namePart = extractedName ? ` ${extractedName}` : "";
      const locationPart = extractedLocation ? ` ${extractedLocation} is a wonderful city!` : "";

      // Detect business context (factory, restaurant, hotel, catering, etc.)
      const hasFactory = /\bfactory|factory\b|\bkanju\b|\bkarkhana\b/i.test(message) || /ફેક્ટરી|કારખાનું|फ़ैक्टरी|कारखाना/.test(message);
      const hasRestaurant = /\brestaurant|hotel|cafe|canteen\b/i.test(message) || /રેસ્ટોરન્ટ|હોટેલ|रेस्टोरेंट|होटल/.test(message);
      const businessContextPart = hasFactory
        ? (lang === "gujarati" ? " તમારી ફેક્ટરી વિશે વધુ જાણીએ?" : lang === "hindi" ? " आपकी फैक्टरी के बारे में और बताएं?" : " Tell me more about your factory!")
        : hasRestaurant
        ? (lang === "gujarati" ? " તમારા રેસ્ટોરન્ટ વિશે જાણીએ?" : lang === "hindi" ? " आपके रेस्टोरेंट के बारे में बताएं?" : " Tell me about your restaurant!")
        : "";

      const greetReplies: Record<string, string> = {
        gujarati: `${greeting}${namePart}! 🙏 તમને મળીને આનંદ થયો!${locationPart}${businessContextPart}\n\nતમે શું બનાવો છો? દરરોજ કેટલું ઉત્પાદન છે?`,
        hindi: `${greeting}${namePart}! 🙏 आपसे मिलकर खुशी हुई!${locationPart}${businessContextPart}\n\nआप क्या बनाते हैं? रोज़ कितना उत्पादन है?`,
        english: `${greeting}${namePart}! 🙏 Great to connect with you!${locationPart}${businessContextPart}\n\nWhat food products do you make? What's your daily production capacity?`,
      };
      return NextResponse.json({
        reply: greetReplies[lang] || greetReplies.english,
        chips: [{ label: "Show namkeen machines" }, { label: "Show cooking kettles" }, { label: "Show fryers" }, { label: "Get quote on WhatsApp" }],
      });
    }

    // STEP 1: Check admin training data (AITraining table — old Q&A pairs)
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
        const zai = await getZai();
        if (zai) {
          try {
            const specs = Array.isArray(product.techSpecs) ? product.techSpecs.filter((s: any) => Array.isArray(s) && s[0] && s[1]).map((s: any) => `${s[0]}: ${s[1]}`).join(", ") : "";
            const features = Array.isArray(product.keyFeatures) ? product.keyFeatures.filter(Boolean).join(", ") : "";
            const aiTraining = await getAITraining();
            const systemPrompt = buildSystemPrompt(aiTraining, `${product.name} (${product.model}): ${product.shortDesc} | Cap=${product.capacity||"N/A"} | Pow=${product.power||"N/A"} | War=${product.warranty||"1Yr"} | Specs: ${specs} | Features: ${features} | ID=${product.id}`);

            const completion = await zai.chat.completions.create({
              model: "glm-4-flash",
              messages: [
                { role: "system", content: systemPrompt + `\n\nThe user is asking about a SPECIFIC product. Answer using the product details above. Be specific and factual.` },
                ...msgs.slice(-10).map((m) => ({ role: m.role === "assistant" ? "assistant" : "user", content: m.content })),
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

      const zai = await getZai();
      if (zai) {
        try {
          const [aiTraining, products] = await Promise.all([getAITraining(), db.product.findMany({ where: { active: true }, take: 200 })]);
          const catalog = buildCatalog(products);
          const systemPrompt = buildSystemPrompt(aiTraining, catalog);

          const completion = await zai.chat.completions.create({
            model: "glm-4-flash",
            messages: [
              { role: "system", content: systemPrompt },
              ...msgs.slice(-20).map((m) => ({ role: m.role === "assistant" ? "assistant" : "user", content: m.content })),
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

      // Fallback: canned response with product details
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
    const [aiTraining, products] = await Promise.all([
      getAITraining(),
      db.product.findMany({ where: { active: true }, take: 200 }),
    ]);

    const catalog = buildCatalog(products);
    const systemPrompt = buildSystemPrompt(aiTraining, catalog);

    // Add training Q&A pairs as additional context
    const trainingContext = training.length > 0
      ? `\n\n=== ADMIN-TRAINED Q&A ===\nUse these answers as reference, adapt naturally:\n${training.map((t) => `Q: ${t.question}\nA: ${t.answer}`).join("\n\n")}`
      : "";
    const cartContext = cartItems && cartItems.length > 0
      ? `\n\n=== USER'S CART ===\n${cartItems.length} items: ${cartItems.map((c: any) => `${c.name} (${c.model})`).join(", ")}`
      : "";
    const fullSystemPrompt = systemPrompt + trainingContext + cartContext;

    const sdkMessages = [
      { role: "system", content: fullSystemPrompt },
      ...msgs.slice(-20).map((m) => ({ role: m.role === "assistant" ? "assistant" : "user", content: m.content })),
    ];

    try {
      const completion = await zai.chat.completions.create({
        model: "glm-4-flash",
        messages: sdkMessages as any,
        temperature: 0.7,
        max_tokens: 800,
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
