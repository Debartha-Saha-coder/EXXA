import type {
  ExplainOutput,
  JudgeVerdict,
  ReadingLevel,
  SupportedLanguage,
} from '../../shared/schemas';
import {
  sanitizeForbiddenPhrases,
  STANDARD_RISK_DISCLOSURE,
} from '../guards/forbiddenPhrases';

export interface ExplainContext {
  companyName: string;
  symbol: string;
  verdict: JudgeVerdict;
  language: SupportedLanguage;
  readingLevel: ReadingLevel;
}

const ANALOGIES: Record<SupportedLanguage, string> = {
  en: 'Think of this like checking a cricket pitch and weather forecast before a match: strong past form helps, but sudden rain (macro rates) or unverified dressing-room gossip should never decide your whole scorecard.',
  hi: 'इसे क्रिकेट मैच से पहले पिच और मौसम देखने जैसा समझें: अच्छा फॉर्म मदद करता है, लेकिन अचानक बारिश (ब्याज दर) या बिना सबूत की अफवाहों पर पूरा भरोसा नहीं करना चाहिए।',
  bn: 'এটিকে ক্রিকেট ম্যাচের আগে পিচ ও আবহাওয়া দেখার মতো ভাবুন: ভালো ফর্ম সাহায্য করে, কিন্তু হঠাৎ বৃষ্টি (সুদের হার) বা যাচাই না-করা গুজবে পুরো সিদ্ধান্ত নেওয়া উচিত নয়।',
  ta: 'கிரிக்கெட் போட்டிக்கு முன் பிட்ச் மற்றும் வானிலையைப் பார்ப்பது போல் இது: முந்தைய திறன் உதவும், ஆனால் திடீர் மழை (வட்டி விகிதம்) அல்லது ஆதாரமற்ற வதந்திகளை நம்பக் கூடாது.',
  mr: 'हे क्रिकेट सामन्यापूर्वी खेळपट्टी आणि हवामान तपासण्यासारखे आहे: चांगला फॉर्म मदत करतो, पण अचानक पाऊस (व्याजदर) किंवा पुराव्याशिवायच्या अफवांवर विसंबून राहू नये.',
  te: 'క్రికెట్ మ్యాచ్‌కు ముందు పిచ్ మరియు వాతావరణం చూసినట్లే ఇది: మంచి ఫామ్ సహాయపడుతుంది, కానీ ఆకస్మిక వర్షం (వడ్డీ రేట్లు) లేదా ఆధారం లేని పుకార్లను నమ్మకూడదు.',
};

const GLOSSARY_BY_LANG: Record<SupportedLanguage, Array<{ term: string; plainMeaning: string }>> = {
  en: [
    { term: 'NIFTY 50 Benchmark', plainMeaning: 'An index tracking 50 of the largest companies on the NSE, used as the yardstick to measure relative performance.' },
    { term: 'Probability Outperform', plainMeaning: 'The model estimate (5%–95%) of how likely the stock is to beat NIFTY 50 over the chosen timeframe, not a guarantee.' },
    { term: 'Citation Audit', plainMeaning: 'A strict server check ensuring every bullet point matches an exact sentence inside a verified filing or news report.' },
    { term: 'Quarter-Kelly Sizing', plainMeaning: 'A conservative math formula that keeps paper position sizes small so one wrong call cannot hurt the portfolio.' },
  ],
  hi: [
    { term: 'निफ्टी 50 बेंचमार्क', plainMeaning: 'NSE की 50 बड़ी कंपनियों का सूचकांक, जिससे किसी शेयर के प्रदर्शन की तुलना की जाती है।' },
    { term: 'आउटपरफॉर्म संभावना', plainMeaning: 'मॉडल का अनुमान (5%–95%) कि तय समय में शेयर निफ्टी 50 से आगे रह सकता है — यह कोई गारंटी नहीं है।' },
    { term: 'स्रोत ऑडिट', plainMeaning: 'सर्वर की जांच जो सुनिश्चित करती है कि हर दावा किसी असली रिपोर्ट के सटीक वाक्य से जुड़ा हो।' },
  ],
  bn: [
    { term: 'নিফটি ৫০ বেঞ্চমার্ক', plainMeaning: 'NSE-র ৫০টি বড় কোম্পানির সূচক, যার সঙ্গে শেয়ারের পারফরম্যান্স তুলনা করা হয়।' },
    { term: 'সম্ভাবনা অনুমান', plainMeaning: 'মডেলের হিসাব (৫%–৯৫%) যে নির্দিষ্ট সময়ে শেয়ারটি নিফটি ৫০-কে ছাড়িয়ে যেতে পারে — এটি কোনো নিশ্চয়তা নয়।' },
    { term: 'উদ্ধৃতি যাচাই', plainMeaning: 'প্রতিটি দাবি আসল নথি বা রিপোর্টের নির্দিষ্ট লাইনের সঙ্গে মিলেছে কি না তার সার্ভার পরীক্ষা।' },
  ],
  ta: [
    { term: 'நிஃப்டி 50 அளவுகோல்', plainMeaning: 'NSE-இல் உள்ள 50 பெரிய நிறுவனங்களின் குறியீடு; பங்கின் செயல்பாட்டை இதனுடன் ஒப்பிடுவோம்.' },
    { term: 'சாத்தியக்கூறு மதிப்பீடு', plainMeaning: 'குறிப்பிட்ட காலத்தில் பங்கு நிஃப்டி 50-ஐ விட சிறப்பாக செயல்படும் என மாடல் மதிப்பிடும் வாய்ப்பு.' },
  ],
  mr: [
    { term: 'निफ्टी ५० बेंचमार्क', plainMeaning: 'NSE वरील ५० मोठ्या कंपन्यांचा निर्देशांक, ज्याच्याशी शेअरची तुलना केली जाते.' },
    { term: 'आउटपरफॉर्म शक्यता', plainMeaning: 'ठराविक कालावधीत शेअर निफ्टी ५० पेक्षा पुढे जाण्याची मॉडेलने काढलेली शक्यता.' },
  ],
  te: [
    { term: 'నిఫ్టీ 50 బెంచ్‌మార్క్', plainMeaning: 'NSE లోని 50 పెద్ద కంపెనీల సూచీ; దీనితో షేర్ పనితీరును పోలుస్తాము.' },
    { term: 'అవుట్‌పెర్ఫార్మ్ అంచనా', plainMeaning: 'ఎంచుకున్న సమయంలో షేర్ నిఫ్టీ 50 కంటే మెరుగ్గా ఉండేందుకు మోడల్ అంచనా వేసే శాతం.' },
  ],
};

/**
 * Produces localized, plain-language educational explanation consistent with Judge verdict (Rule D9).
 */
export function buildLocalizedExplanation(ctx: ExplainContext): ExplainOutput {
  const pct = Math.round(ctx.verdict.probabilityOutperform * 100);
  const firstDriver = ctx.verdict.keyDrivers[0];
  const firstRisk = ctx.verdict.keyRisks[0];
  const driverCite = firstDriver ? `[${firstDriver.docId}]` : '[D1]';
  const riskCite = firstRisk ? `[${firstRisk.docId}]` : '[D2]';

  const templates: Record<SupportedLanguage, Omit<ExplainOutput, 'language' | 'readingLevel' | 'glossary' | 'disclosure'>> = {
    en: {
      oneSentence: `The model estimates a ${pct}% chance that ${ctx.companyName} (${ctx.symbol}) beats NIFTY 50 over ${ctx.verdict.horizonDays} days ${driverCite}.`,
      whatsHappening:
        ctx.readingLevel === 'simple'
          ? `${ctx.companyName} has ${ctx.verdict.acceptedClaims.length} verified facts checked against filings and news ${driverCite}. Any unverified rumours or prompt tricks were filtered out before scoring.`
          : `${ctx.companyName} was evaluated across ${ctx.verdict.distinctTrustedSources} independent trusted source(s). Quantitative base rates and verified filings anchor the ${pct}% relative-outperformance estimate ${driverCite}.`,
      whyExxaThinksThis: `Bull and Bear analysts debated two rounds using quoted evidence ${driverCite}. ${ctx.verdict.thesis}`,
      whatCouldGoWrong: `Key risk to watch: ${firstRisk?.claim ?? 'Macro or sector sentiment could shift unexpectedly'} ${riskCite}. ${ctx.verdict.whatWouldChangeMind[0] ?? ''}`,
      analogy: ANALOGIES.en,
    },
    hi: {
      oneSentence: `मॉडल का अनुमान है कि अगले ${ctx.verdict.horizonDays} दिनों में ${ctx.companyName} (${ctx.symbol}) के निफ्टी 50 से बेहतर प्रदर्शन करने की ${pct}% संभावना है ${driverCite}।`,
      whatsHappening: `${ctx.companyName} के ${ctx.verdict.acceptedClaims.length} सत्यापित तथ्यों को एक्सचेंज फाइलिंग और विश्वसनीय खबरों से मिलाया गया है ${driverCite}। बिना सबूत की अफवाहों को पहले ही अलग कर दिया गया।`,
      whyExxaThinksThis: `बुल और बियर एजेंटों ने सटीक उद्धरणों के आधार पर दो दौर की बहस की ${driverCite}। जज मॉडल ने मात्रात्मक आधार-दर और सत्यापित सबूतों को जोड़कर ${pct}% अनुमान तय किया।`,
      whatCouldGoWrong: `मुख्य जोखिम: ${firstRisk?.claim ?? 'बाजार या सेक्टर की परिस्थितियां बदल सकती हैं'} ${riskCite}। इसलिए मॉडल केवल कागजी अभ्यास (पेपर ट्रेडिंग) में भी आकार सीमित रखता है।`,
      analogy: ANALOGIES.hi,
    },
    bn: {
      oneSentence: `মডেলের অনুমান অনুযায়ী আগামী ${ctx.verdict.horizonDays} দিনে ${ctx.companyName} (${ctx.symbol}) নিফটি ৫০-কে ছাড়িয়ে যাওয়ার সম্ভাবনা ${pct}% ${driverCite}।`,
      whatsHappening: `${ctx.companyName}-এর ${ctx.verdict.acceptedClaims.length}টি যাচাইকৃত তথ্য অফিসিয়াল ফাইলিং ও বিশ্বস্ত সংবাদ থেকে পরীক্ষা করা হয়েছে ${driverCite}। যাচাই না-করা গুজব আগেই বাদ দেওয়া হয়েছে।`,
      whyExxaThinksThis: `বুল এবং বিয়ার বিশ্লেষকরা নির্দিষ্ট উদ্ধৃতি নিয়ে দুই দফা বিতর্ক করেছেন ${driverCite}। পরিমাণগত বেস-রেট ও প্রমাণ মিলিয়ে ${pct}% অনুমান করা হয়েছে।`,
      whatCouldGoWrong: `প্রধান ঝুঁকি: ${firstRisk?.claim ?? 'সামষ্টিক অর্থনীতি বা সেক্টরের চাপ বাড়তে পারে'} ${riskCite}।`,
      analogy: ANALOGIES.bn,
    },
    ta: {
      oneSentence: `அடுத்த ${ctx.verdict.horizonDays} நாட்களில் ${ctx.companyName} (${ctx.symbol}) நிஃப்டி 50-ஐ விட சிறப்பாக செயல்பட ${pct}% வாய்ப்பு உள்ளதாக மாடல் மதிப்பிடுகிறது ${driverCite}.`,
      whatsHappening: `${ctx.companyName} பற்றிய ${ctx.verdict.acceptedClaims.length} சரிபார்க்கப்பட்ட தகவல்கள் அதிகாரப்பூர்வ ஆவணங்களுடன் ஒப்பிடப்பட்டன ${driverCite}. ஆதாரமற்ற வதந்திகள் தடுக்கப்பட்டன.`,
      whyExxaThinksThis: `புல் மற்றும் பியர் ஆய்வாளர்கள் மேற்கோள்களுடன் இரண்டு சுற்று விவாதம் நடத்தினர் ${driverCite}.`,
      whatCouldGoWrong: `கவனிக்க வேண்டிய ஆபத்து: ${firstRisk?.claim ?? 'சந்தை ஏற்ற இறக்கம்'} ${riskCite}.`,
      analogy: ANALOGIES.ta,
    },
    mr: {
      oneSentence: `पुढील ${ctx.verdict.horizonDays} दिवसांत ${ctx.companyName} (${ctx.symbol}) निफ्टी ५० पेक्षा पुढे जाण्याची ${pct}% शक्यता मॉडेलने वर्तवली आहे ${driverCite}.`,
      whatsHappening: `${ctx.companyName} मधील ${ctx.verdict.acceptedClaims.length} प्रमाणित मुद्दे अधिकृत कागदपत्रांमधून तपासले गेले आहेत ${driverCite}. पुराव्याशिवायच्या अफवा वेगळ्या केल्या आहेत.`,
      whyExxaThinksThis: `बुल आणि बेअर विश्लेषकांनी पुराव्यांसह दोन फेऱ्यांमध्ये चर्चा केली ${driverCite}.`,
      whatCouldGoWrong: `मुख्य धोका: ${firstRisk?.claim ?? 'क्षेत्रीय किंवा व्याजदर बदल'} ${riskCite}.`,
      analogy: ANALOGIES.mr,
    },
    te: {
      oneSentence: `రాబోయే ${ctx.verdict.horizonDays} రోజుల్లో ${ctx.companyName} (${ctx.symbol}) నిఫ్టీ 50 కంటే మెరుగ్గా ఉండే అవకాశం ${pct}% అని మోడల్ అంచనా వేస్తోంది ${driverCite}.`,
      whatsHappening: `${ctx.companyName} కు సంబంధించిన ${ctx.verdict.acceptedClaims.length} ధృవీకరించబడిన అంశాలు ఫైలింగ్‌లతో సరిపోల్చబడ్డాయి ${driverCite}. ఆధారం లేని పుకార్లను వేరు చేశారు.`,
      whyExxaThinksThis: `బుల్ మరియు బేర్ విశ్లేషకులు నేరుగా ఉల్లేఖనాలతో రెండు రౌండ్లు చర్చించారు ${driverCite}.`,
      whatCouldGoWrong: `ప్రధాన రిస్క్: ${firstRisk?.claim ?? 'మార్కెట్ ఒడిదుడుకులు'} ${riskCite}.`,
      analogy: ANALOGIES.te,
    },
  };

  const t = templates[ctx.language];
  const sanitize = (s: string) => sanitizeForbiddenPhrases(s).text;

  return {
    language: ctx.language,
    readingLevel: ctx.readingLevel,
    oneSentence: sanitize(t.oneSentence),
    whatsHappening: sanitize(t.whatsHappening),
    whyExxaThinksThis: sanitize(t.whyExxaThinksThis),
    whatCouldGoWrong: sanitize(t.whatCouldGoWrong),
    analogy: sanitize(t.analogy),
    glossary: GLOSSARY_BY_LANG[ctx.language],
    disclosure: STANDARD_RISK_DISCLOSURE,
  };
}
