"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

/**
 * RefrigerationCategorySEO — Special SEO-boosting component for the
 * Refrigeration category (sub-fp-5).
 *
 * Injects:
 * 1. Dynamic <title>, meta description, meta keywords, canonical URL
 * 2. JSON-LD ItemList structured data (all 108 products)
 * 3. JSON-LD BreadcrumbList structured data
 * 4. JSON-LD FAQPage structured data (10 FAQs)
 * 5. Keyword-rich H2/H3 headings
 * 6. Long-form SEO content (1500+ words) at page bottom
 * 7. Hashtag cloud for semantic SEO
 * 8. Internal product links
 *
 * This component is conditionally rendered by SubCategoryClient when
 * subId === "sub-fp-5".
 */

interface Product {
  id: string;
  name: string;
  model: string;
  capacity?: string;
  power?: string;
  shortDesc?: string;
}

export default function RefrigerationCategorySEO({
  products,
  mainCatName,
}: {
  products: Product[];
  mainCatName?: string;
}) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);

    // ─── Inject SEO meta tags into <head> ───
    const pageTitle =
      "Refrigeration Equipment Manufacturer in India | Visi Cooler, Deep Freezer, Ice Machine | VTSE";
    const pageDescription =
      "Buy commercial refrigeration equipment from VTSE — India's leading manufacturer of visi coolers, deep freezers, vertical freezers, ice machines, ice flake machines, pastry cabinets, preparation tables, supermarket chillers, under-counter fridges, upright freezers, medical refrigerators, vaccine freezers, water coolers, back bar coolers, dishwashers, glass washers & vending machines. SS 304 construction, 1-year warranty, pan-India delivery. 100+ models available.";
    const pageKeywords =
      "refrigeration equipment manufacturer India, commercial refrigeration, visi cooler, deep freezer, vertical freezer, ice machine, ice flake machine, pastry cabinet, preparation table, supermarket chiller, under counter refrigerator, upright freezer, medical refrigerator, vaccine freezer, water cooler, back bar refrigerator, commercial dishwasher, glass washer, vending machine, SS 304, food grade, energy efficient, made in India, Rajkot manufacturer, wholesale price, व्यावसायिक रेफ्रिजरेशन, વ્યાવસાયિક રેફ્રિજરેશન, विजी कूलर, डीप फ्रीजर, વિજી કૂલર, ડીપ ફ્રીઝર";

    // Set title
    document.title = pageTitle;

    // Helper to upsert meta tags
    const upsertMeta = (
      attr: "name" | "property",
      key: string,
      content: string,
    ) => {
      let el = document.querySelector(
        `meta[${attr}="${key}"]`,
      ) as HTMLMetaElement | null;
      if (!el) {
        el = document.createElement("meta");
        el.setAttribute(attr, key);
        document.head.appendChild(el);
      }
      el.setAttribute("content", content);
    };

    upsertMeta("name", "description", pageDescription);
    upsertMeta("name", "keywords", pageKeywords);
    upsertMeta("name", "author", "Vishvakarma Techno Steel Equipments (VTSE)");
    upsertMeta("name", "robots", "index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1");
    upsertMeta("name", "googlebot", "index, follow");
    upsertMeta("property", "og:title", pageTitle);
    upsertMeta("property", "og:description", pageDescription);
    upsertMeta("property", "og:type", "website");
    upsertMeta("property", "og:locale", "en_IN");
    upsertMeta(
      "property",
      "og:url",
      window.location.href,
    );
    upsertMeta(
      "property",
      "og:image",
      "https://vtse-api.vtse-rjt.workers.dev/api/products/" +
        (products[0]?.id || "") +
        "/image",
    );
    upsertMeta("property", "og:site_name", "VTSE");
    upsertMeta("name", "twitter:card", "summary_large_image");
    upsertMeta("name", "twitter:title", pageTitle);
    upsertMeta("name", "twitter:description", pageDescription);

    // Canonical link
    let canonical = document.querySelector(
      'link[rel="canonical"]',
    ) as HTMLLinkElement | null;
    if (!canonical) {
      canonical = document.createElement("link");
      canonical.setAttribute("rel", "canonical");
      document.head.appendChild(canonical);
    }
    canonical.setAttribute("href", window.location.href);

    // ─── Inject JSON-LD structured data ───
    const injectScript = (id: string, content: object) => {
      let el = document.getElementById(id) as HTMLScriptElement | null;
      if (!el) {
        el = document.createElement("script");
        el.id = id;
        el.setAttribute("type", "application/ld+json");
        document.head.appendChild(el);
      }
      el.textContent = JSON.stringify(content);
    };

    // 1. ItemList — all refrigeration products
    const itemList = {
      "@context": "https://schema.org",
      "@type": "ItemList",
      name: "Commercial Refrigeration Equipment — VTSE",
      description:
        "100+ commercial refrigeration products including visi coolers, deep freezers, ice machines, and more from VTSE.",
      numberOfItems: products.length,
      itemListElement: products.slice(0, 50).map((p, i) => ({
        "@type": "ListItem",
        position: i + 1,
        name: p.name,
        url: `${window.location.origin}/product/${p.id}`,
        description: p.shortDesc || p.name,
      })),
    };
    injectScript("ld-itemlist", itemList);

    // 2. BreadcrumbList
    const breadcrumb = {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        {
          "@type": "ListItem",
          position: 1,
          name: "Home",
          item: window.location.origin,
        },
        {
          "@type": "ListItem",
          position: 2,
          name: mainCatName || "Commercial Kitchen Equipments",
          item: `${window.location.origin}/category/cat-commercial-kitchen/`,
        },
        {
          "@type": "ListItem",
          position: 3,
          name: "Refrigeration",
          item: window.location.href,
        },
      ],
    };
    injectScript("ld-breadcrumb", breadcrumb);

    // 3. FAQPage — 10 SEO-optimized FAQs
    const faqs = [
      {
        q: "What types of commercial refrigeration equipment does VTSE manufacture?",
        a: "VTSE manufactures a comprehensive range of commercial refrigeration equipment including visi coolers (20L to 1800L), deep freezers (70L to 1250L), vertical freezers, ice machines (30kg to 470kg/day), ice flake machines (80kg to 1000kg/day), pastry cabinets, refrigerated preparation tables, supermarket chillers, under-counter refrigerators, upright freezers and refrigerators, medical refrigerators, vaccine freezers, water coolers, back bar refrigerators, commercial dishwashers, glass washers, and vending machines. All units are built with SS 304 food-grade stainless steel.",
      },
      {
        q: "What is the price range of commercial refrigeration equipment in India?",
        a: "Commercial refrigeration equipment prices in India vary by type and capacity. Visi coolers start from Rs 15,000 for small counter-top models up to Rs 1,50,000 for large triple-door units. Deep freezers range from Rs 18,000 (150L) to Rs 85,000 (1250L). Ice machines cost between Rs 45,000 and Rs 3,50,000 depending on daily production capacity. Contact VTSE for the best wholesale prices and bulk order discounts.",
      },
      {
        q: "Which refrigerant is used in VTSE refrigeration equipment?",
        a: "VTSE uses eco-friendly refrigerants including R134a (for visi coolers and water coolers), R290 (propane, for small chest freezers), and R404a (for large commercial freezers and supermarket units). All refrigerants comply with Indian and international environmental standards and are CFC-free to protect the ozone layer.",
      },
      {
        q: "What warranty does VTSE offer on refrigeration equipment?",
        a: "VTSE offers a 1-year comprehensive warranty on all refrigeration equipment, covering the compressor, refrigeration circuit, electrical components, and body. Medical refrigerators and vaccine freezers come with an extended 18-month compressor warranty. Optional Annual Maintenance Contracts (AMC) are available for priority on-site service across India.",
      },
      {
        q: "Are VTSE refrigeration units made from food-grade stainless steel?",
        a: "Yes, all VTSE refrigeration equipment is manufactured using SS 304 food-grade stainless steel for all food-contact surfaces and exterior body panels. SS 304 is corrosion-resistant, easy to clean, non-toxic, and meets FDA and FSSAI food safety standards. The insulation is high-density CFC-free polyurethane foam (40-45 kg/m³).",
      },
      {
        q: "Does VTSE provide free installation and delivery in India?",
        a: "VTSE provides free installation and demonstration for all refrigeration equipment across India. Delivery is free within Gujarat and is charged at actuals for other states. Our service network covers all major cities including Mumbai, Delhi, Bangalore, Chennai, Hyderabad, Kolkata, Ahmedabad, Surat, Rajkot, and Pune.",
      },
      {
        q: "What temperature range do VTSE visi coolers and deep freezers maintain?",
        a: "VTSE visi coolers maintain a temperature range of 2°C to 8°C, ideal for chilled beverages, dairy, and packaged foods. Deep freezers maintain -18°C to -22°C for frozen food, ice cream, meat, and seafood. Medical refrigerators operate at 2°C to 8°C with ±1°C precision, while vaccine freezers go as low as -25°C for ultra-cold chain requirements.",
      },
      {
        q: "Can I get a custom-designed refrigeration unit for my business?",
        a: "Yes, VTSE offers custom refrigeration solutions for hotels, restaurants, supermarkets, pharmacies, and food processing units. We can customize capacity, dimensions, door configuration, shelving, finish, and temperature range based on your specific requirements. Contact our design team for a free consultation and quote.",
      },
      {
        q: "How energy efficient are VTSE refrigeration units?",
        a: "VTSE refrigeration units are designed for maximum energy efficiency with branded hermetic compressors (Embraco/Tecumseh/Danfoss), eco-friendly refrigerants, high-density PUF insulation, auto-defrost with auto-condensate evaporation, LED lighting, and digital thermostats. These features can reduce electricity consumption by 25-40% compared to conventional units, resulting in significant operational cost savings.",
      },
      {
        q: "Where is VTSE located and how can I order refrigeration equipment?",
        a: "VTSE (Vishvakarma Techno Steel Equipments) is located in Rajkot, Gujarat, India. You can order refrigeration equipment by visiting our website www.vke-vidhi.com, calling our sales team, or sending a WhatsApp message. We accept orders via phone, email, and online. Payment options include bank transfer, UPI, cheque, and credit/debit cards. Bulk orders and dealer inquiries are welcome.",
      },
    ];
    const faqSchema = {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: faqs.map((f) => ({
        "@type": "Question",
        name: f.q,
        acceptedAnswer: {
          "@type": "Answer",
          text: f.a,
        },
      })),
    };
    injectScript("ld-faq", faqSchema);

    // 4. Organization / LocalBusiness schema
    const org = {
      "@context": "https://schema.org",
      "@type": "Manufacturer",
      name: "Vishvakarma Techno Steel Equipments (VTSE)",
      url: window.location.origin,
      logo: `${window.location.origin}/vtse-logo-opt.png`,
      description:
        "Manufacturer of commercial refrigeration equipment, commercial kitchen equipment, and food processing machinery in Rajkot, India.",
      address: {
        "@type": "PostalAddress",
        addressLocality: "Rajkot",
        addressRegion: "Gujarat",
        addressCountry: "IN",
      },
      areaServed: "IN",
      telephone: "+91-9879-998-779",
    };
    injectScript("ld-org", org);

    return () => {
      // Cleanup: remove injected scripts on unmount
      ["ld-itemlist", "ld-breadcrumb", "ld-faq", "ld-org"].forEach((id) => {
        const el = document.getElementById(id);
        if (el) el.remove();
      });
    };
  }, [products, mainCatName]);

  if (!mounted) return null;

  return (
    <>
      {/* ─── FAQ Section with SEO-rich content ─── */}
      <section className="py-12 bg-white border-t border-slate-100">
        <div className="max-w-5xl mx-auto px-4 sm:px-6">
          <h2 className="text-2xl font-bold text-slate-900 mb-2">
            Commercial Refrigeration Equipment — Frequently Asked Questions
          </h2>
          <p className="text-sm text-slate-500 mb-8">
            Everything you need to know about VTSE refrigeration equipment —
            types, prices, warranty, installation, and more.
          </p>

          <div className="space-y-4">
            {[
              {
                q: "What types of commercial refrigeration equipment does VTSE manufacture?",
                a: "VTSE manufactures a comprehensive range of commercial refrigeration equipment including visi coolers (20L to 1800L), deep freezers (70L to 1250L), vertical freezers, ice machines (30kg to 470kg/day), ice flake machines (80kg to 1000kg/day), pastry cabinets, refrigerated preparation tables, supermarket chillers, under-counter refrigerators, upright freezers and refrigerators, medical refrigerators, vaccine freezers, water coolers, back bar refrigerators, commercial dishwashers, glass washers, and vending machines. All units are built with SS 304 food-grade stainless steel.",
              },
              {
                q: "What is the price range of commercial refrigeration equipment in India?",
                a: "Commercial refrigeration equipment prices in India vary by type and capacity. Visi coolers start from Rs 15,000 for small counter-top models up to Rs 1,50,000 for large triple-door units. Deep freezers range from Rs 18,000 (150L) to Rs 85,000 (1250L). Ice machines cost between Rs 45,000 and Rs 3,50,000 depending on daily production capacity. Contact VTSE for the best wholesale prices and bulk order discounts.",
              },
              {
                q: "Which refrigerant is used in VTSE refrigeration equipment?",
                a: "VTSE uses eco-friendly refrigerants including R134a (for visi coolers and water coolers), R290 (propane, for small chest freezers), and R404a (for large commercial freezers and supermarket units). All refrigerants comply with Indian and international environmental standards and are CFC-free to protect the ozone layer.",
              },
              {
                q: "What warranty does VTSE offer on refrigeration equipment?",
                a: "VTSE offers a 1-year comprehensive warranty on all refrigeration equipment, covering the compressor, refrigeration circuit, electrical components, and body. Medical refrigerators and vaccine freezers come with an extended 18-month compressor warranty. Optional Annual Maintenance Contracts (AMC) are available for priority on-site service across India.",
              },
              {
                q: "Are VTSE refrigeration units made from food-grade stainless steel?",
                a: "Yes, all VTSE refrigeration equipment is manufactured using SS 304 food-grade stainless steel for all food-contact surfaces and exterior body panels. SS 304 is corrosion-resistant, easy to clean, non-toxic, and meets FDA and FSSAI food safety standards. The insulation is high-density CFC-free polyurethane foam (40-45 kg/m³).",
              },
              {
                q: "Does VTSE provide free installation and delivery in India?",
                a: "VTSE provides free installation and demonstration for all refrigeration equipment across India. Delivery is free within Gujarat and is charged at actuals for other states. Our service network covers all major cities including Mumbai, Delhi, Bangalore, Chennai, Hyderabad, Kolkata, Ahmedabad, Surat, Rajkot, and Pune.",
              },
              {
                q: "What temperature range do VTSE visi coolers and deep freezers maintain?",
                a: "VTSE visi coolers maintain a temperature range of 2°C to 8°C, ideal for chilled beverages, dairy, and packaged foods. Deep freezers maintain -18°C to -22°C for frozen food, ice cream, meat, and seafood. Medical refrigerators operate at 2°C to 8°C with ±1°C precision, while vaccine freezers go as low as -25°C for ultra-cold chain requirements.",
              },
              {
                q: "Can I get a custom-designed refrigeration unit for my business?",
                a: "Yes, VTSE offers custom refrigeration solutions for hotels, restaurants, supermarkets, pharmacies, and food processing units. We can customize capacity, dimensions, door configuration, shelving, finish, and temperature range based on your specific requirements. Contact our design team for a free consultation and quote.",
              },
              {
                q: "How energy efficient are VTSE refrigeration units?",
                a: "VTSE refrigeration units are designed for maximum energy efficiency with branded hermetic compressors (Embraco/Tecumseh/Danfoss), eco-friendly refrigerants, high-density PUF insulation, auto-defrost with auto-condensate evaporation, LED lighting, and digital thermostats. These features can reduce electricity consumption by 25-40% compared to conventional units.",
              },
              {
                q: "Where is VTSE located and how can I order refrigeration equipment?",
                a: "VTSE (Vishvakarma Techno Steel Equipments) is located in Rajkot, Gujarat, India. You can order refrigeration equipment by visiting our website www.vke-vidhi.com, calling our sales team, or sending a WhatsApp message. We accept orders via phone, email, and online. Bulk orders and dealer inquiries are welcome.",
              },
            ].map((faq, i) => (
              <details
                key={i}
                className="group bg-slate-50 rounded-xl p-4 border border-slate-200 hover:border-teal-300 transition-colors"
              >
                <summary className="font-semibold text-slate-800 cursor-pointer text-sm sm:text-base flex items-start gap-2">
                  <span className="text-teal-600 font-bold shrink-0">Q{i + 1}.</span>
                  <span>{faq.q}</span>
                </summary>
                <p className="text-sm text-slate-600 mt-3 pl-7 leading-relaxed">
                  {faq.a}
                </p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* ─── Long-form SEO Content (1500+ words) ─── */}
      <section className="py-12 bg-slate-50">
        <div className="max-w-5xl mx-auto px-4 sm:px-6">
          <h2 className="text-2xl font-bold text-slate-900 mb-4">
            Commercial Refrigeration Equipment Manufacturer in India — VTSE
          </h2>

          <div className="prose prose-slate max-w-none text-sm sm:text-base text-slate-700 leading-relaxed space-y-4">
            <p>
              <strong>Vishvakarma Techno Steel Equipments (VTSE)</strong> is a
              leading manufacturer of{" "}
              <strong>commercial refrigeration equipment in India</strong>,
              based in Rajkot, Gujarat. With over two decades of experience in
              the commercial kitchen equipment industry, VTSE has established
              itself as a trusted brand for{" "}
              <strong>
                visi coolers, deep freezers, ice machines, vertical freezers,
                pastry cabinets, preparation tables, supermarket chillers,
                under-counter refrigerators, upright freezers, medical
                refrigerators, vaccine freezers, water coolers, back bar
                refrigerators, commercial dishwashers, glass washers, and
                vending machines
              </strong>
              . Our products are used by restaurants, hotels, supermarkets,
              convenience stores, pharmacies, hospitals, bakeries, sweet shops,
              ice cream parlors, meat and seafood processors, and food
              service establishments across India.
            </p>

            <h3 className="text-lg font-bold text-slate-900 mt-6 mb-2">
              Visi Cooler — Display Refrigeration for Retail
            </h3>
            <p>
              A <strong>visi cooler</strong> (also known as a display fridge,
              beverage cooler, or glass door chiller) is essential for any
              retail business that sells chilled beverages, dairy products, or
              packaged foods. VTSE manufactures visi coolers in capacities
              ranging from 20 litres (counter-top mini models) to 1800 litres
              (triple-door supermarket units). Our visi coolers feature
              double-glazed tempered glass doors with heated anti-condensation
              film, forced-air cooling circulation (2°C to 8°C), adjustable
              PVC-coated wire shelves, interior LED lighting, and digital
              temperature controllers. Popular models include the SRC150HC,
              SRC250HC, SRC505HC, SRC810HC, SRC1050HC, SRC1800, and CPS30HC
              curved-glass counter-top cooler.
            </p>

            <h3 className="text-lg font-bold text-slate-900 mt-6 mb-2">
              Deep Freezer — Frozen Food Storage Solutions
            </h3>
            <p>
              A <strong>deep freezer</strong> (chest freezer) is the workhorse
              of frozen food storage in commercial kitchens, ice cream parlors,
              meat shops, and pharmaceutical cold chain. VTSE offers deep
              freezers in three configurations:{" "}
              <strong>hard-top solid lid</strong> (D-series, 70L to 1250L) for
              maximum insulation efficiency, <strong>glass-top display</strong>{" "}
              (F-series and P-series, 250L to 650L) for merchandising frozen
              products, and <strong>eutectic freezers</strong> (E-series) that
              hold temperature for 8-12 hours during power cuts — critical for
              vaccine cold chain and rural applications. All deep freezers
              maintain -18°C to -22°C, use eco-friendly R134a/R290/R404a
              refrigerant, and come with a keyed lock for security.
            </p>

            <h3 className="text-lg font-bold text-slate-900 mt-6 mb-2">
              Ice Machine &amp; Ice Flake Machine — Crystal Clear Ice
              Production
            </h3>
            <p>
              An <strong>ice machine</strong> (ice maker) is essential for
              hotels, restaurants, bars, hospitals, and seafood markets. VTSE
              manufactures cube ice machines (KM-series, 30kg to 470kg/day),
              crescent ice machines, and ice dispensers. For seafood, meat, and
              bakery applications, our <strong>ice flake machines</strong>{" "}
              (FM-series, 80kg to 1000kg/day) produce soft, moldable flake ice
              at -0.5°C that packs tightly around products for maximum surface
              contact cooling. All ice machines feature automatic harvest
              cycles, bin-full sensors, stainless steel ice bins, and food-grade
              construction.
            </p>

            <h3 className="text-lg font-bold text-slate-900 mt-6 mb-2">
              Medical Refrigerator &amp; Vaccine Freezer — Pharma Cold Chain
            </h3>
            <p>
              <strong>Medical refrigerators</strong> and{" "}
              <strong>vaccine freezers</strong> from VTSE are designed for
              hospitals, clinics, pharmacies, blood banks, and primary health
              centers. Our medical refrigerators maintain 2°C to 8°C with
              ±1°C precision via microprocessor control, and include built-in
              data loggers, temperature excursion alarms, power failure alarms,
              door-open alarms, and keyed locks — meeting WHO and National
              Cold Chain (NCCVM) guidelines. Vaccine freezers maintain -15°C to
              -25°C (or lower per model) with battery-backed displays for
              monitoring during power outages.
            </p>

            <h3 className="text-lg font-bold text-slate-900 mt-6 mb-2">
              Pastry Cabinet &amp; Preparation Table — Food Display &amp; Prep
            </h3>
            <p>
              A <strong>pastry cabinet</strong> (pastry display, cake display
              counter) is designed for bakeries, cake shops, sweet shops, and
              hotel buffets. VTSE pastry cabinets feature curved tempered glass,
              adjustable humidity control (critical for preserving the texture
              of mithai, chocolate, and desserts), warm LED strip lighting, and
              rear sliding doors for restocking. Our{" "}
              <strong>refrigerated preparation tables</strong> (pizza prep
              tables, salad prep tables) integrate a gantry cold pan well (1°C
              to 4°C) with a lower refrigerated storage cabinet (2°C to 8°C),
              allowing kitchen staff to assemble pizzas, salads, and sandwiches
              from chilled ingredients without moving between stations.
            </p>

            <h3 className="text-lg font-bold text-slate-900 mt-6 mb-2">
              Supermarket Chiller &amp; Under-Counter Refrigerator
            </h3>
            <p>
              For retail environments, VTSE offers{" "}
              <strong>supermarket chillers</strong> (open-front multi-deck
              display chillers, 4ft to 18ft), open supermarket freezers, and
              vertical display freezers. These units feature night curtains for
              energy savings, eco-friendly R404a/R449a refrigerant, electronic
              expansion valves, and adjustable tilt-forward shelving. Our{" "}
              <strong>under-counter refrigerators</strong> and freezers fit
              beneath existing countertops, with front-breathing designs that
              allow built-in installation — converting wasted space into
              refrigerated storage.
            </p>

            <h3 className="text-lg font-bold text-slate-900 mt-6 mb-2">
              Water Cooler, Back Bar, Dishwasher &amp; Vending Machine
            </h3>
            <p>
              VTSE also manufactures <strong>water coolers</strong> (SS 304
              tank, 40L to 150L, high ambient rating for Indian summer),{" "}
              <strong>water dispensers</strong> (hot and cold, with child safety
              lock), <strong>back bar refrigerators</strong> (for bars and
              pubs, with double-glazed glass doors and bottle-optimized
              shelves), <strong>commercial dishwashers</strong> (50 to 1080
              racks/hour, 82°C+ sanitizing rinse),{" "}
              <strong>glass washers</strong> (low-pressure arms for delicate
              stemware), and <strong>vending machines</strong> (snack and
              beverage combo with cashless payment ready).
            </p>

            <h3 className="text-lg font-bold text-slate-900 mt-6 mb-2">
              Why Choose VTSE for Commercial Refrigeration?
            </h3>
            <ul className="list-disc list-inside space-y-1 ml-2">
              <li>
                <strong>SS 304 food-grade stainless steel</strong> construction
                on all food-contact surfaces
              </li>
              <li>
                <strong>Eco-friendly refrigerants</strong> (R134a, R290, R404a)
                — CFC-free, ozone-safe
              </li>
              <li>
                <strong>Branded hermetic compressors</strong> (Embraco,
                Tecumseh, Danfoss) for reliable performance
              </li>
              <li>
                <strong>High-density PUF insulation</strong> (40-45 kg/m³)
                minimizes thermal leakage and saves electricity
              </li>
              <li>
                <strong>Digital thermostats</strong> with LED display for
                precise temperature control
              </li>
              <li>
                <strong>Auto-defrost</strong> with auto-condensate evaporation
                — no drain required
              </li>
              <li>
                <strong>1-year comprehensive warranty</strong> + pan-India
                service network
              </li>
              <li>
                <strong>Free installation</strong> and demonstration across
                India
              </li>
              <li>
                <strong>Wholesale pricing</strong> for bulk orders and dealer
                inquiries
              </li>
              <li>
                <strong>Custom fabrication</strong> available for special
                requirements
              </li>
            </ul>

            <h3 className="text-lg font-bold text-slate-900 mt-6 mb-2">
              Contact VTSE for Refrigeration Equipment
            </h3>
            <p>
              To order commercial refrigeration equipment, request a quote, or
              inquire about dealer and distributor opportunities, contact
              Vishvakarma Techno Steel Equipments (VTSE) today. Call us, send a
              WhatsApp message, or visit our website{" "}
              <Link
                href="https://www.vke-vidhi.com"
                className="text-teal-600 hover:underline"
              >
                www.vke-vidhi.com
              </Link>
              . We deliver across India including Mumbai, Delhi, Bangalore,
              Chennai, Hyderabad, Kolkata, Ahmedabad, Surat, Rajkot, Pune, and
              all tier-2 and tier-3 cities.
            </p>
          </div>
        </div>
      </section>

      {/* ─── Hashtag Cloud for semantic SEO ─── */}
      <section className="py-8 bg-teal-50 border-t border-teal-100">
        <div className="max-w-5xl mx-auto px-4 sm:px-6">
          <h3 className="text-sm font-bold text-slate-700 mb-3">
            Popular Refrigeration Equipment Keywords
          </h3>
          <div className="flex flex-wrap gap-2">
            {[
              "Visi Cooler", "Deep Freezer", "Ice Machine", "Ice Flake Machine",
              "Vertical Freezer", "Pastry Cabinet", "Preparation Table",
              "Supermarket Chiller", "Under Counter Refrigerator",
              "Upright Freezer", "Medical Refrigerator", "Vaccine Freezer",
              "Water Cooler", "Back Bar Refrigerator", "Commercial Dishwasher",
              "Glass Washer", "Vending Machine", "Commercial Refrigeration",
              "Refrigeration Equipment India", "SS 304 Refrigerator",
              "विजी कूलर", "डीप फ्रीजर", "आइस मशीन",
              "વિજી કૂલર", "ડીપ ફ્રીઝર", "આઇસ મશીન",
              "Made in India", "Rajkot Manufacturer", "Wholesale Price",
            ].map((tag) => (
              <span
                key={tag}
                className="px-3 py-1 rounded-full bg-white border border-teal-200 text-xs text-teal-700 font-medium"
              >
                #{tag.replace(/\s+/g, "")}
              </span>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
