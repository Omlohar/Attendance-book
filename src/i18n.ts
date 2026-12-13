import type { LangCode, ThemeColor, ThemePalette } from './types';

export const ThemePalettes: Record<ThemeColor, ThemePalette> = {
  '#054d44': { p: '#054d44', a: '#10b981', bg: '#bbf7d0', c: '#dcfce7', inBg: '#f0fdf4', d: '#bbf7d0', b: '#86efac', t: '#064e3b', ec: '#15803d', pc: '#b91c1c', bd: '#0f172a', dark: false },
  '#1e3a8a': { p: '#1e3a8a', a: '#3b82f6', bg: '#bfdbfe', c: '#dbeafe', inBg: '#eff6ff', d: '#bfdbfe', b: '#93c5fd', t: '#1e3a8a', ec: '#15803d', pc: '#b91c1c', bd: '#0f172a', dark: false },
  '#5b21b6': { p: '#5b21b6', a: '#8b5cf6', bg: '#ddd6fe', c: '#ede9fe', inBg: '#f5f3ff', d: '#ddd6fe', b: '#c4b5fd', t: '#4c1d95', ec: '#15803d', pc: '#b91c1c', bd: '#0f172a', dark: false },
  '#334155': { p: '#334155', a: '#64748b', bg: '#cbd5e1', c: '#e2e8f0', inBg: '#f1f5f9', d: '#cbd5e1', b: '#94a3b8', t: '#0f172a', ec: '#15803d', pc: '#b91c1c', bd: '#0f172a', dark: false },
  '#451a03': { p: '#451a03', a: '#d97706', bg: '#fde68a', c: '#fef3c7', inBg: '#fffbeb', d: '#fde68a', b: '#fcd34d', t: '#451a03', ec: '#15803d', pc: '#b91c1c', bd: '#0f172a', dark: false },
  '#7c2d12': { p: '#7c2d12', a: '#ef4444', bg: '#fecaca', c: '#fee2e2', inBg: '#fef2f2', d: '#fecaca', b: '#fca5a5', t: '#7f1d1d', ec: '#15803d', pc: '#b91c1c', bd: '#0f172a', dark: false },
  '#c2410c': { p: '#c2410c', a: '#f97316', bg: '#fed7aa', c: '#ffedd5', inBg: '#fff7ed', d: '#fed7aa', b: '#fdba74', t: '#7c2d12', ec: '#15803d', pc: '#b91c1c', bd: '#0f172a', dark: false },
  '#0f172a': { p: '#0f172a', a: '#22c55e', bg: '#020617', c: '#1e293b', inBg: '#334155', d: '#0f172a', b: '#475569', t: '#f8fafc', ec: '#4ade80', pc: '#f87171', bd: '#020617', dark: true },
};

export interface LangDict {
  title: string;
  tagline: string;
  loginSub: string;
  googleSignIn: string;
  orDivider: string;
  fbEmailPh: string;
  fbPassPh: string;
  fbLogin: string;
  fbReg: string;
  fbForgot: string;
  fbNeedConfig: string;
  fbFillBoth: string;
  fbNeedEmail: string;
  fbResetSent: string;
  fbRegDone: string;
  fbVerifyNeeded: string;
  fbResendVerify: string;
  fbVerifySent: string;
  fbEmailAuthDisabled: string;
  fbUnauthorizedDomain: string;
  fbPopupBlocked: string;
  fbErrPrefix: string;
  exitBtn: string;
  exitQ: string;
  exitSub: string;
  exitYes: string;
  exited: string;
  exitedHint: string;
  reopenBtn: string;
  pinSetupTitle: string;
  pinSetupSub: string;
  pinNewPh: string;
  pinConfirmPh: string;
  pinSaveBtn: string;
  pinNeed4Digits: string;
  pinMismatch: string;
  pinSaved: string;
  pinUnlockTitle: string;
  pinUnlockBtn: string;
  pinWrongErr: string;
  pinForgotBtn: string;
  pinResetGoogleHint: string;
  pinResetGoogleBtn: string;
  pinResetEmailHint: string;
  pinResetAccountPassPh: string;
  pinResetVerifyBtn: string;
  pinResetWrongAccPass: string;
  backToPinBtn: string;
  excelBtn: string;
  pdfBtn: string;
  pdfToast: string;
  pdfErr: string;
  excelCopied: string;
  totalRow: string;
  copyHint: string;
  closeWord: string;
  yearLbl: string;
  allYears: string;
  allMonths: string;
  months: string[];
  attLbl: string;
  dayUnit: string;
  noData: string;
  earn: string;
  paid: string;
  bal: string;
  petrolLbl: string;
  petrolWa: string;
  nameLbl: string;
  name: string;
  siteLbl: string;
  sitePh: string;
  rate: string;
  extra: string;
  upad: string;
  save: string;
  share: string;
  head: string[];
  cats: string[];
  atts: string[];
  delQ: string;
  noBtn: string;
  yesBtn: string;
  deleted: string;
  success: string;
  nameErr: string;
  bkSave: string;
  bkLoad: string;
  bkDone: string;
  bkErr: string;
  allWorkers: string;
  searchPh: string;
  update: string;
  cancelEdit: string;
  updated: string;
  editWord: string;
  installApp: string;
  iosTitle: string;
  iosSteps: string;
  offlineBanner: string;
  cycleLbl: string;
  activeCycle: string;
  allCycles: string;
  newCycleBtn: string;
  cycleModalTitle: string;
  cycleModalSub: string;
  cycleNameLbl: string;
  cycleDefaultName: string;
  cycleScopeAll: string;
  cycleScopeOne: string;
  cycleCarryFwd: string;
  cycleCarryDesc: string;
  cycleConfirmBtn: string;
  cycleClosedOk: string;
  cycleNoActive: string;
  cycleArchiveBanner: string;
  cycleBackActive: string;
  cycleReopenBtn: string;
  cycleReopenQ: string;
  cycleReopenYes: string;
  cycleReopenedOk: string;
  cycleTitleErr: string;
  themes: [ThemeColor, string][];
}

export const LangData: Record<LangCode, LangDict> = {
  hi: {
    title: 'डिजिटल अटेंडेंस बुक',
    tagline: 'X डिजिटल सॉल्यूशन • क्रिएटेड बाय पंकज लोहार',
    loginSub: 'अपने खाते में साइन इन करें',
    googleSignIn: 'Google से लॉगिन करें',
    orDivider: 'या Email से',
    fbEmailPh: 'Email ID डालें',
    fbPassPh: 'Password (कम से कम 6 अक्षर)',
    fbLogin: 'लॉगिन करें',
    fbReg: 'नया अकाउंट',
    fbForgot: 'पासवर्ड भूल गए?',
    fbNeedConfig: 'कनेक्शन तैयार हो रहा है — कृपया दोबारा कोशिश करें।',
    fbFillBoth: 'कृपया Email और Password दोनों डालें!',
    fbNeedEmail: 'कृपया पहले ऊपर अपना Email लिखें!',
    fbResetSent: 'पासवर्ड रीसेट लिंक आपके Email पर भेज दिया गया है!',
    fbRegDone: 'नया अकाउंट बन गया! कृपया Email वेरिफाई करें।',
    fbVerifyNeeded: 'कृपया अपने Email पर आया वेरिफिकेशन लिंक कन्फर्म करें, फिर लॉगिन करें।',
    fbResendVerify: 'वेरिफिकेशन Email फिर भेजें',
    fbVerifySent: 'वेरिफिकेशन लिंक आपके Email पर भेज दिया गया है!',
    fbEmailAuthDisabled: 'Email/Password लॉगिन अभी उपलब्ध नहीं है — कृपया Google से लॉगिन करें।',
    fbUnauthorizedDomain: 'यह वेबसाइट डोमेन ({host}) लॉगिन के लिए अधिकृत नहीं है। कृपया एडमिन सेटिंग्स में इसे जोड़ें।',
    fbPopupBlocked: 'ब्राउज़र ने लॉगिन पॉप-अप रोक दिया — कृपया पॉप-अप की अनुमति दें या दोबारा कोशिश करें।',
    fbErrPrefix: 'त्रुटि: ',
    exitBtn: 'बाहर निकलें (Exit)',
    exitQ: 'क्या आप एप्लीकेशन से बाहर जाना चाहते हैं?',
    exitSub: 'आपका सारा हिसाब सुरक्षित सेव है।',
    exitYes: 'हाँ, बाहर जाएं',
    exited: 'आप एप्लीकेशन से सुरक्षित बाहर आ गए हैं!',
    exitedHint: 'आपका हिसाब सुरक्षित सेव है। अब आप यह ऐप/टैब बंद कर सकते हैं।',
    reopenBtn: 'डायरी वापस खोलें',
    pinSetupTitle: '4 अंकों का पासवर्ड बनाएं',
    pinSetupSub: 'ऐप सुरक्षित खोलने के लिए अपना 4 अंकों का PIN सेट करें',
    pinNewPh: 'नया 4 अंकों का PIN लिखें',
    pinConfirmPh: 'दोबारा वही 4 अंक लिखें',
    pinSaveBtn: 'पासवर्ड सेव करें',
    pinNeed4Digits: 'कृपया सही 4 अंकों (0-9) का पासवर्ड लिखें!',
    pinMismatch: 'दोनों पासवर्ड एक जैसे नहीं हैं — कृपया दोबारा जांचें!',
    pinSaved: '4 अंकों का पासवर्ड सेट हो गया!',
    pinUnlockTitle: '4 अंकों का पासवर्ड डालें',
    pinUnlockBtn: 'डायरी खोलें',
    pinWrongErr: 'गलत पासवर्ड! कृपया सही 4 अंक डालें।',
    pinForgotBtn: 'पासवर्ड भूल गए?',
    pinResetGoogleHint: 'नया 4 अंकों का पासवर्ड बनाने के लिए अपने Google अकाउंट से वेरिफाई करें।',
    pinResetGoogleBtn: 'Google से वेरिफाई करें',
    pinResetEmailHint: 'नया 4 अंकों का पासवर्ड बनाने के लिए अपना Email लॉगिन पासवर्ड डालें:',
    pinResetAccountPassPh: 'अकाउंट लॉगिन पासवर्ड डालें',
    pinResetVerifyBtn: 'वेरिफाई करके नया PIN बनाएं',
    pinResetWrongAccPass: 'अकाउंट पासवर्ड गलत है — कृपया सही पासवर्ड डालें।',
    backToPinBtn: 'वापस PIN स्क्रीन पर जाएं',
    excelBtn: 'Copy Excel',
    pdfBtn: 'Save PDF',
    pdfToast: "प्रिंट स्क्रीन में 'Save as PDF' चुनकर सेव करें",
    pdfErr: 'PDF सेव करने के लिए इसे Chrome ब्राउज़र में खोलें',
    excelCopied: 'Excel के लिए कॉपी हो गया! अब Excel में Paste करें',
    totalRow: 'कुल टोटल',
    copyHint: 'नीचे से कॉपी करके Excel या Google Sheets में Paste करें:',
    closeWord: 'बंद करें',
    yearLbl: 'ब्यौरा:',
    allYears: 'सभी साल',
    allMonths: 'सभी महीने',
    months: ['जनवरी', 'फरवरी', 'मार्च', 'अप्रैल', 'मई', 'जून', 'जुलाई', 'अगस्त', 'सितंबर', 'अक्टूबर', 'नवंबर', 'दिसंबर'],
    attLbl: 'हाजिरी',
    dayUnit: 'दिन',
    noData: 'इस महीने/साल का कोई हिसाब नहीं है',
    earn: 'लेना',
    paid: 'ऊपाड',
    bal: 'बाकी',
    petrolLbl: 'किराया',
    petrolWa: 'किराया / पेट्रोल',
    nameLbl: 'नाम',
    name: 'नाम लिखें',
    siteLbl: 'साइट / जगह',
    sitePh: 'साइट / जगह',
    rate: 'रेट (₹)',
    extra: 'किराया/पेट्रोल (+)',
    upad: 'ऊपाड (-)',
    save: 'हिसाब सेव करें',
    share: 'WhatsApp भेजें',
    head: ['तारीख', 'साइट', 'हाजिरी', 'किराया', 'लेना', 'ऊपाड', 'हटाएं'],
    cats: ['कारपेंटर', 'कड़िया', 'टाइल्स', 'पॉलिश', 'पीओपी', 'हेल्पर'],
    atts: ['1 दिन', '1.5 दिन', '2 दिन', '0.5 दिन', 'छुट्टी', 'अमावस'],
    delQ: 'क्या आप यह हिसाब हटाना चाहते हैं?',
    noBtn: 'नहीं',
    yesBtn: 'हाँ, हटाएं',
    deleted: 'हिसाब हटा दिया गया!',
    success: 'हिसाब सेव हो गया!',
    nameErr: 'कृपया नाम लिखें!',
    bkSave: 'बैकअप सेव',
    bkLoad: 'बैकअप लोड',
    bkDone: 'बैकअप सफलतापूर्वक वापस आ गया!',
    bkErr: 'सही बैकअप फ़ाइल चुनें!',
    allWorkers: 'सभी नाम',
    searchPh: 'साइट, नाम या तारीख खोजें...',
    update: 'बदलाव सेव करें',
    cancelEdit: 'रद्द करें',
    updated: 'हिसाब अपडेट हो गया!',
    editWord: 'बदलें',
    installApp: 'ऐप इंस्टॉल',
    iosTitle: 'iPhone / iPad पर इंस्टॉल करें',
    iosSteps: '1. Safari में नीचे Share बटन दबाएं।\n2. नीचे स्क्रॉल करके Add to Home Screen चुनें।',
    offlineBanner: 'इंटरनेट कनेक्शन बंद है — नेट आते ही डेटा सिंक होगा',
    cycleLbl: 'हिसाब:',
    activeCycle: 'चालू हिसाब (नया)',
    allCycles: 'सभी हिसाब (कुल)',
    newCycleBtn: 'नया हिसाब',
    cycleModalTitle: 'अमावस / हिसाब क्लोज़ करें',
    cycleModalSub: 'मौजूदा हिसाब सुरक्षित क्लाउड में सेव होकर नया खाली पेज शुरू हो जाएगा।',
    cycleNameLbl: 'इस हिसाब का नाम लिखें',
    cycleDefaultName: 'अमावस हिसाब',
    cycleScopeAll: 'सभी कारीगरों का पूरा हिसाब',
    cycleScopeOne: 'सिर्फ {name} का हिसाब',
    cycleCarryFwd: 'बचा हुआ बकाया (₹{amt}) नए हिसाब में आगे जोड़ें',
    cycleCarryDesc: 'अमावस पिछला बकाया',
    cycleConfirmBtn: 'सेव करके नया शुरू करें',
    cycleClosedOk: 'हिसाब क्लाउड में सेव हो गया — नया हिसाब शुरू!',
    cycleNoActive: 'क्लोज़ करने के लिए अभी कोई नया हिसाब नहीं है',
    cycleArchiveBanner: 'पुराना सेव किया गया हिसाब',
    cycleBackActive: 'चालू हिसाब में जाएं',
    cycleReopenBtn: 'वापस चालू में लाएं',
    cycleReopenQ: 'क्या इस पुराने हिसाब को वापस चालू हिसाब में मिलाना है?',
    cycleReopenYes: 'हाँ, वापस लाएं',
    cycleReopenedOk: 'पुराना हिसाब वापस चालू में आ गया!',
    cycleTitleErr: 'कृपया इस हिसाब का नाम लिखें!',
    themes: [
      ['#054d44', 'हरा'],
      ['#1e3a8a', 'ब्लू'],
      ['#5b21b6', 'जामुनी'],
      ['#334155', 'ग्रे'],
      ['#451a03', 'ब्राउन'],
      ['#7c2d12', 'मैरून'],
      ['#c2410c', 'संतरी'],
      ['#0f172a', 'डार्क'],
    ],
  },
  gu: {
    title: 'ડિજિટલ અટેન્ડન્સ બુક',
    tagline: 'X ડિજિટલ સોલ્યુશન • ક્રિએટેડ બાય પંકજ લોહાર',
    loginSub: 'તમારા એકાઉન્ટમાં સાઇન ઇન કરો',
    googleSignIn: 'Google થી લોગિન કરો',
    orDivider: 'અથવા Email થી',
    fbEmailPh: 'Email ID લખો',
    fbPassPh: 'Password (ઓછામાં ઓછા 6 અક્ષર)',
    fbLogin: 'લોગિન કરો',
    fbReg: 'નવું એકાઉન્ટ',
    fbForgot: 'પાસવર્ડ ભૂલી ગયા?',
    fbNeedConfig: 'કનેક્શન તૈયાર થઈ રહ્યું છે — કૃપા કરીને ફરી પ્રયાસ કરો.',
    fbFillBoth: 'કૃપા કરીને Email અને Password બંને લખો!',
    fbNeedEmail: 'કૃપા કરીને પહેલા Email લખો!',
    fbResetSent: 'પાસવર્ડ રીસેટ લિંક તમારા Email પર મોકલી છે!',
    fbRegDone: 'નવું એકાઉન્ટ બની ગયું! કૃપા કરીને Email વેરિફાય કરો.',
    fbVerifyNeeded: 'કૃપા કરીને તમારા Email પર આવેલ વેરિફિકેશન લિંક કન્ફર્મ કરો.',
    fbResendVerify: 'વેરિફિકેશન Email ફરી મોકલો',
    fbVerifySent: 'વેરિફિકેશન લિંક તમારા Email પર મોકલી છે!',
    fbEmailAuthDisabled: 'Email/Password લોગિન હાલમાં ઉપલબ્ધ નથી — કૃપા કરીને Google થી લોગિન કરો.',
    fbUnauthorizedDomain: 'આ વેબસાઇટ ડોમેન ({host}) લોગિન માટે અધિકૃત નથી. કૃપા કરીને એડમિન સેટિંગ્સમાં ઉમેરો.',
    fbPopupBlocked: 'બ્રાઉઝરે લોગિન પોપ-અપ રોક્યું છે — કૃપા કરીને પોપ-અપ પરવાનગી આપો અને ફરી પ્રયાસ કરો.',
    fbErrPrefix: 'ભૂલ: ',
    exitBtn: 'બહાર નીકળો (Exit)',
    exitQ: 'શું તમે એપ્લિકેશનમાંથી બહાર જવા માંગો છો?',
    exitSub: 'તમારો બધો હિસાબ સુરક્ષિત સેવ છે.',
    exitYes: 'હા, બહાર જાઓ',
    exited: 'તમે એપ્લિકેશનમાંથી સુરક્ષિત બહાર આવી ગયા છો!',
    exitedHint: 'તમારો બધો હિસાબ સુરક્ષિત સેવ છે. હવે તમે આ એપ/ટેબ બંધ કરી શકો છો.',
    reopenBtn: 'ડાયરી ફરી ખોલો',
    pinSetupTitle: '4 અંકનો પાસવર્ડ બનાવો',
    pinSetupSub: 'એપ સુરક્ષિત ખોલવા માટે તમારો 4 અંકનો PIN સેટ કરો',
    pinNewPh: 'નવો 4 અંકનો PIN લખો',
    pinConfirmPh: 'ફરીથી તે જ 4 અંક લખો',
    pinSaveBtn: 'પાસવર્ડ સેવ કરો',
    pinNeed4Digits: 'કૃપા કરીને સાચો 4 અંક (0-9) નો પાસવર્ડ લખો!',
    pinMismatch: 'બંને પાસવર્ડ સરખા નથી — કૃપા કરીને ફરી તપાસો!',
    pinSaved: '4 અંકનો પાસવર્ડ સેટ થઈ ગયો!',
    pinUnlockTitle: '4 અંકનો પાસવર્ડ નાખો',
    pinUnlockBtn: 'ડાયરી ખોલો',
    pinWrongErr: 'ખોટો પાસવર્ડ! કૃપા કરીને સાચા 4 અંક નાખો.',
    pinForgotBtn: 'પાસવર્ડ ભૂલી ગયા?',
    pinResetGoogleHint: 'નવો 4 અંકનો પાસવર્ડ બનાવવા માટે તમારા Google એકાઉન્ટથી વેરિફાય કરો.',
    pinResetGoogleBtn: 'Google થી વેરિફાય કરો',
    pinResetEmailHint: 'નવો 4 અંકનો પાસવર્ડ બનાવવા માટે તમારો Email લોગિન પાસવર્ડ નાખો:',
    pinResetAccountPassPh: 'એકાઉન્ટ લોગિન પાસવર્ડ નાખો',
    pinResetVerifyBtn: 'વેરિફાય કરીને નવો PIN બનાવો',
    pinResetWrongAccPass: 'એકાઉન્ટ પાસવર્ડ ખોટો છે — કૃપા કરીને સાચો પાસવર્ડ નાખો.',
    backToPinBtn: 'પાછા PIN સ્ક્રીન પર જાઓ',
    excelBtn: 'Copy Excel',
    pdfBtn: 'Save PDF',
    pdfToast: "પ્રિન્ટ સ્ક્રીનમાં 'Save as PDF' પસંદ કરીને સેવ કરો",
    pdfErr: 'PDF સેવ કરવા માટે Chrome બ્રાઉઝરમાં ખોલો',
    excelCopied: 'Excel માટે કોપી થઈ ગયું! હવે Excel માં Paste કરો',
    totalRow: 'કુલ ટોટલ',
    copyHint: 'નીચેથી કોપી કરીને Excel કે Google Sheets માં Paste કરો:',
    closeWord: 'બંધ કરો',
    yearLbl: 'હિસાબ:',
    allYears: 'બધા વર્ષ',
    allMonths: 'બધા મહિના',
    months: ['જાન્યુઆરી', 'ફેબ્રુઆરી', 'માર્ચ', 'એપ્રિલ', 'મે', 'જૂન', 'જુલાઈ', 'ઓગસ્ટ', 'સપ્ટેમ્બર', 'ઓક્ટોબર', 'નવેમ્બર', 'ડિસેમ્બર'],
    attLbl: 'હાજરી',
    dayUnit: 'દિવસ',
    noData: 'આ મહિના/વર્ષનો કોઈ હિસાબ નથી',
    earn: 'લેવાના',
    paid: 'ઉપાડ',
    bal: 'બાકી',
    petrolLbl: 'કિરાયું',
    petrolWa: 'ભાડું / પેટ્રોલ',
    nameLbl: 'નામ',
    name: 'નામ લખો',
    siteLbl: 'સાઇટ / જગ્યા',
    sitePh: 'સાઇટ / જગ્યા',
    rate: 'ભાવ (₹)',
    extra: 'ભાડું/પેટ્રોલ (+)',
    upad: 'ઉપાડ (-)',
    save: 'હિસાબ સેવ કરો',
    share: 'WhatsApp મોકલો',
    head: ['તારીખ', 'સાઇટ', 'હાજરી', 'કિરાયું', 'લેવાના', 'ઉપાડ', 'કાઢો'],
    cats: ['સુથાર', 'કડિયા', 'ટાઇલ્સ', 'પોલિશ', 'પીઓપી', 'મજૂર'],
    atts: ['૧ દિવસ', '૧.૫ દિવસ', '૨ દિવસ', '૦.૫ દિવસ', 'રજા', 'અમાસ'],
    delQ: 'શું તમે આ હિસાબ કાઢવા માંગો છો?',
    noBtn: 'ના',
    yesBtn: 'હા, કાઢો',
    deleted: 'હિસાબ કાઢી નાખ્યો!',
    success: 'હિસાબ સેવ થઈ ગયું!',
    nameErr: 'કૃપા કરીને નામ લખો!',
    bkSave: 'બેકઅપ સેવ',
    bkLoad: 'બેકઅપ લોડ',
    bkDone: 'બેકઅપ સફળતાપૂર્વક આવી ગયું!',
    bkErr: 'સાચી બેકઅપ ફાઇલ પસંદ કરો!',
    allWorkers: 'બધા નામ',
    searchPh: 'સાઇટ, નામ કે તારીખ શોધો...',
    update: 'ફેરફાર સેવ કરો',
    cancelEdit: 'રદ કરો',
    updated: 'હિસાબ અપડેટ થઈ ગયું!',
    editWord: 'સુધારો',
    installApp: 'એપ ઇન્સ્ટોલ',
    iosTitle: 'iPhone / iPad પર ઇન્સ્ટોલ કરો',
    iosSteps: '1. Safari માં નીચે Share બટન દબાવો.\n2. નીચે જઈને Add to Home Screen પસંદ કરો.',
    offlineBanner: 'ઇન્ટરનેટ બંધ છે — નેટ આવતાં જ ડેટા સિंक થશે',
    cycleLbl: 'હિસાબ:',
    activeCycle: 'ચાલુ હિસાબ (નવો)',
    allCycles: 'બધા હિસાબ (કુલ)',
    newCycleBtn: 'નવો હિસાબ',
    cycleModalTitle: 'અમાસ / હિસાબ ક્લોઝ કરો',
    cycleModalSub: 'હાલનો હિસાબ સુરક્ષિત ક્લાઉડમાં સેવ થઈ જશે અને નવું ખાલી પેજ શરૂ થશે.',
    cycleNameLbl: 'આ હિસાબનું નામ લખો',
    cycleDefaultName: 'અમાસ હિસાબ',
    cycleScopeAll: 'બધા કારીગરોનો પૂરો હિસાબ',
    cycleScopeOne: 'ફક્ત {name} નો હિસાબ',
    cycleCarryFwd: 'બાકી નીકળતી રકમ (₹{amt}) નવા હિસાબમાં આગળ ઉમેરો',
    cycleCarryDesc: 'અમાસ પાછલી બાકી',
    cycleConfirmBtn: 'સેવ કરીને નવું શરૂ કરો',
    cycleClosedOk: 'હિસાબ ક્લાઉડમાં સેવ થઈ ગયો — નવો હિસાબ શરૂ!',
    cycleNoActive: 'ક્લોઝ કરવા માટે હાલ કોઈ નવો હિસાબ નથી',
    cycleArchiveBanner: 'જૂનો સેવ કરેલો હિસાબ',
    cycleBackActive: 'ચાલુ હિસાબમાં જાઓ',
    cycleReopenBtn: 'ફરી ચાલુમાં લાવો',
    cycleReopenQ: 'શું આ જૂના હિસાબને ફરી ચાલુ હિસાબમાં ભેળવવો છે?',
    cycleReopenYes: 'હા, પાછો લાવો',
    cycleReopenedOk: 'જૂનો હિસાબ ફરી ચાલુમાં આવી ગયો!',
    cycleTitleErr: 'કૃપા કરીને આ હિસાબનું નામ લખો!',
    themes: [
      ['#054d44', 'લીલો'],
      ['#1e3a8a', 'બ્લુ'],
      ['#5b21b6', 'જામુની'],
      ['#334155', 'ગ્રે'],
      ['#451a03', 'બ્રાઉન'],
      ['#7c2d12', 'મરૂન'],
      ['#c2410c', 'નારંગી'],
      ['#0f172a', 'ડાર્ક'],
    ],
  },
  en: {
    title: 'Digital Attendance Book',
    tagline: 'X Digital Solution • Created by Pankaj Lohar',
    loginSub: 'Sign in to access your ledger',
    googleSignIn: 'Continue with Google',
    orDivider: 'or with Email',
    fbEmailPh: 'Enter Email ID',
    fbPassPh: 'Password (Min 6 chars)',
    fbLogin: 'Login',
    fbReg: 'New Account',
    fbForgot: 'Forgot Password?',
    fbNeedConfig: 'Connecting to cloud service — please try again.',
    fbFillBoth: 'Please enter both Email and Password!',
    fbNeedEmail: 'Please enter your Email first!',
    fbResetSent: 'Password reset link sent to your Email!',
    fbRegDone: 'Account created! Please verify your email.',
    fbVerifyNeeded: 'Please verify your email via the link sent to your inbox before continuing.',
    fbResendVerify: 'Resend verification email',
    fbVerifySent: 'Verification email sent!',
    fbEmailAuthDisabled: 'Email/Password sign-in is unavailable — please continue with Google.',
    fbUnauthorizedDomain: 'This website domain ({host}) is not authorized for sign-in yet. Please add it in admin settings.',
    fbPopupBlocked: 'Browser blocked the sign-in popup. Allow popups and try again.',
    fbErrPrefix: 'Error: ',
    exitBtn: 'Exit Application',
    exitQ: 'Do you want to exit the application?',
    exitSub: 'All your records are safely saved.',
    exitYes: 'Yes, Exit',
    exited: 'Exited application safely!',
    exitedHint: 'All your records are safely saved. You may close this window now.',
    reopenBtn: 'Open Ledger Again',
    pinSetupTitle: 'Create 4-Digit PIN',
    pinSetupSub: 'Set a 4-digit PIN to unlock your attendance book',
    pinNewPh: 'Enter 4-digit PIN',
    pinConfirmPh: 'Confirm 4-digit PIN',
    pinSaveBtn: 'Save PIN',
    pinNeed4Digits: 'Please enter a valid 4-digit numeric PIN!',
    pinMismatch: 'PINs do not match — please check again!',
    pinSaved: '4-digit PIN saved successfully!',
    pinUnlockTitle: 'Enter 4-Digit PIN',
    pinUnlockBtn: 'Unlock Book',
    pinWrongErr: 'Wrong PIN! Please enter the right 4 digits.',
    pinForgotBtn: 'Forgot PIN?',
    pinResetGoogleHint: 'Verify your Google account to create a new 4-digit PIN.',
    pinResetGoogleBtn: 'Verify with Google',
    pinResetEmailHint: 'Enter your account login password to set a new 4-digit PIN:',
    pinResetAccountPassPh: 'Enter account password',
    pinResetVerifyBtn: 'Verify & Reset PIN',
    pinResetWrongAccPass: 'Incorrect account password — please try again.',
    backToPinBtn: 'Back to PIN Screen',
    excelBtn: 'Copy Excel',
    pdfBtn: 'Save PDF',
    pdfToast: "Choose 'Save as PDF' in the Print dialog",
    pdfErr: 'Open in Chrome browser to Save PDF',
    excelCopied: 'Copied for Excel! Paste in Excel / Sheets',
    totalRow: 'Grand Total',
    copyHint: 'Copy below and Paste into Excel or Google Sheets:',
    closeWord: 'Close',
    yearLbl: 'Report:',
    allYears: 'All Years',
    allMonths: 'All Months',
    months: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
    attLbl: 'Duty',
    dayUnit: 'Days',
    noData: 'No entries for this period',
    earn: 'Earn',
    paid: 'Paid',
    bal: 'Bal',
    petrolLbl: 'Rent',
    petrolWa: 'Rent / Petrol',
    nameLbl: 'Name',
    name: 'Enter Name',
    siteLbl: 'Site / Place',
    sitePh: 'Site / Place',
    rate: 'Rate (₹)',
    extra: 'Rent/Petrol (+)',
    upad: 'Paid (-)',
    save: 'Save Entry',
    share: 'WhatsApp',
    head: ['Date', 'Site', 'Duty', 'Rent', 'Earn', 'Paid', 'Del'],
    cats: ['Carpenter', 'Mason', 'Tiles', 'Polish', 'P.O.P', 'Helper'],
    atts: ['1 Day', '1.5 Day', '2 Day', '0.5 Day', 'Holiday', 'Amavas'],
    delQ: 'Delete this entry?',
    noBtn: 'No',
    yesBtn: 'Yes, Delete',
    deleted: 'Entry deleted!',
    success: 'Entry saved!',
    nameErr: 'Please enter Name!',
    bkSave: 'Backup',
    bkLoad: 'Restore',
    bkDone: 'Backup restored successfully!',
    bkErr: 'Please choose a valid backup file!',
    allWorkers: 'All Names',
    searchPh: 'Search site, name, or date...',
    update: 'Update Entry',
    cancelEdit: 'Cancel',
    updated: 'Entry updated!',
    editWord: 'Edit',
    installApp: 'Install App',
    iosTitle: 'Install on iPhone / iPad',
    iosSteps: '1. Tap the Share button in Safari toolbar.\n2. Scroll down and tap Add to Home Screen.',
    offlineBanner: 'No internet connection — changes will sync once online',
    cycleLbl: 'Cycle:',
    activeCycle: 'Active Register',
    allCycles: 'All History',
    newCycleBtn: 'New Cycle',
    cycleModalTitle: 'Close & Start Fresh Cycle',
    cycleModalSub: 'Your current ledger will be saved to cloud archive and a fresh 0-balance register will start.',
    cycleNameLbl: 'Cycle / Period Name',
    cycleDefaultName: 'Amavas Settlement',
    cycleScopeAll: 'All workers active entries',
    cycleScopeOne: 'Only {name} active entries',
    cycleCarryFwd: 'Carry forward remaining balance (₹{amt}) to new cycle',
    cycleCarryDesc: 'Previous Cycle Balance',
    cycleConfirmBtn: 'Save & Start Fresh',
    cycleClosedOk: 'Cycle archived to cloud — fresh register started!',
    cycleNoActive: 'No active entries to close right now',
    cycleArchiveBanner: 'Saved Archive Cycle',
    cycleBackActive: 'Back to Active',
    cycleReopenBtn: 'Restore to Active',
    cycleReopenQ: 'Restore this saved cycle back into the active register?',
    cycleReopenYes: 'Yes, Restore',
    cycleReopenedOk: 'Cycle restored to active register!',
    cycleTitleErr: 'Please enter a name for this cycle!',
    themes: [
      ['#054d44', 'Green'],
      ['#1e3a8a', 'Blue'],
      ['#5b21b6', 'Purple'],
      ['#334155', 'Grey'],
      ['#451a03', 'Brown'],
      ['#7c2d12', 'Maroon'],
      ['#c2410c', 'Orange'],
      ['#0f172a', 'Dark'],
    ],
  },
};
