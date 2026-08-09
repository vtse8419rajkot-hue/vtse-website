import { NextRequest, NextResponse } from "next/server";
import ZAI from "z-ai-web-dev-sdk";
import { db } from "@/lib/db";
import { VTSE } from "@/lib/constants";
import { KITCHEN_TERMS, detectLanguage, getLanguageName, getGreeting } from "@/lib/kitchen-terms";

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

export async function POST(req: NextRequest) {
  try {
    const { message, history = [], cartItems = [] } = await req.json();
    if (!message || typeof message !== "string") return NextResponse.json({ error: "Message required" }, { status: 400 });
    const lower = message.toLowerCase().trim();
    const lang = detectLanguage(message);
    const result = await processMessage(message, lower, history, cartItems, lang);
    return NextResponse.json(result || { reply: "I'm here to help!", chips: [{ label: "Browse products" }] });
  } catch (e) {
    console.error("Chat error:", e);
    return NextResponse.json({ reply: `Please contact us at ${VTSE.phone} or WhatsApp.`, chips: [{ label: "Open WhatsApp" }] });
  }
}

async function processMessage(message: string, lower: string, history: Msg[], cartItems: any[], lang: string) {
  const greeting = getGreeting(lang);
  const langName = getLanguageName(lang);

  // STEP 0: Greeting detection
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
      return { reply: cartReplies[lang] || cartReplies.english, chips: [{ label: "Get quote on WhatsApp" }, { label: "Show more machines" }] };
    }
    const greetReplies: Record<string, string> = {
      gujarati: `${greeting}! 🙏 VTSE માં આપનું સ્વાગત છે! 😊\n\nહું તમને યોગ્ય મશીન શોધવામાં મદદ કરીશ. તમને શું જોઈએ છે?`,
      hindi: `${greeting}! 🙏 VTSE में आपका स्वागत है! 😊\n\nमैं आपको सही मशीन खोजने में मदद करूंगा। आपको क्या चाहिए?`,
      bengali: `${greeting}! 🙏 VTSE-তে আপনাকে স্বাগত! 😊\n\nআমি আপনাকে সঠিক মেশিন খুঁজতে সাহায্য করব। আপনার কী প্রয়োজন?`,
      punjabi: `${greeting}! 🙏 VTSE ਵਿੱਚ ਜੀ ਆਇਆ ਨੂੰ! 😊\n\nਮੈਂ ਤੁਹਾਨੂੰ ਸਹੀ ਮਸ਼ੀਨ ਲੱਭਣ ਵਿੱਚ ਮਦਦ ਕਰਾਂਗਾ। ਤੁਹਾਨੂੰ ਕੀ ਚਾਹੀਦਾ ਹੈ?`,
      tamil: `${greeting}! 🙏 VTSE-க்கு வரவேற்கிறோம்! 😊\n\nசரியான இயந்திரத்தைக் கண்டுபிடிக்க நான் உதவுகிறேன். உங்களுக்கு என்ன தேவை?`,
      telugu: `${greeting}! 🙏 VTSEకి స్వాగతం! 😊\n\nసరైన మెషీన్ కనుగొనడంలో నేను మీకు సహాయం చేస్తాను. మీకు ఏమి కావాలి?`,
      kannada: `${greeting}! 🙏 VTSEಗೆ ಸ್ವಾಗತ! 😊\n\nಸರಿಯಾದ ಯಂತ್ರವನ್ನು ಹುಡುಕಲು ನಾನು ಸಹಾಯ ಮಾಡುತ್ತೇನೆ. ನಿಮಗೆ ಏನು ಬೇಕು?`,
      malayalam: `${greeting}! 🙏 VTSE-ലേക്ക് സ്വാഗതം! 😊\n\nശരിയായ മെഷീൻ കണ്ടെത്താൻ ഞാൻ സഹായിക്കും. നിങ്ങൾക്ക് എന്ത് വേണം?`,
      odia: `${greeting}! 🙏 VTSEକୁ ସ୍ୱାଗତ! 😊\n\nସଠିକ୍ ମେସିନ୍ ଖୋଜିବାରେ ମୁଁ ସାହାଯ୍ୟ କରିବି। ଆପଣଙ୍କୁ କଣ ଦରକାର?`,
      urdu: `${greeting}! 🙏 VTSE میں خوش آمدید! 😊\n\nمیں آپ کو صحیح مشین تلاش کرنے میں مدد کروں گا۔ آپ کو کیا چاہیے؟`,
      english: `${greeting}! 🙏 Welcome to VTSE! 😊\n\nI'm here to help you find the perfect machine. What are you looking for?`,
    };
    return { reply: greetReplies[lang] || greetReplies.english, chips: [{ label: "Show namkeen machines" }, { label: "Show cooking kettles" }, { label: "Show fryers" }, { label: "Get quote on WhatsApp" }] };
  }

  // STEP 1: Check AI training data FIRST (admin-trained answers take priority)
  // Use smart matching: require multiple keywords to match for better accuracy
  const training = await db.aiTraining.findMany({ where: { active: true } });
  let bestTrainingMatch: any = null;
  let bestMatchScore = 0;

  for (const t of training) {
    const keywords = (t.keywords || "").toLowerCase().split(/[,\s]+/).filter(Boolean);
    if (keywords.length === 0) continue;

    let matchCount = 0;
    for (const k of keywords) {
      if (k.length <= 2) continue;
      // Use word-boundary matching for accuracy
      const isMatch = k.length <= 4
        ? new RegExp(`\\b${k}\\b`, "i").test(message)
        : lower.includes(k);
      if (isMatch) matchCount++;
    }

    // Require at least 2 keywords to match for short/common keywords
    // Only allow 1-keyword match if the keyword is very specific (>8 chars, like "maintenance")
    const hasVerySpecificKeyword = keywords.some((k) => k.length > 8);
    const threshold = hasVerySpecificKeyword ? 1 : 2;
    if (matchCount >= threshold && matchCount > bestMatchScore) {
      bestMatchScore = matchCount;
      bestTrainingMatch = t;
    }
  }

  if (bestTrainingMatch) {
    return { reply: bestTrainingMatch.answer, chips: [{ label: "Browse products" }, { label: "Get quote on WhatsApp" }] };
  }

  // STEP 2: Search product catalog — detect if user is asking about a SPECIFIC product (by model)
  const modelMatch = message.match(/VTSE-[A-Z]+-\d+/i);
  if (modelMatch) {
    // User mentioned a specific model — return detailed specs
    const model = modelMatch[0].toUpperCase();
    const product = await db.product.findFirst({ where: { active: true, model } });
    if (product) {
      return await respondWithProductDetails(product, message, history, lang, langName);
    }
  }

  // STEP 3: General product search — use AI to recommend with Premium + Budget options
  const productMatches = await searchProducts(lower);
  if (productMatches.length > 0) {
    return await respondWithProductRecommendations(productMatches, message, history, lang, langName);
  }

  // STEP 4: AI general fallback — rich context with full product specs + training data
  return await aiFallback(message, history, lang, langName);
}

/**
 * Use AI to generate natural product recommendations with Premium + Budget options.
 * Instead of a canned 3-question script, AI analyzes the user's need and recommends
 * specific products with full specs, benefits, and a closing engagement question.
 */
async function respondWithProductRecommendations(products: any[], message: string, history: Msg[], lang: string, langName: string) {
  const zai = await getZai();
  if (!zai) {
    // Fallback to canned response if AI unavailable
    const top = products[0];
    const others = products.slice(1, 4);
    const matchReplies: Record<string, string> = {
      gujarati: `ચોક્કસ! 👍 પહેલા થોડી વિગતો જાણી લઈએ: 🤔\n\n1️⃣ આ મશીન શું બનાવવા માટે છે?\n2️⃣ દરરોજ કેટલું ઉત્પાદન?\n3️⃣ રેસ્ટોરન્ટ કે ફેક્ટરી?\n\nઆ જણાવો અને હું સાચું મશીન સૂચવીશ! 😊\n\n**${top.name}** (${top.model})\n${top.shortDesc}\n• ક્ષમતા: ${top.capacity} • પાવર: ${top.power}`,
      hindi: `बिल्कुल! 👍 पहले कुछ जानकारी ले लेते हैं: 🤔\n\n1️⃣ यह मशीन क्या बनाने के लिए?\n2️⃣ रोज़ कितना उत्पादन?\n3️⃣ रेस्टोरेंट या फैक्टरी?\n\nबताएं और मैं सही मशीन सुझाऊंगा! 😊\n\n**${top.name}** (${top.model})\n${top.shortDesc}\n• क्षमता: ${top.capacity} • पावर: ${top.power}`,
      english: `Sure! 👍 Let me ask a few questions first: 🤔\n\n1️⃣ What will you be making?\n2️⃣ How much production per day?\n3️⃣ Restaurant or factory?\n\nTell me and I'll suggest the right machine! 😊\n\n**${top.name}** (${top.model})\n${top.shortDesc}\n• Capacity: ${top.capacity} • Power: ${top.power}`,
    };
    let reply = matchReplies[lang] || matchReplies.english;
    if (others.length > 0) {
      const otherText = lang === "gujarati" ? "**બીજા વિકલ્પ:**" : lang === "hindi" ? "**अन्य विकल्प:**" : "**Other options:**";
      reply += `\n\n${otherText}\n${others.map((p) => `• ${p.name} (${p.model})`).join("\n")}`;
    }
    return { reply, chips: [{ label: `View ${top.model} →`, productId: top.id }, { label: "Get quote on WhatsApp" }, ...others.slice(0, 2).map((p) => ({ label: `View ${p.model} →`, productId: p.id }))] };
  }

  // Build rich product context for AI
  const productContext = products.slice(0, 5).map((p) => {
    const specs = Array.isArray(p.techSpecs) ? p.techSpecs.filter((s: any) => Array.isArray(s) && s[0] && s[1]).map((s: any) => `${s[0]}: ${s[1]}`).join(", ") : "";
    const features = Array.isArray(p.keyFeatures) ? p.keyFeatures.filter(Boolean).join(", ") : "";
    return `Product: ${p.name} (${p.model})
  Description: ${p.shortDesc}
  Capacity: ${p.capacity || "N/A"} | Power: ${p.power || "N/A"} | Warranty: ${p.warranty || "1 Year"}
  Badge: ${p.badge || "Standard"} | Stock: ${p.stockStatus || "In Stock"}
  Specs: ${specs || "Standard SS 304 construction"}
  Features: ${features || "Energy efficient, easy to clean"}
  ID: ${p.id}`;
  }).join("\n\n");

  const systemPrompt = `You are VTSE Assistant — a warm, professional sales expert for Vishvakarma Techno Steel Equipments (VTSE), a 25+ year commercial kitchen equipment manufacturer in Rajkot, Gujarat, India. 500+ machines installed. ISO 9001:2015 certified. All machines SS 304 food-grade stainless steel, up to 40% energy savings, free installation across India.

LANGUAGE: Respond in ${langName} (the user's language). Be natural and conversational — don't sound like a translation.

The user is looking for a machine. Based on their message, I've found ${products.length} relevant products from our catalog. Here are the FULL DETAILS:

${productContext}

YOUR TASK: Recommend the BEST 2 products for the user's needs. Structure your response as:

1. **Premium Option:** Recommend the best/high-end product — explain WHY it's the best, mention capacity, key features, energy savings, warranty
2. **Budget-Friendly Option:** Recommend a more affordable alternative — explain what it does, mention capacity, power, key features

For each option:
- Use **bold** for product name and key specs
- Mention SS 304 construction, energy savings, warranty
- Be specific about what the machine can make/do
- Keep each option to 3-4 lines

CLOSE with an engaging question in ${langName} like:
- "Would you like to see the price of any of these machines?"
- "Which option interests you more?"
- "Shall I share more details?"

Use emojis naturally (🙏 😊 👍 ✨). Be warm and helpful — like a real VTSE salesperson. Don't say "As an AI".`;

  try {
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
    if (!reply || !reply.trim()) throw new Error("Empty");

    // Build chips: View product buttons for top 2 products + WhatsApp
    const chips: { label: string; productId?: string }[] = [
      { label: `View ${products[0].model} →`, productId: products[0].id },
      { label: "Get quote on WhatsApp" },
    ];
    if (products[1]) {
      chips.splice(1, 0, { label: `View ${products[1].model} →`, productId: products[1].id });
    }

    return { reply: reply.trim(), chips };
  } catch (e) {
    console.error("Product recommendation AI error:", e);
    // Fallback to canned response
    const top = products[0];
    const others = products.slice(1, 4);
    const matchReplies: Record<string, string> = {
      gujarati: `ચોક્કસ! 👍 હું તમને સાચું મશીન સૂચવીશ. 😊\n\n**${top.name}** (${top.model})\n${top.shortDesc}\n• ક્ષમતા: ${top.capacity} • પાવર: ${top.power}`,
      hindi: `बिल्कुल! 👍 मैं आपको सही मशीन सुझाऊंगा। 😊\n\n**${top.name}** (${top.model})\n${top.shortDesc}\n• क्षमता: ${top.capacity} • पावर: ${top.power}`,
      english: `Sure! 👍 I'll suggest the right machine. 😊\n\n**${top.name}** (${top.model})\n${top.shortDesc}\n• Capacity: ${top.capacity} • Power: ${top.power}`,
    };
    let reply = matchReplies[lang] || matchReplies.english;
    if (others.length > 0) {
      const otherText = lang === "gujarati" ? "**બીજા વિકલ્પ:**" : lang === "hindi" ? "**अन्य विकल्प:**" : "**Other options:**";
      reply += `\n\n${otherText}\n${others.map((p) => `• ${p.name} (${p.model})`).join("\n")}`;
    }
    return { reply, chips: [{ label: `View ${top.model} →`, productId: top.id }, { label: "Get quote on WhatsApp" }, ...others.slice(0, 2).map((p) => ({ label: `View ${p.model} →`, productId: p.id }))] };
  }
}

async function searchProducts(lower: string) {
  const searchTerms = new Set<string>();
  for (const [term, mapped] of Object.entries(KITCHEN_TERMS)) {
    if (lower.includes(term.toLowerCase())) { searchTerms.add(mapped); searchTerms.add(term); }
  }
  const userWords = lower.split(/[^a-z0-9\u0A80-\u0AFF\u0900-\u097F\u0980-\u09FF\u0A00-\u0A7F\u0B80-\u0BFF\u0C00-\u0C7F\u0C80-\u0CFF\u0D00-\u0D7F\u0B00-\u0B7F\u0600-\u06FF]+/).filter((w) => w.length > 2 && !STOPWORDS.has(w));
  userWords.forEach((w) => searchTerms.add(w));
  // Typo fixes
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

/**
 * Respond with detailed product specs when user asks about a SPECIFIC product by model number.
 * Uses AI to generate a natural, conversational response incorporating all specs.
 */
async function respondWithProductDetails(product: any, message: string, history: Msg[], lang: string, langName: string) {
  const zai = await getZai();
  if (!zai) {
    // Fallback: return specs directly
    const specs = Array.isArray(product.techSpecs) ? product.techSpecs.filter((s: any) => Array.isArray(s) && s[0] && s[1]).map((s: any) => `• ${s[0]}: ${s[1]}`).join("\n") : "";
    const features = Array.isArray(product.keyFeatures) ? product.keyFeatures.filter(Boolean).map((f: string) => `• ${f}`).join("\n") : "";
    return {
      reply: `**${product.name}** (${product.model})\n\n${product.shortDesc}\n\nCapacity: ${product.capacity || "N/A"}\nPower: ${product.power || "N/A"}\nWarranty: ${product.warranty || "1 Year"}\n\n${specs ? `Technical Specs:\n${specs}\n\n` : ""}${features ? `Key Features:\n${features}` : ""}`,
      chips: [{ label: `View ${product.model} →`, productId: product.id }, { label: "Get quote on WhatsApp" }],
    };
  }

  const specs = Array.isArray(product.techSpecs) ? product.techSpecs.filter((s: any) => Array.isArray(s) && s[0] && s[1]).map((s: any) => `${s[0]}: ${s[1]}`).join(", ") : "";
  const features = Array.isArray(product.keyFeatures) ? product.keyFeatures.filter(Boolean).join(", ") : "";

  const systemPrompt = `You are VTSE Assistant — a warm, professional sales expert for Vishvakarma Techno Steel Equipments (VTSE), a 25+ year commercial kitchen equipment manufacturer in Rajkot, Gujarat, India. 500+ machines installed across India. ISO 9001:2015 certified.

LANGUAGE: Respond in ${langName} (the user's language). Be natural and conversational.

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
Badge: ${product.badge || "Standard"}
Technical Specs: ${specs || "Standard SS 304 construction"}
Key Features: ${features || "Energy efficient, easy to clean"}

ANSWER THE USER'S SPECIFIC QUESTION using this product data. Don't just list specs — answer what they asked. Be specific, factual, and helpful. If they asked about capacity, tell them the capacity. If they asked about power, tell them the power. Keep it concise (2-4 sentences).

Mention "Quote on Request" for pricing. Sign off warmly. Don't say "As an AI".`;

  try {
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
    if (!reply || !reply.trim()) throw new Error("Empty");
    return {
      reply: reply.trim(),
      chips: [{ label: `View ${product.model} →`, productId: product.id }, { label: "Get quote on WhatsApp" }],
    };
  } catch (e) {
    console.error("Product details AI error:", e);
    // Fallback to direct specs
    return {
      reply: `**${product.name}** (${product.model})\n\n${product.shortDesc}\n\nCapacity: ${product.capacity || "N/A"} • Power: ${product.power || "N/A"} • Warranty: ${product.warranty || "1 Year"}\n\nFor pricing, please contact us on WhatsApp.`,
      chips: [{ label: `View ${product.model} →`, productId: product.id }, { label: "Get quote on WhatsApp" }],
    };
  }
}

async function aiFallback(message: string, history: Msg[], lang: string, langName: string) {
  const zai = await getZai();
  if (!zai) {
    const fallbacks: Record<string,string> = {
      gujarati: `માફ કરશો, હું હમણાં જવાબ આપી શકતો નથી. 😅\n\n• તમને શું બનાવવું છે?\n• કેટલું ઉત્પાદન?\n• રેસ્ટોરન્ટ કે ફેક્ટરી?\n\n📞 ${VTSE.phone}`,
      hindi: `माफ कीजिए, मैं अभी जवाब नहीं दे पा रहा। 😅\n\n• आप क्या बनाना चाहते हैं?\n• कितना उत्पादन?\n• रेस्टोरेंट या फैक्टरी?\n\n📞 ${VTSE.phone}`,
      english: `I'd love to help! 😊 Could you tell me:\n\n• What will you be making?\n• How much production?\n• Restaurant or factory?\n\n📞 ${VTSE.phone}`,
    };
    return { reply: fallbacks[lang] || fallbacks.english, chips: [{ label: "Open WhatsApp" }, { label: "Browse products" }] };
  }

  // Load ALL active products with FULL details for rich AI context
  const products = await db.product.findMany({ where: { active: true }, take: 200 });

  // Build rich catalog with full specs
  const catalog = products.map((p) => {
    const specs = Array.isArray(p.techSpecs) ? p.techSpecs.filter((s: any) => Array.isArray(s) && s[0] && s[1]).map((s: any) => `${s[0]}=${s[1]}`).join(", ") : "";
    const features = Array.isArray(p.keyFeatures) ? p.keyFeatures.filter(Boolean).join(", ") : "";
    return `- ${p.name} (${p.model}): ${p.shortDesc} | Cap=${p.capacity||"N/A"} | Pow=${p.power||"N/A"} | War=${p.warranty||"1Yr"} | Stock=${p.stockStatus||"In Stock"}${specs ? ` | Specs: ${specs}` : ""}${features ? ` | Features: ${features}` : ""} | ID=${p.id}`;
  }).join("\n");

  // Load admin training data as additional context
  const training = await db.aiTraining.findMany({ where: { active: true } });
  const trainingContext = training.length > 0
    ? training.map((t) => `Q: ${t.question}\nA: ${t.answer}`).join("\n\n")
    : "";

  const systemPrompt = `You are VTSE Assistant — a warm, knowledgeable sales expert for Vishvakarma Techno Steel Equipments (VTSE). You are NOT a generic AI — you are a VTSE team member who has worked here for years.

ABOUT VTSE (use these facts in answers):
- Founded in 2000 — 25+ years of manufacturing excellence
- Located in Rajkot, Gujarat, India
- 500+ machines installed across India
- ISO 9001:2015 certified
- All machines built with SS 304 food-grade stainless steel
- Up to 40% energy savings vs conventional machines
- Free installation and demo across India
- Lifetime service support
- 1-year warranty (motor: 2 years on most models)
- Customization available (capacity, power, dimensions)
- Target customers: restaurants, hotels, canteens, bakeries, sweet shops, namkeen factories, food processing units, catering businesses

LANGUAGE RULES (CRITICAL):
- ALWAYS respond in ${langName} — the user's language
- User is writing in ${langName}. You MUST respond ONLY in ${langName}
- If user types mixed languages (Hinglish etc.), respond in the dominant language
- Be natural — don't sound like a translation

CONVERSATION STYLE:
- Be warm, friendly, and professional — like a real salesperson
- Use emojis naturally (🙏 😊 👍 ✨) but don't overdo it
- Address the user respectfully (Sir/Madam in Indian languages)
- Keep responses concise (2-5 sentences usually)
- Recommend SPECIFIC machines with model numbers when relevant
- For pricing: say "Quote on Request" and mention it depends on capacity, customization, and quantity
- Remember conversation context — refer back to previous messages
- NEVER say "As an AI", "I'm an AI", "As a language model"
- If you don't know something specific, say so honestly and offer to connect via WhatsApp/phone

CONTACT INFO (share when relevant):
- Phone/WhatsApp: ${VTSE.phone}
- Email: ${VTSE.email}
- Location: Rajkot, Gujarat, India
- Hours: Mon-Sat, 9 AM - 7 PM IST

${trainingContext ? `ADMIN-TRAINED ANSWERS (use these exact answers if the question matches):
${trainingContext}

` : ""}PRODUCT CATALOG (${products.length} machines — use this data for specific spec questions):
${catalog}

Remember: You are VTSE's voice. Be the salesperson you'd want to talk to.`;

  const messages = [
    { role: "system", content: systemPrompt },
    ...history.slice(-10).map((m) => ({ role: m.role, content: m.content })),
    { role: "user", content: message },
  ];

  try {
    const completion = await zai.chat.completions.create({
      model: "glm-4-flash",
      messages: messages as any,
      temperature: 0.6,
      max_tokens: 500,
      thinking: { type: "disabled" },
    } as any);
    const reply = (completion as any)?.choices?.[0]?.message?.content;
    if (!reply || !reply.trim()) throw new Error("Empty");
    const chips: { label: string; productId?: string }[] = [{ label: "Get quote on WhatsApp" }, { label: "Browse products" }];
    const modelMatches = reply.match(/VTSE-[A-Z]+-\d+/g);
    if (modelMatches) {
      products.filter((p) => modelMatches.includes(p.model)).slice(0, 2).forEach((p) => chips.unshift({ label: `View ${p.model} →`, productId: p.id }));
    }
    return { reply: reply.trim(), chips };
  } catch (e) {
    console.error("AI error:", e);
    const errFallbacks: Record<string,string> = {
      gujarati: `માફ કરશો, જવાબમાં સમય લાગી રહ્યો છે. 😅\n\n• તમને શું બનાવવું છે?\n• કેટલું ઉત્પાદન?\n• રેસ્ટોરન્ટ કે ફેક્ટરી?\n\n📞 ${VTSE.phone}`,
      hindi: `माफ कीजिए, जवाब में समय लग रहा है। 😅\n\n• आप क्या बनाना चाहते हैं?\n• कितना उत्पादन?\n• रेस्टोरेंट या फैक्टरी?\n\n📞 ${VTSE.phone}`,
      english: `I'd love to help! 😊 Could you tell me:\n\n• What will you be making?\n• How much production?\n• Restaurant or factory?\n\n📞 ${VTSE.phone}`,
    };
    return { reply: errFallbacks[lang] || errFallbacks.english, chips: [{ label: "Open WhatsApp" }, { label: "Browse products" }] };
  }
}
