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

function pick<T>(arr: T[], seed?: number): T {
  if (typeof seed === "number") return arr[Math.abs(seed) % arr.length];
  return arr[Math.floor(Math.random() * arr.length)];
}

export function generateSmartReview(input: SmartReviewInput): string {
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
        return specialty
          ? `${place} मधील ${specialty} एकदम भारी आहे. नक्की भेट द्या.`
          : pick([
              `${place} मधील सेवा आणि अनुभव खूप छान होता.`,
              `${place} एकदम बेस्ट आहे, नक्कीच पुन्हा येईन.`,
              `${place} — उत्कृष्ट सेवा आणि चांगला अनुभव.`,
            ]);
      }
      const open = pick([
        `${place} मध्ये माझा अनुभव खूपच छान राहिला.`,
        `आज ${place} ला भेट दिली आणि सेवा खूप आवडली.`,
        `${place} येथील व्यवस्था आणि वातावरण खरोखर उत्तम आहे.`,
        `माझ्या मते ${place} हा परिसरातील एक उत्तम पर्याय आहे.`,
      ]);
      const mid = specialty
        ? pick([
            `येथील ${specialty} विशेष आवडलं — क्वालिटी एकदम मस्त होती.`,
            `${specialty} ची क्वालिटी आणि सादरीकरण अगदी परफेक्ट होतं.`,
            `खास करून ${specialty} साठी हे ठिकाण खूप छान आहे.`,
          ])
        : pick([
            `स्टाफ खूप नम्र आणि मदतीस तत्पर आहे.`,
            `स्वच्छता आणि कामाची गती दोन्ही छान वाटलं.`,
            `किमती योग्य आहेत आणि क्वालिटीमध्ये तडजोड नाही.`,
          ]);
      const close =
        tone === "professional"
          ? pick([
              `उत्तम अनुभवासाठी नक्की शिफारस करतो.`,
              `पुन्हा भेट देण्याची नक्कीच इच्छा आहे.`,
            ])
          : pick([
              `मित्रांना आणि कुटुंबासोबत नक्की पुन्हा येईन.`,
              `कोणीही या भागात आलं तर नक्की भेट द्या.`,
              `पैसा वसूल अनुभव होता.`,
            ]);
      return `${open} ${mid} ${close}`;
    }
    if (stars === 4) {
      return specialty
        ? `${place} चा अनुभव चांगला होता. ${specialty} आवडलं आणि सेवाही वेळेत मिळाली.`
        : `${place} येथील सेवा आणि वातावरण चांगलं होतं. पुन्हा भेट देईन.`;
    }
    if (stars === 3) {
      return `${place} चा अनुभव ठीक-ठाक होता. सेवा थोडी आणखी सुधारली तर अजून छान होईल.`;
    }
    return `${place} मधील अनुभव अपेक्षेनुसार नव्हता. सेवेमध्ये सुधारणा करण्याची गरज आहे.`;
  }

  if (lang === "hi") {
    if (stars >= 5) {
      if (tone === "short") {
        return specialty
          ? `${place} का ${specialty} वाकई शानदार है। ज़रूर जाएँ।`
          : pick([
              `${place} की सर्विस और अनुभव बहुत बढ़िया रहा।`,
              `${place} एकदम बेस्ट जगह है, दोबारा ज़रूर आऊँगा।`,
              `${place} — शानदार क्वालिटी और बढ़िया सर्विस।`,
            ]);
      }
      const open = pick([
        `${place} में मेरा अनुभव बहुत शानदार रहा।`,
        `आज ${place} जाना हुआ और सर्विस वाकई पसंद आई।`,
        `${place} का माहौल और काम का तरीका बहुत अच्छा है।`,
        `आस-पास के इलाके में ${place} एक बेहतरीन जगह है।`,
      ]);
      const mid = specialty
        ? pick([
            `यहाँ का ${specialty} सबसे ज़्यादा पसंद आया, क्वालिटी एकदम लाजवाब थी।`,
            `खासकर ${specialty} के लिए ये जगह बहुत बढ़िया है।`,
            `${specialty} की क्वालिटी और सर्विस दोनों उम्मीद से बेहतर निकले।`,
          ])
        : pick([
            `स्टाफ बहुत विनम्र है और सर्विस तेज़ है।`,
            `साफ़-सफ़ाई और क्वालिटी दोनों का पूरा ध्यान रखा गया है।`,
            `दाम सही हैं और अनुभव बिल्कुल पैसा वसूल है।`,
          ]);
      const close =
        tone === "professional"
          ? pick([
              `अच्छे अनुभव के लिए मैं ज़रूर रिकमेंड करूँगा।`,
              `अगली बार भी यहाँ ज़रूर आना चाहूँगा।`,
            ])
          : pick([
              `परिवार और दोस्तों के साथ दोबारा ज़रूर आऊँगा।`,
              `जो भी इधर आए, एक बार ज़रूर ट्राई करें।`,
              `दिल से धन्यवाद, बहुत अच्छा लगा।`,
            ]);
      return `${open} ${mid} ${close}`;
    }
    if (stars === 4) {
      return specialty
        ? `${place} का अनुभव अच्छा रहा। ${specialty} पसंद आया और सर्विस भी समय पर मिली।`
        : `${place} की सर्विस और माहौल अच्छा लगा। दोबारा ज़रूर आऊँगा।`;
    }
    if (stars === 3) {
      return `${place} का अनुभव ठीक-ठाक रहा। सर्विस थोड़ी और बेहतर हो सकती है।`;
    }
    return `${place} का अनुभव उम्मीद के मुताबिक नहीं रहा। सर्विस सुधारने की ज़रूरत है।`;
  }

  // English
  if (stars >= 5) {
    if (tone === "short") {
      return specialty
        ? `Loved the ${specialty} at ${place}. Definitely worth a visit.`
        : pick([
            `Great experience and smooth service at ${place}.`,
            `Really liked ${place}. Will surely visit again.`,
            `${place} stands out for quality and polite service.`,
          ]);
    }
    const open = pick([
      `Had a genuinely great experience at ${place}.`,
      `Visited ${place} recently and was really impressed.`,
      `${place} delivers consistently good service and quality.`,
      `One of the most dependable places around ${area || "here"} is ${name}.`,
    ]);
    const mid = specialty
      ? pick([
          `The ${specialty} stood out right away and felt totally worth it.`,
          `Especially loved the ${specialty} — great quality and attention to detail.`,
          `If you are visiting for ${specialty}, you will not be disappointed.`,
        ])
      : pick([
          `The staff is polite, attentive, and quick to help.`,
          `Clean setup, fair pricing, and smooth handling throughout.`,
          `Everything felt well-organized and welcoming.`,
        ]);
    const close =
      tone === "professional"
        ? pick([
            `Happy to recommend this business to others.`,
            `Looking forward to visiting again soon.`,
          ])
        : pick([
            `Would definitely come back with friends and family.`,
            `Highly recommended if you are nearby.`,
            `Completely worth the visit.`,
          ]);
    return `${open} ${mid} ${close}`;
  }
  if (stars === 4) {
    return specialty
      ? `Good experience at ${place}. Liked the ${specialty} and overall service.`
      : `Really good visit to ${place}. Friendly service and nice experience.`;
  }
  if (stars === 3) {
    return `Decent experience at ${place}. Service was okay with a little room to improve.`;
  }
  return `My visit to ${place} could have been better. Hope the service improves.`;
}
