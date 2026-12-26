export type ReviewLang = "mr" | "hi" | "en";
export type ReviewTone = "natural" | "short" | "professional";

export interface SmartReviewInput {
  shopName: string;
  category?: string;
  specialty?: string;
  area?: string;
  stars: number;
  lang: ReviewLang;
  tone?: ReviewTone;
  avoid?: string;
}

export const BUSINESS_CATEGORIES = [
  { value: "cafe", label: "Cafe / Tea Shop" },
  { value: "restaurant", label: "Hotel / Restaurant" },
  { value: "salon", label: "Salon / Spa" },
  { value: "clothing", label: "Clothing / Boutique" },
  { value: "medical", label: "Medical / Pharmacy" },
  { value: "mobile", label: "Mobile / Electronics" },
  { value: "gym", label: "Gym / Fitness" },
  { value: "bakery", label: "Bakery / Sweets" },
  { value: "grocery", label: "Grocery / Mart" },
  { value: "other", label: "Other Local Business" },
] as const;

function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function buildOnce(input: SmartReviewInput): string {
  const name = (input.shopName || "this place").trim();
  const specialty = (input.specialty || "").trim();
  const area = (input.area || "").trim();
  const stars = Math.max(1, Math.min(5, input.stars || 5));
  const lang = input.lang || "mr";
  const tone = input.tone || "natural";
  const place = area ? `${name} (${area})` : name;

  if (lang === "mr") {
    if (stars >= 5) {
      if (tone === "short") {
        const pool = specialty
          ? [
              `${place} मधील ${specialty} एकदम भारी आहे. नक्की भेट द्या.`,
              `${place} चा अनुभव मस्त होता, खास करून ${specialty}.`,
              `${specialty} साठी ${place} हे बेस्ट ठिकाण आहे.`,
              `आज ${place} मध्ये ${specialty} ट्राय केलं, खूप आवडलं.`,
              `${place} — उत्तम सेवा आणि दर्जेदार ${specialty}.`,
            ]
          : [
              `${place} मधील सेवा आणि अनुभव खूप छान होता.`,
              `${place} एकदम बेस्ट आहे, नक्कीच पुन्हा येईन.`,
              `${place} — उत्कृष्ट सेवा आणि चांगला अनुभव.`,
              `छान व्यवस्था आणि नम्र स्टाफ, ${place} खूप आवडलं.`,
              `${area || "परिसरात"} नक्की भेट द्यावी असं ठिकाण म्हणजे ${name}.`,
            ];
        return pick(pool);
      }
      const open = pick([
        `${place} मध्ये माझा अनुभव खूपच छान राहिला.`,
        `आज ${place} ला भेट दिली आणि सेवा खूप आवडली.`,
        `${place} येथील व्यवस्था आणि वातावरण खरोखर उत्तम आहे.`,
        `माझ्या मते ${place} हा परिसरातील एक उत्तम पर्याय आहे.`,
        `बऱ्याच दिवसांनी ${place} ला गेलो, अनुभव एकदम मस्त होता.`,
        `${place} बद्दल चांगलं ऐकलं होतं, प्रत्यक्षात अनुभव त्याहून भारी आला.`,
        `मित्रांसोबत ${place} ला भेट दिली, सगळ्यांनाच खूप आवडलं.`,
        `${place} ची सेवा पाहून मन खरोखर खुश झालं.`,
        `पहिल्यांदाच ${place} ला आलो, पण पहिल्याच भेटीत खात्री पटली.`,
        `योग्य दर आणि उत्कृष्ट दर्जासाठी ${place} एकदम उत्तम आहे.`,
      ]);
      const mid = specialty
        ? pick([
            `येथील ${specialty} विशेष आवडलं — क्वालिटी एकदम मस्त होती.`,
            `${specialty} ची क्वालिटी आणि सादरीकरण अगदी परफेक्ट होतं.`,
            `खास करून ${specialty} साठी हे ठिकाण खूप छान आहे.`,
            `${specialty} खूप छान वाटलं, एकदम पैसा वसूल.`,
            `इथलं ${specialty} ट्राय करून पाहा, नक्कीच निराश होणार नाही.`,
            `सगळ्यात जास्त आवडलं ते म्हणजे ${specialty} आणि त्यांची तत्पर सेवा.`,
            `${specialty} चा दर्जा सातत्याने उत्तम ठेवला जातो हे विशेष.`,
          ])
        : pick([
            `स्टाफ खूप नम्र आणि मदतीस तत्पर आहे.`,
            `स्वच्छता आणि कामाची गती दोन्ही छान वाटलं.`,
            `किमती योग्य आहेत आणि क्वालिटीमध्ये तडजोड नाही.`,
            `लहान लहान गोष्टींचीही चांगली काळजी घेतली जाते.`,
            `वेळेवर सेवा मिळाली आणि कोणतीही घाई-गडबड नव्हती.`,
            `ग्राहकांशी बोलण्याची पद्धत खूप आदराची आणि मैत्रीपूर्ण आहे.`,
            `अंतर्गत स्वच्छता आणि नीटनेटकेपणा खरोखर कौतुकास्पद आहे.`,
          ]);
      const extra = pick([
        "",
        "वातावरणही शांत आणि प्रसन्न होतं.",
        "प्रत्येक गोष्ट वेळेत आणि नीट पार पडली.",
        "गर्दी असूनही सेवेची गुणवत्ता अजिबात कमी झाली नाही.",
        "सर्व्हिसमध्ये प्रामाणिकपणा आणि वेग दोन्ही जाणवलं.",
        "अनुभव अगदी आरामदायी आणि विश्वासार्ह होता.",
        "संपूर्ण टीम खूप सहकार्यशील आहे.",
      ]);
      const close =
        tone === "professional"
          ? pick([
              `उत्तम अनुभवासाठी नक्की शिफारस करतो.`,
              `पुन्हा भेट देण्याची नक्कीच इच्छा आहे.`,
              `चांगल्या गुणवत्तेसाठी खात्रीने निवडता येईल.`,
              `अशाच उत्कृष्ट सेवेबद्दल टीमचे अभिनंदन.`,
            ])
          : pick([
              `मित्रांना आणि कुटुंबासोबत नक्की पुन्हा येईन.`,
              `कोणीही या भागात आलं तर नक्की भेट द्या.`,
              `पैसा वसूल अनुभव होता.`,
              `पुढच्या वेळी नक्कीच पुन्हा इथेच येईन.`,
              `पाच पैकी पाच स्टार नक्कीच देतो.`,
              `तुमच्या मित्रांनाही नक्की सांगा.`,
            ]);
      return [open, mid, extra, close].filter(Boolean).join(" ");
    }
    if (stars === 4) {
      return pick([
        `${place} चा अनुभव चांगला होता. ${specialty ? `${specialty} आवडलं आणि ` : ""}सेवाही वेळेत मिळाली.`,
        `${place} येथील वातावरण छान वाटलं. थोडं अजून सुधारल्यास पाच स्टार नक्की.`,
        `एकंदरीत ${place} मध्ये चांगला अनुभव आला, पुन्हा भेट देईन.`,
        `${place} मधील क्वालिटी चांगली आहे आणि दरही रास्त आहेत.`,
      ]);
    }
    if (stars === 3) {
      return pick([
        `${place} चा अनुभव ठीक-ठाक होता. सेवा थोडी आणखी सुधारली तर अजून छान होईल.`,
        `सामान्य अनुभव होता ${place} मध्ये. वेळेच्या बाबतीत थोडी सुधारणा हवी.`,
        `एकंदरीत ठीक होतं, पण ${place} मध्ये अजून चांगल्या सेवेची अपेक्षा आहे.`,
      ]);
    }
    return pick([
      `${place} मधील अनुभव अपेक्षेनुसार नव्हता. सेवेमध्ये सुधारणा करण्याची गरज आहे.`,
      `आजचा ${place} मधील अनुभव निराशाजनक होता. कृपया क्वालिटी आणि वेळेकडे लक्ष द्या.`,
      `${place} मध्ये मला काही अडचणी आल्या. लवकर सुधारणा होईल अशी अपेक्षा.`,
    ]);
  }

  if (lang === "hi") {
    if (stars >= 5) {
      if (tone === "short") {
        const pool = specialty
          ? [
              `${place} का ${specialty} वाकई शानदार है। ज़रूर जाएँ।`,
              `${place} में ${specialty} बहुत पसंद आया, शानदार क्वालिटी।`,
              `${specialty} के लिए ${place} एक बेहतरीन जगह है।`,
              `${place} — बढ़िया सर्विस और लाजवाब ${specialty}।`,
            ]
          : [
              `${place} की सर्विस और अनुभव बहुत बढ़िया रहा।`,
              `${place} एकदम बेस्ट जगह है, दोबारा ज़रूर आऊँगा।`,
              `${place} — शानदार क्वालिटी और बढ़िया सर्विस।`,
              `बहुत अच्छा माहौल और विनम्र स्टाफ, ${place} पसंद आया।`,
            ];
        return pick(pool);
      }
      const open = pick([
        `${place} में मेरा अनुभव बहुत शानदार रहा।`,
        `आज ${place} जाना हुआ और सर्विस वाकई पसंद आई।`,
        `${place} का माहौल और काम का तरीका बहुत अच्छा है।`,
        `आस-पास के इलाके में ${place} एक बेहतरीन जगह है।`,
        `काफ़ी समय से ${place} के बारे में सुना था, और सच में अनुभव लाजवाब रहा।`,
        `पहली बार ${place} गया था, लेकिन पहली ही विज़िट में दिल जीत लिया।`,
        `दोस्तों के साथ ${place} जाना हुआ, सबको बहुत अच्छा लगा।`,
        `सही दाम और बेहतरीन क्वालिटी के लिए ${place} शानदार विकल्प है।`,
        `${place} की टीम का काम करने का तरीका काफ़ी प्रोफ़ेशनल है।`,
        `हर तरह से ${place} में समय और पैसा दोनों वसूल हुआ।`,
      ]);
      const mid = specialty
        ? pick([
            `यहाँ का ${specialty} सबसे ज़्यादा पसंद आया, क्वालिटी एकदम लाजवाब थी।`,
            `खासकर ${specialty} के लिए ये जगह बहुत बढ़िया है।`,
            `${specialty} की क्वालिटी और सर्विस दोनों उम्मीद से बेहतर निकले।`,
            `अगर आप ${specialty} के शौकीन हैं तो यहाँ एक बार ज़रूर आएँ।`,
            `${specialty} बिल्कुल फ्रेश और परफ़ेक्ट था, बहुत पसंद आया।`,
            `स्टाफ का व्यवहार और ${specialty} की क्वालिटी दोनों कमाल थे।`,
          ])
        : pick([
            `स्टाफ बहुत विनम्र है और सर्विस तेज़ है।`,
            `साफ़-सफ़ाई और क्वालिटी दोनों का पूरा ध्यान रखा गया है।`,
            `दाम सही हैं और अनुभव बिल्कुल पैसा वसूल है।`,
            `हर ग्राहक के साथ बहुत अच्छे से पेश आते हैं।`,
            `काम समय पर हुआ और पूरी जगह काफ़ी व्यवस्थित लगी।`,
            `क्वालिटी में कोई समझौता नहीं किया जाता, यह सबसे अच्छी बात है।`,
          ]);
      const extra = pick([
        "",
        "जगह का माहौल काफ़ी शांत और आरामदायक था।",
        "भीड़ होने के बावजूद सर्विस की स्पीड कम नहीं हुई।",
        "छोटी-छोटी बातों का भी अच्छे से ध्यान रखा जाता है।",
        "सब कुछ बहुत ही स्मूद और आसान रहा।",
        "भरोसेमंद और ईमानदार सर्विस देखने को मिली।",
      ]);
      const close =
        tone === "professional"
          ? pick([
              `अच्छे अनुभव के लिए मैं ज़रूर रिकमेंड करूँगा।`,
              `अगली बार भी यहाँ ज़रूर आना चाहूँगा।`,
              `बेहतर क्वालिटी के लिए यह एक भरोसेमंद जगह है।`,
              `टीम को इसी तरह शानदार काम के लिए शुभकामनाएँ।`,
            ])
          : pick([
              `परिवार और दोस्तों के साथ दोबारा ज़रूर आऊँगा।`,
              `जो भी इधर आए, एक बार ज़रूर ट्राई करें।`,
              `दिल से धन्यवाद, बहुत अच्छा लगा।`,
              `पूरे 5 में से 5 स्टार मेरी तरफ़ से।`,
              `बिल्कुल रिकमेंडेड है, ज़रूर विज़िट करें।`,
            ]);
      return [open, mid, extra, close].filter(Boolean).join(" ");
    }
    if (stars === 4) {
      return pick([
        `${place} का अनुभव अच्छा रहा। ${specialty ? `${specialty} पसंद आया और ` : ""}सर्विस भी समय पर मिली।`,
        `${place} की सर्विस और माहौल अच्छा लगा। दोबारा ज़रूर आऊँगा।`,
        `ओवरऑल बढ़िया अनुभव था ${place} में। दाम और क्वालिटी सही लगी।`,
      ]);
    }
    if (stars === 3) {
      return pick([
        `${place} का अनुभव ठीक-ठाक रहा। सर्विस थोड़ी और बेहतर हो सकती है।`,
        `सामान्य अनुभव था। उम्मीद है अगली बार ${place} में और बेहतर सर्विस मिलेगी।`,
      ]);
    }
    return pick([
      `${place} का अनुभव उम्मीद के मुताबिक नहीं रहा। सर्विस सुधारने की ज़रूरत है।`,
      `आज के अनुभव में कुछ कमी लगी, कृपया क्वालिटी और समय पर ध्यान दें।`,
    ]);
  }

  // English
  if (stars >= 5) {
    if (tone === "short") {
      const pool = specialty
        ? [
            `Loved the ${specialty} at ${place}. Definitely worth a visit.`,
            `${place} nailed the ${specialty}. Great quality and service.`,
            `If you want great ${specialty}, ${place} is the spot.`,
            `Super happy with the ${specialty} and polite staff at ${place}.`,
          ]
        : [
            `Great experience and smooth service at ${place}.`,
            `Really liked ${place}. Will surely visit again.`,
            `${place} stands out for quality and polite service.`,
            `Clean, friendly, and totally worth visiting ${place}.`,
          ];
      return pick(pool);
    }
    const open = pick([
      `Had a genuinely great experience at ${place}.`,
      `Visited ${place} recently and was really impressed.`,
      `${place} delivers consistently good service and quality.`,
      `One of the most dependable places around ${area || "here"} is ${name}.`,
      `Stopped by ${place} today and everything exceeded my expectations.`,
      `Heard good things about ${place}, and my visit completely confirmed it.`,
      `Visited ${place} with family and everyone had a wonderful time.`,
      `Really glad I chose ${place} — smooth experience from start to finish.`,
      `First time visiting ${place}, and it already feels like a favorite spot.`,
      `Great balance of quality, speed, and fair pricing at ${place}.`,
    ]);
    const mid = specialty
      ? pick([
          `The ${specialty} stood out right away and felt totally worth it.`,
          `Especially loved the ${specialty} — great quality and attention to detail.`,
          `If you are visiting for ${specialty}, you will not be disappointed.`,
          `The ${specialty} was top-notch and served quickly with care.`,
          `Everything about the ${specialty} felt thoughtfully done.`,
          `Easily one of the best places around for ${specialty}.`,
        ])
      : pick([
          `The staff is polite, attentive, and quick to help.`,
          `Clean setup, fair pricing, and smooth handling throughout.`,
          `Everything felt well-organized and welcoming.`,
          `They genuinely care about customer satisfaction.`,
          `Prompt service without ever feeling rushed.`,
          `Honest pricing and consistent quality really make a difference.`,
        ]);
    const extra = pick([
      "",
      "The ambience felt calm, clean, and inviting.",
      "Even during busy hours, the service stayed smooth and polite.",
      "Small details were handled carefully and professionally.",
      "Quick turnaround and zero hassle throughout the visit.",
      "The whole team was warm and cooperative.",
    ]);
    const close =
      tone === "professional"
        ? pick([
            `Happy to recommend this business to others.`,
            `Looking forward to visiting again soon.`,
            `A reliable choice for consistent quality.`,
            `Well done to the team for maintaining high standards.`,
          ])
        : pick([
            `Would definitely come back with friends and family.`,
            `Highly recommended if you are nearby.`,
            `Completely worth the visit.`,
            `Easy five stars from my side.`,
            `Will surely tell friends to check this place out.`,
          ]);
    return [open, mid, extra, close].filter(Boolean).join(" ");
  }
  if (stars === 4) {
    return pick([
      `Good experience at ${place}. ${specialty ? `Liked the ${specialty} and ` : ""}overall service was prompt.`,
      `Really good visit to ${place}. Friendly service and nice experience.`,
      `Solid quality and fair pricing at ${place}. Would visit again.`,
    ]);
  }
  if (stars === 3) {
    return pick([
      `Decent experience at ${place}. Service was okay with a little room to improve.`,
      `Average visit overall. With slightly faster handling, ${place} can be great.`,
    ]);
  }
  return pick([
    `My visit to ${place} could have been better. Hope the service improves.`,
    `Experience fell short of expectations today. Please focus on quality and timeliness.`,
  ]);
}

export function generateSmartReview(input: SmartReviewInput): string {
  const avoid = (input.avoid || "").trim();
  let candidate = buildOnce(input);
  for (let i = 0; i < 6 && avoid && candidate === avoid; i++) {
    candidate = buildOnce(input);
  }
  return candidate;
}
