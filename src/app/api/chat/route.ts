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
    // Cart follow-up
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

  // STEP 1: Search product catalog
  const productMatches = await searchProducts(lower);
  if (productMatches.length > 0) {
    const top = productMatches[0];
    const others = productMatches.slice(1, 4);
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

  // STEP 2: Check AI training data
  const training = await db.aiTraining.findMany({ where: { active: true } });
  for (const t of training) {
    const keywords = (t.keywords || "").toLowerCase().split(/[,\s]+/).filter(Boolean);
    if (keywords.some((k) => k.length > 2 && lower.includes(k))) {
      return { reply: t.answer, chips: [{ label: "Browse products" }, { label: "Get quote on WhatsApp" }] };
    }
  }

  // STEP 3: AI general fallback — real human-like, multi-language
  return await aiFallback(message, history, lang, langName);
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

  const products = await db.product.findMany({ where: { active: true }, take: 60 });
  const catalog = products.map((p) => `- ${p.name} (${p.model}): ${p.shortDesc} | Capacity: ${p.capacity} | Power: ${p.power} | ID: ${p.id}`).join("\n");

  const systemPrompt = `You are VTSE Assistant — a warm, professional AI for Vishvakarma Techno Steel Equipments, a commercial kitchen equipment manufacturer in Rajkot, Gujarat, India.

LANGUAGE RULES (CRITICAL):
- ALWAYS respond in the SAME language the user uses
- User is writing in ${langName} — you MUST respond ONLY in ${langName}
- NEVER respond in English if the user typed in ${langName}
- If user types mixed languages, respond in the dominant language

PRODUCT KNOWLEDGE:
- 55+ commercial kitchen machines (SS 304, up to 40% energy savings)
- 1-year warranty (motor: 2 years), free installation across India
- Made in India, ISO 9001:2015 certified, Rajkot Gujarat

RESPONSE RULES:
- Keep responses SHORT (2-5 sentences)
- Recommend SPECIFIC machines with model numbers
- Mention 'Quote on Request' for pricing
- Be warm and helpful like a real salesperson
- NEVER repeat yourself
- Remember conversation context
- NEVER say "As an AI" — you are a VTSE team member

CONTACT INFO:
- Call: ${VTSE.phone}
- WhatsApp: ${VTSE.whatsapp}
- Email: ${VTSE.email}
- Location: Rajkot, Gujarat, India

PRODUCT CATALOG:
${catalog}`;

  const messages = [
    { role: "system", content: systemPrompt },
    ...history.slice(-10).map((m) => ({ role: m.role, content: m.content })),
    { role: "user", content: message },
  ];

  try {
    const completion = await zai.chat.completions.create({
      model: "glm-4-flash",
      messages: messages as any,
      temperature: 0.7,
      max_tokens: 200,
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
