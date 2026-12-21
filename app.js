const $ = id => document.getElementById(id);
const S = { page: 1, ayahs: [], sel: -1, loadId: 0, audio: null, surahs: null };
const cache = {};
const store = {
  get: k => { try { return localStorage.getItem(k); } catch (e) { return null; } },
  set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} }
};
// Number shown on screen: in Al-Fatihah the Bismillah is an unnumbered heading, so verses shift down by one.
const shownNo = a => a.surah.number === 1 ? a.numberInSurah - 1 : a.numberInSurah;
const JUZ = ['الأَوَّلُ', 'الثَّانِي', 'الثَّالِثُ', 'الرَّابِعُ', 'الخَامِسُ', 'السَّادِسُ', 'السَّابِعُ', 'الثَّامِنُ', 'التَّاسِعُ', 'العَاشِرُ',
  'الحَادِي عَشَرَ', 'الثَّانِي عَشَرَ', 'الثَّالِثَ عَشَرَ', 'الرَّابِعَ عَشَرَ', 'الخَامِسَ عَشَرَ', 'السَّادِسَ عَشَرَ', 'السَّابِعَ عَشَرَ', 'الثَّامِنَ عَشَرَ', 'التَّاسِعَ عَشَرَ', 'العِشْرُونَ',
  'الحَادِي وَالعِشْرُونَ', 'الثَّانِي وَالعِشْرُونَ', 'الثَّالِثُ وَالعِشْرُونَ', 'الرَّابِعُ وَالعِشْرُونَ', 'الخَامِسُ وَالعِشْرُونَ', 'السَّادِسُ وَالعِشْرُونَ', 'السَّابِعُ وَالعِشْرُونَ', 'الثَّامِنُ وَالعِشْرُونَ', 'التَّاسِعُ وَالعِشْرُونَ', 'الثَّلَاثُونَ'];
const ar = n => String(n).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
// Text from outside APIs is never trusted as HTML: turn < > & " into harmless characters first.
const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// ---------- App language ----------
// The language picked in the translation list (☰ → 📜) is also the language of every button, caption and
// message. "العربية (بدون ترجمة)" = Arabic. The Mushaf pages themselves always stay Arabic.
// Each entry: [Arabic, English, Français, اردو, Türkçe]. A function entry gets extra values (numbers, names).
const LANGS = ['ar', 'en', 'fr', 'ur', 'tr'];
const LANG_OF = { 'en.sahih': 'en', 'fr.hamidullah': 'fr', 'ur.jalandhry': 'ur', 'tr.diyanet': 'tr', none: 'ar' };
let L = 'ar';
const I18N = {
  title: ['مصحفي', 'Mushafi', 'Mushafi', 'مصحفی', 'Mushafi'],
  menu: ['القائمة', 'Menu', 'Menu', 'مینو', 'Menü'],
  bigger: ['تكبير الخط', 'Larger text', 'Agrandir le texte', 'متن بڑا کریں', 'Yazıyı büyüt'],
  smaller: ['تصغير الخط', 'Smaller text', 'Réduire le texte', 'متن چھوٹا کریں', 'Yazıyı küçült'],
  prevT: ['الصفحة السابقة', 'Previous page', 'Page précédente', 'پچھلا صفحہ', 'Önceki sayfa'],
  prev: ['السابقة', 'Previous', 'Précédente', 'پچھلا', 'Önceki'],
  pageNo: ['رقم الصفحة', 'Page number', 'Numéro de page', 'صفحہ نمبر', 'Sayfa numarası'],
  page: ['الصفحة', 'Page', 'Page', 'صفحہ', 'Sayfa'],
  nextT: ['الصفحة التالية', 'Next page', 'Page suivante', 'اگلا صفحہ', 'Sonraki sayfa'],
  next: ['التالية', 'Next', 'Suivante', 'اگلا', 'Sonraki'],
  play: ['تشغيل', 'Play', 'Lecture', 'چلائیں', 'Oynat'],
  stop: ['إيقاف', 'Stop', 'Arrêt', 'روکیں', 'Durdur'],
  repT: ['تكرار الآيات', 'Repeat ayahs', 'Répéter les versets', 'آیات دہرائیں', 'Ayetleri tekrarla'],
  rep: ['تكرار', 'Repeat', 'Répéter', 'دہرائیں', 'Tekrar'],
  speak: ['تحدث', 'Speak', 'Parler', 'بولیں', 'Konuş'],
  surahs: ['السور', 'Surahs', 'Sourates', 'سورتیں', 'Sureler'],
  turnT: ['طريقة تقليب الصفحات', 'Page turn style', 'Façon de tourner les pages', 'صفحہ پلٹنے کا انداز', 'Sayfa çevirme şekli'],
  turn: ['التقليب', 'Turning', 'Tourner', 'پلٹنا', 'Çevirme'],
  colors: ['الألوان', 'Colours', 'Couleurs', 'رنگ', 'Renkler'],
  th_light: ['فاتح', 'Light', 'Clair', 'ہلکا', 'Açık'],
  th_sepia: ['كريمي', 'Cream', 'Crème', 'کریم', 'Krem'],
  th_green: ['أخضر', 'Green', 'Vert', 'سبز', 'Yeşil'],
  th_blue: ['أزرق', 'Blue', 'Bleu', 'نیلا', 'Mavi'],
  th_rose: ['وردي', 'Rose', 'Rose', 'گلابی', 'Pembe'],
  th_dark: ['داكن', 'Dark', 'Sombre', 'گہرا', 'Koyu'],
  th_night: ['ليلي', 'Night', 'Nuit', 'رات', 'Gece'],
  vlT: ['لغة الصوت', 'Voice language', 'Langue de la voix', 'آواز کی زبان', 'Ses dili'],
  vl: ['اللغة', 'Voice', 'Voix', 'آواز', 'Ses'],
  fs: ['ملء الشاشة', 'Full screen', 'Plein écran', 'پوری اسکرین', 'Tam ekran'],
  fsExit: ['خروج من ملء الشاشة', 'Exit full screen', 'Quitter le plein écran', 'پوری اسکرین بند کریں', 'Tam ekrandan çık'],
  listen: ['▶ استمع من هنا', '▶ Listen from here', '▶ Écouter d’ici', '▶ یہاں سے سنیں', '▶ Buradan dinle'],
  close: ['إغلاق', 'Close', 'Fermer', 'بند کریں', 'Kapat'],
  closeX: ['✕ إغلاق', '✕ Close', '✕ Fermer', '✕ بند کریں', '✕ Kapat'],
  tafsir: ['التفسير الميسر', 'Tafsir Al-Muyassar (Arabic)', 'Tafsir Al-Muyassar (en arabe)', 'تفسیر میسر (عربی)', 'El-Müyesser tefsiri (Arapça)'],
  askL: ['اسأل عن هذه الآية', 'Ask about this ayah', 'Une question sur ce verset', 'اس آیت کے بارے میں پوچھیں', 'Bu ayet hakkında sor'],
  askPh: ['اكتب سؤالك عن هذه الآية...', 'Type your question about this ayah...', 'Écrivez votre question sur ce verset...', 'اس آیت کے بارے میں اپنا سوال لکھیں...', 'Bu ayet hakkındaki sorunuzu yazın...'],
  ask: ['اسأل', 'Ask', 'Demander', 'پوچھیں', 'Sor'],
  askNote: ['إجابة آلية مبنية على تفسير الميسر فقط، وقد تخطئ. للفتاوى راجع أهل العلم.',
    'An automatic answer based only on Tafsir Al-Muyassar; it can be wrong. For religious rulings, ask a qualified scholar.',
    'Réponse automatique fondée uniquement sur le Tafsir Al-Muyassar ; elle peut se tromper. Pour les avis religieux, consultez un savant.',
    'یہ خودکار جواب صرف تفسیر میسر پر مبنی ہے اور غلط ہو سکتا ہے۔ فتویٰ کے لیے اہلِ علم سے رجوع کریں۔',
    'Yalnızca El-Müyesser tefsirine dayanan otomatik bir cevaptır, hatalı olabilir. Dini hükümler için bir âlime danışın.'],
  repCount: ['عدد مرات تكرار كل آية', 'How many times to repeat each ayah', 'Nombre de répétitions de chaque verset', 'ہر آیت کتنی بار دہرائی جائے', 'Her ayet kaç kez tekrarlansın'],
  repNone: ['بدون', 'None', 'Aucune', 'کوئی نہیں', 'Yok'],
  repOther: ['عدد آخر:', 'Other number:', 'Autre nombre :', 'دوسری تعداد:', 'Başka sayı:'],
  repNext: ['الانتقال تلقائياً إلى الآية التالية بعد انتهاء التكرار', 'Go on to the next ayah when the repeats are done',
    'Passer au verset suivant après les répétitions', 'تکرار ختم ہونے پر خودبخود اگلی آیت پر جائیں', 'Tekrar bitince sonraki ayete geç'],
  repPlay: ['▶ تشغيل التكرار', '▶ Play repeat', '▶ Lancer la répétition', '▶ تکرار چلائیں', '▶ Tekrarı başlat'],
  repStop: ['■ إيقاف', '■ Stop', '■ Arrêt', '■ روکیں', '■ Durdur'],
  repNote: ['يبدأ من الآية المحددة، أو من أول آية في الصفحة. يعمل مع جميع القرّاء.',
    'Starts from the selected ayah, or the first ayah on the page. Works with every reciter.',
    'Commence au verset choisi, ou au premier verset de la page. Fonctionne avec tous les récitateurs.',
    'منتخب آیت سے، یا صفحے کی پہلی آیت سے شروع ہوتا ہے۔ سب قاریوں کے ساتھ چلتا ہے۔',
    'Seçilen ayetten veya sayfanın ilk ayetinden başlar. Bütün kârilerle çalışır.'],
  repEach: [n => `كل آية ستُكرَّر ${n} مرة.`, n => `Each ayah will be repeated ${n} times.`, n => `Chaque verset sera répété ${n} fois.`,
    n => `ہر آیت ${n} بار دہرائی جائے گی۔`, n => `Her ayet ${n} kez tekrarlanacak.`],
  repOff: ['بدون تكرار (قراءة عادية).', 'No repeat (normal reading).', 'Pas de répétition (lecture normale).', 'کوئی تکرار نہیں (عام تلاوت)۔', 'Tekrar yok (normal okuma).'],
  repNow: [(r, n, m) => `${r} — التكرار ${n} من ${m}`, (r, n, m) => `${r} — repeat ${n} of ${m}`, (r, n, m) => `${r} — répétition ${n} sur ${m}`,
    (r, n, m) => `${r} — تکرار ${n} از ${m}`, (r, n, m) => `${r} — tekrar ${n} / ${m}`],
  // Repeating a group of ayahs together (e.g. 4 ayahs, then the same 4 again).
  grpCount: ['عدد الآيات التي تُكرَّر معًا', 'How many ayahs to repeat together', 'Nombre de versets répétés ensemble',
    'کتنی آیات ایک ساتھ دہرائی جائیں', 'Kaç ayet birlikte tekrarlansın'],
  grpTimes: ['كم مرة تُكرَّر المجموعة كلها', 'How many times to repeat the whole group', 'Combien de fois répéter tout le groupe',
    'پورا گروپ کتنی بار دہرایا جائے', 'Grubun tamamı kaç kez tekrarlansın'],
  grpEach: [(g, t) => `${g} آيات تُقرأ معًا، وتُكرَّر المجموعة: ${t}.`, (g, t) => `${g} ayahs are read together, then repeated: ${t}.`,
    (g, t) => `${g} versets lus ensemble, puis répétés : ${t}.`, (g, t) => `${g} آیات ایک ساتھ پڑھی جائیں گی، پھر دہرائی جائیں گی: ${t}۔`,
    (g, t) => `${g} ayet birlikte okunur, sonra tekrarlanır: ${t}.`],
  grpTimesN: [n => (n === '١' ? 'مرة واحدة' : n === '٢' ? 'مرتين' : `${n} مرات`), n => `${n} times`, n => `${n} fois`, n => `${n} بار`, n => `${n} kez`],
  grpLoop: ['بلا توقف', 'non-stop', 'sans arrêt', 'مسلسل', 'durmadan'],
  grpNow: [(a, b, r, t) => `من ${a} إلى ${b} — المرة ${r} من ${t}`, (a, b, r, t) => `${a} to ${b} — round ${r} of ${t}`,
    (a, b, r, t) => `${a} à ${b} — tour ${r} sur ${t}`, (a, b, r, t) => `${a} سے ${b} تک — بار ${r} از ${t}`,
    (a, b, r, t) => `${a} – ${b} — tur ${r} / ${t}`],
  // Every language in the list is written in its own letters, so Arabic is always العربية.
  trNone: ['العربية (بدون ترجمة)', 'العربية', 'العربية', 'العربية', 'العربية'],
  turnPre: ['تقليب الصفحات: ', 'Page turn: ', 'Tourner les pages : ', 'صفحہ پلٹنا: ', 'Sayfa çevirme: '],
  flip: ['قلب الصفحة', 'Page flip', 'Feuilleter', 'صفحہ پلٹیں', 'Sayfa çevir'],
  slide: ['سحب يمين / يسار', 'Slide left / right', 'Glisser gauche / droite', 'دائیں / بائیں کھسکائیں', 'Sağa / sola kaydır'],
  scroll: ['تمرير لأسفل', 'Scroll down', 'Défiler vers le bas', 'نیچے اسکرول کریں', 'Aşağı kaydır'],
  tj: ['التجويد: ', 'Tajweed: ', 'Tajwid : ', 'تجوید: ', 'Tecvid: '],
  awake: ['☀ إبقاء الشاشة مضاءة: ', '☀ Keep screen on: ', '☀ Écran toujours allumé : ', '☀ اسکرین روشن رکھیں: ', '☀ Ekranı açık tut: '],
  on: ['تشغيل', 'On', 'Activé', 'آن', 'Açık'],
  off: ['إيقاف', 'Off', 'Désactivé', 'آف', 'Kapalı'],
  legendBtn: ['دليل الألوان', 'Colour guide', 'Guide des couleurs', 'رنگوں کی رہنمائی', 'Renk rehberi'],
  lg0: ['مد لازم: ٦ حركات', 'Necessary madd: 6 counts', 'Madd nécessaire : 6 temps', 'مدِ لازم: ۶ حرکات', 'Lazım med: 6 hareke'],
  lg1: ['مد واجب: ٤ أو ٥ حركات', 'Obligatory madd: 4 or 5 counts', 'Madd obligatoire : 4 ou 5 temps', 'مدِ واجب: ۴ یا ۵ حرکات', 'Vacip med: 4 veya 5 hareke'],
  lg2: ['مد جائز: ٢ أو ٤ أو ٦ حركات', 'Permissible madd: 2, 4 or 6 counts', 'Madd permis : 2, 4 ou 6 temps', 'مدِ جائز: ۲، ۴ یا ۶ حرکات', 'Caiz med: 2, 4 veya 6 hareke'],
  lg4: ['غنة، إخفاء، إقلاب، إدغام بغنة', 'Ghunnah, ikhfa, iqlab, idgham with ghunnah', 'Ghunna, ikhfa, iqlab, idgham avec ghunna', 'غنہ، اخفاء، اقلاب، ادغام مع غنہ', 'Gunne, ihfa, iklab, gunneli idgam'],
  lg5: ['قلقلة', 'Qalqalah', 'Qalqala', 'قلقلہ', 'Kalkale'],
  lg7: ['تفخيم (حروف الاستعلاء والراء المفخمة)', 'Heavy letters (tafkheem) and heavy ra', 'Lettres emphatiques (tafkhim) et ra emphatique', 'تفخیم (حروفِ استعلاء اور پُر راء)', 'Kalın harfler (tefhim) ve kalın ra'],
  lg6: ['لا يُنطق، إدغام بلا غنة', 'Not pronounced, idgham without ghunnah', 'Non prononcé, idgham sans ghunna', 'نہیں پڑھا جاتا، ادغام بلا غنہ', 'Okunmaz, gunnesiz idgam'],
  search: ['ابحث عن سورة...', 'Search for a surah...', 'Chercher une sourate...', 'سورت تلاش کریں...', 'Sure ara...'],
  shareT: ['شارك التطبيق مع أهلك وأصحابك', 'Share the app with family and friends', 'Partager l’app avec vos proches', 'ایپ اپنے گھر والوں اور دوستوں کو بھیجیں', 'Uygulamayı aile ve arkadaşlarınla paylaş'],
  share: ['شارك', 'Share', 'Partager', 'شیئر', 'Paylaş'],
  shText: ['تطبيق مصحفي: المصحف كاملًا مع التلاوة والتجويد والتفسير، مجانًا. جرّبه:', 'Mushafi: the full Quran with recitation, tajweed and tafsir. Free. Try it:', 'Mushafi : le Coran complet avec récitation, tajwid et tafsir. Gratuit. Essayez :', 'مصحفی: مکمل قرآن، تلاوت، تجوید اور تفسیر کے ساتھ۔ مفت۔ آزمائیں:', 'Mushafi: tilavet, tecvid ve tefsirle tam Kur’an. Ücretsiz. Dene:'],
  shIos: ['على الآيفون:', 'On iPhone:', 'Sur iPhone :', 'آئی فون پر:', 'iPhone için:'],
  shThanks: ['جزاك الله خيرًا 🤍', 'May Allah reward you 🤍', 'Qu’Allah vous récompense 🤍', 'اللہ آپ کو جزائے خیر دے 🤍', 'Allah razı olsun 🤍'],
  shCount: [n => 'شاركت التطبيق ' + (n === 1 ? 'مرة واحدة' : n === 2 ? 'مرتين' : n <= 10 ? ar(n) + ' مرات' : ar(n) + ' مرة'), n => `You have shared the app ${n} time${n === 1 ? '' : 's'}.`, n => `Vous avez partagé l’app ${n} fois.`, n => `آپ نے ایپ ${n} بار شیئر کی۔`, n => `Uygulamayı ${n} kez paylaştın.`],
  shCopied: ['تم نسخ الرابط. الصقه في واتساب أو في رسالة لأهلك وأصحابك.', 'Link copied. Paste it in WhatsApp or a message to your family and friends.', 'Lien copié. Collez-le dans WhatsApp ou un message à vos proches.', 'لنک کاپی ہو گیا۔ اسے واٹس ایپ یا میسج میں اپنے گھر والوں اور دوستوں کو بھیجیں۔', 'Bağlantı kopyalandı. WhatsApp’a veya bir mesaja yapıştırıp aile ve arkadaşlarına gönder.'],
  shHadith: ['', '“Whoever guides someone to good gets a reward like the one who does it.”', '« Celui qui guide vers un bien a la même récompense que celui qui le fait. »', '“جو کسی کو نیکی کی راہ دکھائے، اسے اس پر عمل کرنے والے جتنا اجر ملتا ہے۔”', '“Bir hayra vesile olan, onu yapan kadar sevap alır.”'],
  shOk: ['تم', 'OK', 'OK', 'ٹھیک ہے', 'Tamam'],
  rc: ['تسميع', 'Recite', 'Réciter', 'تلاوت جانچیں', 'Ezber kontrol'],
  rcT: ['تسميع: اقرأ ويصحح لك التطبيق', 'Recite and the app checks your words', 'Récitez, l’app vérifie vos mots', 'پڑھیں، ایپ آپ کے الفاظ جانچے گی', 'Oku, uygulama kelimelerini kontrol etsin'],
  rcStart: ['▶ ابدأ التسميع', '▶ Start reciting', '▶ Commencer', '▶ شروع کریں', '▶ Başla'],
  rcStop: ['■ إيقاف', '■ Stop', '■ Arrêter', '■ روکیں', '■ Durdur'],
  rcHide: ['إخفاء الكلمات (للحفظ)', 'Hide the words (memorising)', 'Masquer les mots (mémorisation)', 'الفاظ چھپائیں (حفظ کے لیے)', 'Kelimeleri gizle (ezber için)'],
  rcListen: ['أستمع… ابدأ القراءة', 'Listening… start reciting', 'J’écoute… commencez', 'سن رہا ہوں… پڑھنا شروع کریں', 'Dinliyorum… okumaya başla'],
  rcCount: [(a, b) => `✔ ${a}  ✖ ${b}`, (a, b) => `✔ ${a}  ✖ ${b}`, (a, b) => `✔ ${a}  ✖ ${b}`, (a, b) => `✔ ${a}  ✖ ${b}`, (a, b) => `✔ ${a}  ✖ ${b}`],
  rcMissT: ['كلمات تحتاج مراجعة (اضغط لتسمع الآية):', 'Words to check (tap to hear the ayah):', 'Mots à revoir (touchez pour écouter) :', 'دوبارہ دیکھنے والے الفاظ (آیت سننے کے لیے دبائیں):', 'Kontrol edilecek kelimeler (ayeti dinlemek için dokun):'],
  rcNone: ['ما شاء الله، لم يُسمع أي خطأ 🤍', 'Masha’Allah, no mistakes heard 🤍', 'Masha’Allah, aucune erreur entendue 🤍', 'ماشاء اللہ، کوئی غلطی نہیں سنی 🤍', 'Maşallah, hata duyulmadı 🤍'],
  rcBeep: ['🔔 صوت عند الخطأ', '🔔 Sound on a mistake', '🔔 Son en cas d’erreur', '🔔 غلطی پر آواز', '🔔 Hatada ses'],
  rcStrict: ['✋ انتظر حتى أصحح الخطأ', '✋ Wait until I fix the mistake', '✋ Attendre que je corrige', '✋ غلطی درست ہونے تک رکیں', '✋ Hatamı düzeltene kadar bekle'],
  rcRetry: [(n, m, w) => (w ? `✋ أعد قراءة «${w}»` : '✋ أعد قراءة الكلمة المظلّلة') + ` (المحاولة ${n} من ${m})`,
    (n, m, w) => (w ? `✋ Read «${w}» again` : '✋ Read the highlighted word again') + ` (try ${n} of ${m})`,
    (n, m, w) => (w ? `✋ Relisez «${w}»` : '✋ Relisez le mot surligné') + ` (essai ${n} sur ${m})`,
    (n, m, w) => (w ? `✋ «${w}» دوبارہ پڑھیں` : '✋ نمایاں لفظ دوبارہ پڑھیں') + ` (کوشش ${n} از ${m})`,
    (n, m, w) => (w ? `✋ «${w}» kelimesini tekrar oku` : '✋ İşaretli kelimeyi tekrar oku') + ` (deneme ${n}/${m})`],
  rcHelpMsg: [w => `🔁 الصواب: «${w}». استمع للآية، ثم أكمل من الكلمة التالية.`, w => `🔁 The right word: «${w}». Listen to the ayah, then go on from the next word.`, w => `🔁 Le bon mot : «${w}». Écoutez le verset, puis continuez au mot suivant.`, w => `🔁 درست لفظ: «${w}»۔ آیت سنیں، پھر اگلے لفظ سے جاری رکھیں۔`, w => `🔁 Doğrusu: «${w}». Ayeti dinle, sonra sonraki kelimeden devam et.`],
  rcResume: ['▶ تابع', '▶ Go on', '▶ Continuer', '▶ جاری رکھیں', '▶ Devam'],
  rcTap: ['اضغط ▶ تابع لأكمل الاستماع', 'Tap ▶ Go on so I keep listening', 'Touchez ▶ Continuer pour que j’écoute', 'سننا جاری رکھنے کے لیے ▶ دبائیں', 'Dinlemeye devam etmem için ▶ Devam’a dokun'],
  rcNet: ['التعرّف على الصوت يحتاج إنترنت.', 'Speech recognition needs the internet.', 'La reconnaissance vocale a besoin d’internet.', 'آواز پہچاننے کے لیے انٹرنیٹ چاہیے۔', 'Ses tanıma için internet gerekli.'],
  rcNote: ['يسمع التطبيق الكلمات فقط ويقارنها بالمصحف، وقد يخطئ. لا يحكم على التجويد ولا الحركات؛ يذكّرك بحكم الكلمة التالية فقط. لا يغني عن معلّم.', 'The app hears words only and compares them with the Mushaf; it can be wrong. It does not judge tajweed or harakat, it only reminds you of the next word’s rule. It does not replace a teacher.', 'L’app n’entend que les mots et les compare au Mushaf ; elle peut se tromper. Elle ne juge pas le tajwid ni les voyelles, elle rappelle seulement la règle du mot suivant. Elle ne remplace pas un enseignant.', 'ایپ صرف الفاظ سنتی ہے اور مصحف سے ملاتی ہے، غلطی ہو سکتی ہے۔ یہ تجوید یا حرکات نہیں جانچتی، صرف اگلے لفظ کا قاعدہ یاد دلاتی ہے۔ استاد کا متبادل نہیں۔', 'Uygulama yalnızca kelimeleri duyar ve Mushaf ile karşılaştırır; yanılabilir. Tecvidi ve harekeleri değerlendirmez, yalnızca sonraki kelimenin kuralını hatırlatır. Öğretmenin yerini tutmaz.'],
  privacy: ['سياسة الخصوصية · Privacy', 'Privacy policy', 'Politique de confidentialité', 'رازداری کی پالیسی · Privacy', 'Gizlilik politikası'],
  loadErr: ['⚠️ تعذّر التحميل. تحقق من الإنترنت.', '⚠️ Could not load. Check your internet.', '⚠️ Chargement impossible. Vérifiez Internet.',
    '⚠️ لوڈ نہیں ہو سکا۔ انٹرنیٹ چیک کریں۔', '⚠️ Yüklenemedi. İnternetinizi kontrol edin.'],
  listErr: ['⚠️ تعذّر التحميل', '⚠️ Could not load', '⚠️ Chargement impossible', '⚠️ لوڈ نہیں ہو سکا', '⚠️ Yüklenemedi'],
  juz: ['الجزء', 'Juz', 'Juz', 'پارہ', 'Cüz'],
  pageW: ['صفحة', 'Page', 'Page', 'صفحہ', 'Sayfa'],
  bism: ['البسملة', 'Bismillah', 'Basmala', 'بسم اللہ', 'Besmele'],
  audioOff: ['التلاوة الصوتية تحتاج إلى الإنترنت. القراءة تعمل بدونه.', 'Recitation audio needs the internet. Reading works without it.',
    'L’audio de la récitation a besoin d’Internet. La lecture fonctionne sans.', 'تلاوت کی آواز کے لیے انٹرنیٹ چاہیے۔ پڑھنا اس کے بغیر بھی چلتا ہے۔',
    'Tilavet sesi için internet gerekir. Okuma internetsiz de çalışır.'],
  notSent: ['لم يُرسل السؤال.', 'The question was not sent.', 'La question n’a pas été envoyée.', 'سوال نہیں بھیجا گیا۔', 'Soru gönderilmedi.'],
  connErr: ['تعذّر الاتصال. تحقق من الإنترنت.', 'Could not connect. Check your internet.', 'Connexion impossible. Vérifiez Internet.',
    'رابطہ نہیں ہو سکا۔ انٹرنیٹ چیک کریں۔', 'Bağlanılamadı. İnternetinizi kontrol edin.'],
  err: ['حدث خطأ.', 'Something went wrong.', 'Une erreur s’est produite.', 'کوئی خرابی ہو گئی۔', 'Bir hata oluştu.'],
  done: ['تم.', 'Done.', 'C’est fait.', 'ہو گیا۔', 'Tamam.'],
  noSR: ['المتصفح لا يدعم الأوامر الصوتية. جرّب Chrome أو Edge.', 'This browser does not support voice commands. Try Chrome or Edge.',
    'Ce navigateur ne gère pas les commandes vocales. Essayez Chrome ou Edge.', 'یہ براؤزر آواز کے احکامات نہیں سمجھتا۔ Chrome یا Edge آزمائیں۔',
    'Bu tarayıcı sesli komutları desteklemiyor. Chrome veya Edge deneyin.'],
  micDenied: ['اسمح للمتصفح باستخدام الميكروفون.', 'Allow the browser to use the microphone.', 'Autorisez le navigateur à utiliser le micro.',
    'براؤزر کو مائیکروفون استعمال کرنے کی اجازت دیں۔', 'Tarayıcının mikrofonu kullanmasına izin verin.'],
  noSpeech: ['لم أسمع شيئًا. حاول مرة أخرى.', 'I did not hear anything. Try again.', 'Je n’ai rien entendu. Réessayez.', 'کچھ سنائی نہیں دیا۔ دوبارہ کوشش کریں۔', 'Bir şey duyamadım. Tekrar deneyin.'],
  listenErr: ['تعذّر الاستماع. حاول مرة أخرى.', 'Could not listen. Try again.', 'Écoute impossible. Réessayez.', 'سن نہیں سکا۔ دوبارہ کوشش کریں۔', 'Dinlenemedi. Tekrar deneyin.'],
  micErr: ['تعذّر تشغيل الميكروفون.', 'Could not start the microphone.', 'Impossible de démarrer le micro.', 'مائیکروفون شروع نہیں ہو سکا۔', 'Mikrofon başlatılamadı.'],
  bmT: ['علامة الصفحة', 'Bookmark', 'Marque-page', 'بک مارک', 'Yer imi'],
  bmSaved: [n => `🔖 حُفظت العلامة على الصفحة ${n}`, n => `🔖 Bookmark saved on page ${n}`, n => `🔖 Marque-page enregistré : page ${n}`,
    n => `🔖 صفحہ ${n} پر بک مارک محفوظ ہو گیا`, n => `🔖 Yer imi ${n}. sayfaya kaydedildi`],
  bmIs: [n => `🔖 العلامة على الصفحة ${n}`, n => `🔖 Bookmark: page ${n}`, n => `🔖 Marque-page : page ${n}`, n => `🔖 بک مارک: صفحہ ${n}`, n => `🔖 Yer imi: sayfa ${n}`],
  bmGo: [n => `اذهب إلى الصفحة ${n}`, n => `Go to page ${n}`, n => `Aller à la page ${n}`, n => `صفحہ ${n} پر جائیں`, n => `${n}. sayfaya git`],
  bmHere: ['احفظ هذه الصفحة بدلاً منها', 'Save this page instead', 'Enregistrer cette page à la place', 'اس کے بجائے یہ صفحہ محفوظ کریں', 'Bunun yerine bu sayfayı kaydet'],
  bmDel: ['احذف العلامة', 'Remove bookmark', 'Supprimer le marque-page', 'بک مارک ہٹائیں', 'Yer imini kaldır']
};
// Reciter names in Latin letters for English, French and Turkish (Arabic and Urdu keep the Arabic names).
const RECITERS = {
  'ar.alafasy': ['Mishary Alafasy', 'Mişari el-Afasi'], 'ar.husary': ['Mahmoud Al-Husary', 'Mahmud el-Husari'],
  'ar.minshawi': ['Al-Minshawi', 'el-Minşavi'], 'ar.abdulbasitmurattal': ['Abdul Basit', 'Abdulbasit Abdussamed'],
  'ar.abdurrahmaansudais': ['As-Sudais', 'es-Sudeys'], 'ar.aymansowaid': ['Ayman Suwaid', 'Eymen Süveyd'],
  'ar.mahermuaiqly': ['Maher Al-Muaiqly', 'Mahir el-Muaykılî']
};
const loc = (k, ...a) => { const e = I18N[k]; if (!e) return k; const v = e[LANGS.indexOf(L)] ?? e[0]; return typeof v === 'function' ? v(...a) : v; };
const rtlLang = () => L === 'ar' || L === 'ur';
// Numbers in Arabic-Indic digits for Arabic and Urdu, normal digits for the other languages.
const num = n => rtlLang() ? ar(n) : String(n);

// ---------- Quran data ----------
// The whole Quran, tafsir and translations ship with the app in /data, and the service worker
// keeps them on the phone, so reading works with no internet.
// quran.json = { s: [[name, englishName, ayahCount]], a: [[text, surah, numberInSurah, page, juz]] }
// <edition>.json = one string per ayah, in the same global order.
const EDITIONS = ['ar.muyassar', 'en.sahih', 'fr.hamidullah', 'ur.jalandhry', 'tr.diyanet'];
const json = url => fetch(url).then(r => { if (!r.ok) throw new Error('bad'); return r.json(); });
function db() {
  if (!cache.db) {
    cache.db = json('/data/quran.json').then(d => {
      const surahs = d.s.map((x, i) => ({ number: i + 1, name: x[0], englishName: x[1], numberOfAyahs: x[2] }));
      const pages = [], firstPage = [];
      d.a.forEach((x, i) => {
        const a = { number: i + 1, text: x[0], surah: surahs[x[1] - 1], numberInSurah: x[2], page: x[3], juz: x[4] };
        (pages[a.page] = pages[a.page] || []).push(a);
        if (a.numberInSurah === 1) firstPage[x[1]] = a.page;
      });
      return { surahs, pages, firstPage };
    }).catch(e => { delete cache.db; throw e; });
  }
  return cache.db;
}
const quran = p => db().then(d => d.pages[p]);
// lines.json = the printed Madani Mushaf layout (15 lines a page, 8 on pages 1-2), one entry per page.
// Each line is ["h", surah] (surah title), ["b"] (Bismillah), or [[ayahNumber, words, endsHere], ...].
function layout(p) {
  if (!cache.lines) cache.lines = json('/data/lines.json').catch(e => { delete cache.lines; throw e; });
  return cache.lines.then(l => l[p]);
}
const surahPage = n => db().then(d => { const p = d.firstPage[n]; if (!p) throw new Error('bad'); return p; });
function edition(ed) {
  if (!EDITIONS.includes(ed)) return Promise.reject(new Error('bad'));
  if (!cache[ed]) cache[ed] = json('/data/' + ed + '.json').catch(e => { delete cache[ed]; throw e; });
  return cache[ed];
}
// Tajweed text comes from Quran.com, word by word (HTML tag per rule), with the same line numbers
// as lines.json. Keyed by "line:ayahNumber" -> the tajweed words of that ayah on that line.
const tjCache = {};
// Only the letters of a text (no tags, marks, spaces or kashida), to check that the tajweed words and
// the Mushaf words are the same words. Yeh and hamza are left out: the two sources write them in
// different ways (e.g. هَدَىٰكُمۡ), which is spelling, not a different word.
const bareLetters = s => s.replace(/<[^>]+>/g, '').replace(/[^آ-ؿف-ىيٱ-ۓ]|[يىیء]/g, '');
// iPhone Safari stops joining two letters where a colour starts or ends, so a word like يَعۡقِلُونَ
// falls apart into ى عقلون. A zero-width joiner on both sides of the colour change keeps the two
// letters joined. Added only where they really join: the letter before joins forward (not ا د ذ ر ز و)
// and the next character is a letter (a colour change before a vowel mark is left as it is).
const ZWJ_JOIN = 'بتثجحخسشصضطظعغفقكلمنهيئیـ', ZWJ_MARK = /[ً-ٰٟۖ-ۭ]/,
      ZWJ_NEXT = /[آ-يٱ-ۓ]/;
// Quran.com often puts a colour change between a letter and its vowel marks (إِ<نّ>َ, سَو<َا>ٓءٌ).
// Safari cannot place a mark that is in a different span from its letter, so it shows it apart.
// Move such marks across the tag so every mark sits with its own letter.
const TAG_MARKS = new RegExp('(<tajweed[^>]*>|</tajweed>)(' + ZWJ_MARK.source + '+)', 'g');
function marksWithLetter(html) {
  let prev;
  do { prev = html; html = html.replace(TAG_MARKS, '$2$1'); } while (html !== prev);
  return html;
}
// Lam + alif is one shape (لا); a colour change between them breaks it on iPhone (a ZWJ cannot fix that one).
// Words drawn from Quran.com's own spelling: move the colour change so the lam goes with its alif.
const LA_M = '(' + ZWJ_MARK.source + '*)', LA_A = '([اأإآٱ]' + ZWJ_MARK.source + '*)';
const LA_INTO = new RegExp('ل' + LA_M + '((?:</tajweed>)?<tajweed class="[a-z_-]+">)(?=[اأإآٱ])', 'g'),   // ل|[x:ا  -> [x:لا
      LA_OUT = new RegExp('ل' + LA_M + '</tajweed>' + LA_A, 'g');                                       // [x:ل]ا  -> [x:لا]
const keepLamAlif = html => html.replace(LA_INTO, '$2ل$1').replace(LA_OUT, 'ل$1$2</tajweed>');
function joinAcrossTags(html) {
  html = keepLamAlif(marksWithLetter(html));
  const out = [];
  let lastBase = null, pending = -1;                 // pending: where the tag(s) of a colour change start in `out`
  for (const part of html.split(/(<[^>]+>)/)) {
    if (!part) continue;
    if (part[0] === '<') { if (pending < 0) pending = out.length; out.push(part); continue; }
    for (const ch of part) {
      if (pending >= 0 && !ZWJ_MARK.test(ch)) {
        if (ZWJ_NEXT.test(ch) && lastBase && ZWJ_JOIN.includes(lastBase)) {
          out.splice(pending, 0, '‍');
          out.push('‍');
        }
      }
      pending = -1;
      out.push(ch);
      if (ch === ' ') lastBase = null; else if (!ZWJ_MARK.test(ch)) lastBase = ch;
    }
  }
  return out.join('');
}
// Tajweed mode draws the MUSHAF's own word (the same letters and marks as without tajweed) and only takes
// the colours from Quran.com, letter by letter. Quran.com spells some words differently (قَلِيلاً with an
// invisible joiner instead of the Mushaf's قَلِيلٗا), which the Mushaf font draws broken: the lam-alif came
// apart and the pause sign floated. Checked on all 604 pages: same coloured letters as Quran.com, same text as the Mushaf.
const TJ_MARK = /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u08D3-\u08FF]/;
const TJ_IGNORE = /[\u200B-\u200F\u2060]/;
const normL = c => 'أإآٱٲٳ'.includes(c) ? 'ا' : 'ىیئٮ'.includes(c) ? 'ي' : c === 'ؤ' ? 'و' : c === 'ۥ' ? 'و' : c === 'ۦ' ? 'ي' : c;
// open tanween as the Mushaf font writes it (\u0657 \u065E \u0656, or U+08F0-08F2) = the plain tanween Quran.com uses
const normM = c => ({ '\u0657': '\u064B', '\u065E': '\u064C', '\u0656': '\u064D', '\u08F0': '\u064B', '\u08F1': '\u064C', '\u08F2': '\u064D' })[c] || c;
function tjParts(html) {               // -> letters [{c, cls}] and marks [{c, cls}] of a tajweed word
  const letters = [], marks = [];
  const stack = [];                    // tags can be nested: <madda_normal><custom-alef-maksora>ٰ</…></…>
  let cls = null;
  for (const part of html.split(/(<[^>]+>)/)) {
    if (!part) continue;
    if (part[0] === '<') {
      const m = part.match(/^<tajweed class="([a-z_-]+)">$/);
      if (m) stack.push(m[1]); else stack.pop();
      cls = stack.filter(c => c !== 'custom-alef-maksora' && c !== 'madda_normal').pop() || null;   // natural madd: not coloured (as the printed Mushaf / Noor)
      continue;
    }
    for (const c of part) {
      if (TJ_IGNORE.test(c) || c === ' ' || c === 'ـ') continue;
      if (TJ_MARK.test(c)) marks.push({ c: normM(c), cls }); else letters.push({ c: normL(c), cls });
    }
  }
  return { letters, marks };
}
const TJ_HEAVY = 'خصضغطقظ';
const TJ_TANWEEN = /[\u064B-\u064D\u0656\u0657\u065E\u08F0-\u08F2\u06E2\u06ED]/;   // tanween, or the small meem of iqlab (أَلِيمُۢ)
const V_OPEN = /[ًࣰٌࣱَُٗٞ]/, V_KASR = /[ٍࣲِٖ۪]/;
// ر is heavy with fatha/damma, light with kasra (or imala ۪). A still ر takes the vowel before it: light after
// kasra (فِرْعَوْنَ) unless a heavy letter follows (قِرْطَاسٍ, فِرْقَةٍ); heavy after hamzat al-wasl (ٱرْجِعُوا).
function raHeavy(cl, i) {
  const m = cl[i].m.join('');
  if (V_KASR.test(m)) return false;
  if (V_OPEN.test(m)) return true;
  for (let j = i - 1; j >= 0; j--) {
    const pm = cl[j].m.join('');
    if (V_KASR.test(pm)) { const n = cl[i + 1]; return !!(n && TJ_HEAVY.includes(n.b)); }
    if (V_OPEN.test(pm)) return true;
  }
  return true;
}
function tjOnMushaf(mw, html) {
  const { letters: tl, marks: tm } = tjParts(html);
  // clusters of the Mushaf word: a base character + its marks
  const cl = [];
  for (const c of mw) {
    if (TJ_MARK.test(c) && cl.length) cl[cl.length - 1].m.push(c);
    else cl.push({ b: c, m: [] });
  }
  const ml = cl.map((x, i) => ({ i, c: normL(x.b) })).filter(x => x.c !== ' ' && x.c !== 'ـ' && !TJ_IGNORE.test(x.c));
  // longest common subsequence of letters
  const n = ml.length, k = tl.length, D = Array.from({ length: n + 1 }, () => new Uint16Array(k + 1));
  for (let a = n - 1; a >= 0; a--) for (let b = k - 1; b >= 0; b--)
    D[a][b] = ml[a].c === tl[b].c ? D[a + 1][b + 1] + 1 : Math.max(D[a + 1][b], D[a][b + 1]);
  const cls = new Array(cl.length).fill(null);
  for (let a = 0, b = 0; a < n && b < k;) {
    if (ml[a].c === tl[b].c) { cls[ml[a].i] = tl[b].cls; a++; b++; }
    else if (D[a + 1][b] >= D[a][b + 1]) a++; else b++;
  }
  // A letter with no colour takes the colour of its TANWEEN (in the Mushaf the tanween sits on the letter
  // before the alif: قَلِيلٗا, Quran.com writes قَلِيلاً), or of its small madd alif (ـٰ). Other marks have no colour of their own.
  let p = 0;
  cl.forEach((x, i) => x.m.forEach(c => {
    const t = normM(c);
    if (!/[ً-ٍٰ]/.test(t)) return;     // tanween, and the small alif of a madd (مِيثَٰقَ)
    // a tanween merged WITHOUT ghunnah (ظُلُمَٰتٖ لَّا) is silent, but its letter is read: do not grey the letter
    for (let q = p; q < tm.length; q++) if (tm[q].c === t) { p = q + 1; if (!cls[i] && tm[q].cls && tm[q].cls !== 'idgham_wo_ghunnah') cls[i] = tm[q].cls; break; }
  }));
  // Idgham without ghunnah: only a ن sakinah is silent (grey). Quran.com also marks the letter that carries a
  // tanween (ظُلُمَٰتٖ) and the ل/ر it merges into: those are read, so they keep no colour.
  cl.forEach((x, i) => { if (cls[i] === 'idgham_wo_ghunnah' && x.b !== 'ن') cls[i] = null; });
  // Quran.com marks BOTH letters of a noon/meem rule (م<َن> <ي>َقُولُ, ه<ُم> <ب>ِمُؤۡمِنِينَ, أَ<نف>ُسَهُمۡ). The printed
  // Mushaf / Noor colour only one: ikhfa, iqlab, ikhfa shafawi -> the ن / م / tanween letter (green), not the next letter;
  // idgham with ghunnah -> the letter it merges INTO (green, first letter of the next word), its ن grey, a tanween letter plain.
  const first = cl.findIndex(x => x.b !== ' ' && !TJ_IGNORE.test(x.b));
  cl.forEach((x, i) => {
    const c = cls[i], tanw = x.m.some(m => TJ_TANWEEN.test(m));
    if (c === 'ikhafa' || c === 'ikhfa' || c === 'iqlab') { if (x.b !== 'ن' && !tanw) cls[i] = null; }
    else if (c === 'ikhafa_shafawi' || c === 'ikhfa_shafawi') { if (x.b !== 'م') cls[i] = null; }
    else if (c === 'idgham_ghunnah' && i !== first) cls[i] = x.b === 'ن' ? 'slnt' : null;
  });
  // Tafkheem (heavy letters), as the printed tajweed Mushaf and Noor show it: خ ص ض غ ط ق ظ always, and a heavy ر.
  // Quran.com has no class for it. A letter that already has a rule keeps it.
  cl.forEach((x, i) => { if (!cls[i] && (TJ_HEAVY.includes(x.b) || (x.b === 'ر' && raHeavy(cl, i)))) cls[i] = 'tafkheem'; });
  // Lam + alif is ONE shape (لا). Chrome keeps it joined across two colours, but iPhone Safari/WebKit breaks it
  // into ل and ا (أَلَآ on page 3), so the lam and its alif always share one colour: the alif's, else the lam's.
  cl.forEach((x, i) => {
    const y = cl[i + 1];
    if (x.b !== 'ل' || !y || !'اأإآٱ'.includes(y.b) || cls[i] === cls[i + 1]) return;
    cls[i] = cls[i + 1] = cls[i + 1] || cls[i];
  });
  let out = '', cur = null;
  cl.forEach((x, i) => {
    const c = x.b === ' ' ? null : cls[i];
    if (c !== cur) { if (cur) out += '</tajweed>'; if (c) out += `<tajweed class="${c}">`; cur = c; }
    out += esc(x.b + x.m.join(''));
  });
  if (cur) out += '</tajweed>';
  return out;
}
// Tajweed words for a page as [["line:verseId", raw], ...]. Saved copies in data/tj/ work with no internet
// (built from api.quran.com); if one is missing, ask quran.com directly.
function tajweedRows(p) {
  return json('/data/tj/' + p + '.json').catch(() =>
    fetch('https://api.quran.com/api/v4/verses/by_page/' + p + '?words=true&per_page=50&word_fields=text_uthmani_tajweed,line_number')
      .then(r => r.json()).then(d => {
        const rows = [];
        d.verses.forEach(v => v.words.forEach(w => {
          if (w.char_type_name === 'word') rows.push([w.line_number + ':' + v.id, w.text_uthmani_tajweed]);   // we draw our own ayah number
        }));
        return rows;
      }));
}
function tajweed(p) {
  if (!tjCache[p]) {
    tjCache[p] = tajweedRows(p).then(rows => {
      const m = {};
      rows.forEach(([k, raw]) => {
        // Escape everything, then bring back ONLY plain <rule class=name> tags. Any other HTML stays harmless text.
        const html = esc(raw)
          .replace(/&lt;rule class=(?:&quot;)?([a-z_-]+)(?:&quot;)?&gt;/g, '<tajweed class="$1">')
          .replace(/&lt;\/rule&gt;/g, '</tajweed>');
        (m[k] = m[k] || []).push(html);           // one entry per word, in order
      });
      return m;
    }).catch(e => { delete tjCache[p]; throw e; });
  }
  return tjCache[p];
}
// ---------- Page loading ----------
// Laptop / desktop (a wide screen held sideways): an open book with two pages, odd page on the right
// and even page on the left, as in the printed Mushaf. Phones show one page.
const isWide = () => innerWidth >= 900 && innerHeight >= 500 && innerWidth > innerHeight * 1.2;
const bookPages = () => [...$('book').children].filter(e => e.classList.contains('page'));
async function pageData(p, tjOn) {
  const [ayahs, lines, { surahs }] = await Promise.all([quran(p), layout(p), db()]);
  let tj = null;
  if (tjOn) { try { tj = await tajweed(p); } catch (e) { tj = null; } }
  return { p, ayahs, lines, surahs, tj };
}
async function loadPage(p, opts = {}) {
  p = Math.max(1, Math.min(604, p));
  const spread = isWide();
  if (spread && p % 2 === 0) p--;              // a spread always starts on its odd (right) page
  if (p === S.page && spread === S.spread && S.ayahs.length && !opts.noAnim && !opts.play) return;
  const dir = p >= S.page ? 'next' : 'prev';
  const id = ++S.loadId;          // newest request wins, so fast clicks never mix pages
  stopAudio();
  const nums = spread ? [p, p + 1] : [p];
  let data;
  try { data = await Promise.all(nums.map(n => pageData(n, document.body.classList.contains('tj')))); }
  catch (e) { if (id === S.loadId) $('book').innerHTML = '<div class="page"><div class="text"><div class="msg">' + esc(loc('loadErr')) + '</div></div></div>'; return; }
  if (id !== S.loadId) return;

  // Page turns play even with "reduce motion" on: the reader picks the turn style (📖) in the menu.
  const animate = !opts.noAnim;
  // For the book page-turn: a copy of the two pages that are on screen now, taken before they change.
  const old = animate && spread && S.spread && S.turn === 'flip' ? bookPages().map(e => ({ el: e.cloneNode(true), r: e.getBoundingClientRect() })) : null;
  S.page = p; S.spread = spread; S.ayahs = data.flatMap(d => d.ayahs); S.sel = -1; S.pdata = data;
  const book = $('book');
  book.classList.toggle('spread', spread);
  let off = 0;
  book.innerHTML = data.map(d => { const h = pageHTML(d, off); off += d.ayahs.length; return h; }).join('');
  fitPage();
  showBm();
  if (S.onPage) S.onPage();              // recitation check (تسميع) follows the new page
  // Scrolling back up lands at the bottom of the previous page (matters only when a page scrolls).
  $('reader').scrollTop = S.turn === 'scroll' && dir === 'prev' && !opts.noAnim ? 1e6 : 0;
  $('reader').scrollLeft = 0;            // zoomed upright page: start again at the right edge (start of the lines)
  if (animate) {
    if (S.turn === 'flip' && spread) { if (old && old.length === 2) bookFlip(old, dir); }
    else if (S.turn === 'flip') {
      const box = book.querySelector('.text');
      void box.offsetWidth;                 // restart the animation
      box.classList.add('in-' + dir);
    } else {                                // the whole page slides in sideways, or from below / above
      book.classList.remove(...TURN_ANIMS);
      void book.offsetWidth;
      $('reader').classList.add('anim');    // no scrollbars while the page moves
      book.classList.add(S.turn + '-' + dir);
      clearTimeout(S.turnTimer);
      S.turnTimer = setTimeout(endTurnAnim, 600);   // in case the animation-end event never comes
    }
  }
  const first = S.ayahs[0];
  $('pg').value = p;
  setLbl();
  closeSheet();
  store.set('lastPage', p);
  if (opts.play) playFrom(0);
}
const go = d => loadPage(S.page + d * (S.spread ? 2 : 1));

// The open book turns like paper. Next: the left page lifts at the spine and turns over to the right,
// showing the new right page on its back while the new left page appears under it. Previous: the
// right page turns over to the left. Copies of the pages are animated above the real ones.
function bookFlip(old, dir) {
  const fx = $('flip'), now = bookPages().map(e => ({ el: e.cloneNode(true), r: e.getBoundingClientRect() }));
  const [stay, lift, under] = dir === 'next' ? [old[0], old[1], now[0]] : [old[1], old[0], now[1]];
  const box = (r, cls) => {
    const d = document.createElement('div');
    if (cls) d.className = cls;
    d.style.cssText = `left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px`;
    return d;
  };
  const face = (pg, cls) => { const f = document.createElement('div'); f.className = 'face ' + cls; f.appendChild(pg); return f; };
  const still = box(stay.r); still.style.display = 'flex'; still.appendChild(stay.el);
  const leaf = box(lift.r, 'leaf ' + dir);
  leaf.append(face(lift.el, 'front'), face(under.el, 'back'));
  clearTimeout(S.flipTimer);
  fx.replaceChildren(still, leaf);
  const done = () => { clearTimeout(S.flipTimer); fx.replaceChildren(); };
  leaf.addEventListener('animationend', done, { once: true });
  S.flipTimer = setTimeout(done, 1200);          // in case the animation-end event never comes
}

// Draw one page line by line, exactly as the printed Mushaf. An ayah split over lines becomes
// several spans with the same data-i, so tapping, highlighting and audio treat them as one ayah.
// `off` is where this page's ayahs start in S.ayahs (the right page comes first in a spread).
function pageHTML({ p, ayahs, lines, surahs, tj }, off) {
  const base = ayahs[0].number;
  // In lines.json some ayah-number circles (566 of them) sit alone at the start of the next line,
  // which leaves a number and a wide gap at the start of a line. As in print, put the number at the end
  // of the line above, where its ayah ends. Line positions stay the same for the tajweed lookup.
  lines = lines.map(ln => Array.isArray(ln[0]) ? ln.map(s => s.slice()) : ln);
  lines.forEach((ln, L) => {
    if (!Array.isArray(ln[0]) || ln[0][1] !== '' || !ln[0][2] || !L) return;
    const prev = lines[L - 1], last = Array.isArray(prev[0]) && prev[prev.length - 1];
    if (last && last[0] === ln[0][0]) { last[2] = 1; ln.shift(); }
  });
  let h = '';
  lines.forEach((ln, L) => {
    if (ln[0] === 'h') { h += `<div class="line sura">${esc(surahs[ln[1] - 1].name)}</div>`; return; }
    if (ln[0] === 'b') { h += '<div class="line bism">بِسۡمِ ٱللَّهِ ٱلرَّحۡمَٰنِ ٱلرَّحِيمِ</div>'; return; }
    // The last line of a surah may be short and is centred, as in print. Every other line is full width.
    const lastSeg = ln[ln.length - 1], la = ayahs[lastSeg[0] - base];
    const ends = lastSeg[2] && la && la.numberInSurah === la.surah.numberOfAyahs;
    h += '<div class="line' + (ends ? ' last' : '') + '">' + ln.map(([g, words, end]) => {
      const i = g - base, a = ayahs[i];
      // Plain text, or the tajweed-tagged words of this same ayah on this same line when the switch is on.
      // Small pause marks (ۖ ۗ ۚ ۛ ...) come as separate words; join them to the word before, as in print.
      // In the Mushaf text the mark ۤ (U+06E4) makes the font draw the line ABOVE the word of
      // prostration. Tajweed colouring splits the letters so the font cannot draw it; there the
      // same words get a CSS overline instead (matched word by word with the Mushaf text).
      let tw = tj && tj[(L + 1) + ':' + g];
      // Quran.com sometimes breaks a line in a different place (e.g. Al-Anfal 6, As-Saffat 130), which
      // would drop or repeat a word. Use its tajweed only when it has exactly the Mushaf's letters.
      if (tw && bareLetters(tw.join(' ')) !== bareLetters(words)) tw = null;
      if (tw) {
        const qw = words.split(' ').reduce((acc, w) => {          // a lone mark (e.g. ۩) belongs to the word before
          if (acc.length && /^[ۖ-ۭ]+$/.test(w)) acc[acc.length - 1] += ' ' + w; else acc.push(w);
          return acc;
        }, []);
        const same = qw.length === tw.length;          // word for word: colour the Mushaf's own words
        tw = tw.map((w, j) => { w = joinAcrossTags(same ? tjOnMushaf(qw[j], w) : w); return qw[j] && qw[j].includes('ۤ') ? `<span class="ovl">${w}</span>` : w; }).join(' ');
      }
      const t = (tw || esc(words)).replace(/ ([ۖ-ۜ]+)(?= |$)/g, '$1');
      // Al-Fatihah: ayah 1 IS the Bismillah; it stays unnumbered and the numbering shifts by one.
      // In the Mushaf font, Arabic digits are drawn inside the ornate ayah circle.
      const num = end && shownNo(a) > 0 ? `<span class="num">${ar(shownNo(a))}</span>` : '';
      // The 15 sajdah (prostration) verses carry the ۩ sign in the Quran text.
      const sajda = a.text.includes('۩') ? ' sajda' : '';
      // The tajweed text leaves out the ۩ sign, so put it back at the end of a sajdah verse.
      const mark = sajda && end && !t.includes('۩') ? ' ۩' : '';
      return `<span class="ayah${sajda}" data-i="${off + i}">${t}${mark}${num}</span>`;
    }).join(' ') + '</div>';
  });
  // Page header and footer, as printed: surah of the page, juz in words, page number.
  const sura = 'سُورَةُ ' + ayahs[0].surah.name.replace(/^سُورَةُ\s*/, ''), juz = 'الجُزْءُ ' + JUZ[ayahs[0].juz - 1];
  return `<div class="page"><div class="phead"><span>${esc(sura)}</span><span>${esc(juz)}</span></div>` +
    `<div class="text${p <= 2 ? ' opening' : ''}">${h}</div><div class="pfoot"><span class="hPage">${ar(p)}</span></div></div>`;
}

// The whole page must fit on the screen, like a printed page: every line fits the width without
// wrapping (that would break the Mushaf layout) and all lines fit the height. Measure at the chosen
// font size and shrink the text only as much as needed.
// In the two-page book both pages get the same text size, as large as the screen allows: the
// whole spread fills the screen height. A+ / A− make it larger or smaller from there.
const BASE_FS = 1.9;
const LINE_EM = 19.5;          // a full printed Mushaf line is about 19.5 em wide in the Hafs font
function fitPage(shrink) { fitText(shrink); placeBtns(); }
function fitText(shrink) {
  shrink = typeof shrink === 'number' ? shrink : 1;   // < 1 only on the safety re-run below
  const book = $('book'), reader = $('reader');
  const side = innerWidth > innerHeight;               // a phone held sideways (landscape)
  const parts = bookPages().map(pg => ({ pg, box: pg.querySelector('.text'), ls: [...pg.querySelectorAll('.line')] }))
    .filter(x => x.box && x.ls.length);
  if (!parts.length) return;
  const spread = parts.length > 1;
  parts.forEach(x => x.ls.forEach(l => {
    l.style.fontSize = ''; l.style.lineHeight = '';
    if (l._kd) { l._kd.forEach(([n, d]) => { n.data = d; }); l._kd = null; }   // undo kashida
  }));
  const measure = x => {                        // natural (unstretched) width of every line
    x.box.classList.add('measure');
    const w = x.ls.map(l => l.offsetWidth);
    x.box.classList.remove('measure');
    return w;
  };
  parts.forEach(x => { x.box.style.fontSize = ''; x.pg.style.maxWidth = ''; x.box.classList.remove('flow'); });
  book.style.width = ''; reader.classList.remove('zoomed');   // measure the page at its normal size
  book.style.minHeight = '0';
  let widthSize = Infinity, fitW = Infinity, frameW = 0;
  for (const x of parts) {
    const widths = measure(x), widest = Math.max(0, ...widths);
    // A line with only a few words (e.g. the end of An-Nas) would get huge gaps if stretched to the
    // full width; the printed Mushaf lengthens letters instead, which browsers cannot do. Centre it.
    // Every line is stretched to the full width, as the printed Mushaf does (e.g. page 443 line 13,
    // page 417 line 14). Only a very short last line of a surah (e.g. the end of An-Nas) stays centred.
    x.ls.forEach((l, i) => l.classList.toggle('short', l.classList.contains('last') && widths[i] < widest * 0.5));
    const room = x.box.clientWidth;
    if (!widest || room < 50) { book.style.minHeight = ''; return; }   // not laid out yet
    frameW = x.pg.offsetWidth - room;
    const k = room / widest * 0.98;                                   // fit the width
    fitW = Math.min(fitW, fs * k * shrink);                           // largest size whose lines fit
  }
  const setSize = s => parts.forEach(x => { x.box.style.fontSize = s.toFixed(3) + 'rem'; });
  // One page (phone): the normal page fits the screen. A+ / A− scale the text from there. A phone's
  // page is already as wide as the screen, so text larger than that cannot keep the printed lines:
  // it then flows as wrapped lines and the page scrolls down, so A+ always makes the text bigger.
  // A phone held upright has no A+ / A−: the page is always the whole printed page, exactly fitted
  // (the saved size from sideways / laptop use is ignored there).
  const upright = !spread && !side && innerWidth < 600;
  const zoom = upright ? 1 : fs / BASE_FS;
  if (spread) {
    // Open book: every page as big as the opening pages. The text fills the page width, so a page of
    // 15 lines is taller than the screen and scrolls down (the wheel turns the page at the bottom).
    // Pages 1-2 have short lines; they get the size of a normal page, so all pages look the same.
    const rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
    const normal = parts[0].box.clientWidth * 0.98 / LINE_EM / rem;
    const want = Math.min(fitW, normal) * zoom;
    if (want > fitW * 1.01) {                  // A+ past the page width: the lines wrap
      parts.forEach(x => x.box.classList.add('flow'));
      setSize(want);
      book.style.minHeight = '';
      return;
    }
    widthSize = want;
  } else {
    // Held sideways, the page fills the whole screen width (no empty space on both sides) and
    // scrolls down; upright, the whole page fits on the screen.
    const base = side ? fitW : Math.min(BASE_FS, fitW);
    widthSize = base * Math.min(1, zoom);
    const want = base * zoom;
    if (want > fitW * 1.01) {
      parts.forEach(x => x.box.classList.add('flow'));
      setSize(want);
      book.style.minHeight = '';
      return;
    }
  }
  let size = widthSize;
  const tallest = () => parts.reduce((a, b) => (b.pg.offsetHeight > a.pg.offsetHeight ? b : a));
  setSize(size);
  // Fit the height too, so the whole page is on screen: only the text scales; header, footer and
  // frame stay the same size. On a very short screen (a phone held sideways) that would make the
  // text too small to read, so there the page keeps the width size and scrolls instead.
  const rs = getComputedStyle(reader);
  const avail = reader.clientHeight - parseFloat(rs.paddingTop) - parseFloat(rs.paddingBottom);
  if (!spread && !side && avail > 200) {
    for (let n = 0; n < 3 && tallest().pg.offsetHeight > avail; n++) {
      const x = tallest(), textH = x.box.offsetHeight, fixedH = x.pg.offsetHeight - textH;
      size *= Math.max(0.3, (avail - fixedH) / textH) * 0.99;
      setSize(size);
    }
    if (spread) size = Math.min(widthSize, size * zoom);
    else if (size < widthSize * 0.6) size = widthSize;
    setSize(size);
  }
  book.style.minHeight = '';
  // Phone upright + A+: big text that wraps (fewer words on each line, normal spaces between words)
  // and the page scrolls down, like the big-text view of other Mushaf apps. A− back to 1 = the printed page.
  if (upright && upZoom > 1) {
    // from the size of a normal 15-line page (pages 1-2 already have bigger letters; ×4 of those
    // made one word wider than the screen)
    const rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
    const normal = parts[0].box.clientWidth * 0.98 / LINE_EM / rem;
    parts.forEach(x => { x.box.classList.add('flow'); x.pg.style.maxWidth = ''; });
    setSize(Math.min(size, normal) * upZoom);
    return;
  }
  // On wide screens the page is only as wide as its longest line, like a printed page.
  // Measured again at the final size, so the frame can never be narrower than the text.
  // Both pages of a spread get the same width, so the spine stays in the middle.
  const w = Math.ceil(Math.max(...parts.map(x => Math.max(...measure(x)))) * 1.04 + frameW);
  if (!spread) parts.forEach(x => { if (w < x.pg.offsetWidth) x.pg.style.maxWidth = w + 'px'; });   // book pages: all the same width
  for (const x of parts) {
    // Close the gaps: a line a little shorter than the page would get all the extra room as wide
    // spaces between words and ayahs. Enlarge its words slightly instead (at most 15%), so the gaps
    // stay small; line-height is reduced by the same amount so the page height does not change.
    if (x.box.classList.contains('opening')) continue;
    const full = x.box.clientWidth * 0.995, nat = measure(x);
    x.ls.forEach((l, i) => {
      if (l.matches('.short,.sura,.bism') || !nat[i]) return;
      const k = Math.min(1.15, full / nat[i]);
      if (k > 1.005) { l.style.fontSize = k.toFixed(3) + 'em'; l.style.lineHeight = ((spread ? 1.65 : 2.05) / k).toFixed(3); }
    });
    // A line still clearly short gets the rest the way the printed Mushaf does it: kashida (ـ)
    // lengthens the joins between letters, one stretch near the end of each word.
    const after = measure(x);
    x.ls.forEach((l, i) => {
      if (l.matches('.short,.sura,.bism') || !after[i] || full - after[i] < full * 0.02) return;
      kashida(l, full - after[i]);
    });
  }
  // Safety: a printed line must never stick out of its page (on Android that made the page slide
  // left and right). If one does, fit again a little smaller.
  const worst = Math.max(...parts.map(x => Math.max(...x.ls.map(l => l.scrollWidth / Math.max(1, x.box.clientWidth)))));
  if (worst > 1.005 && shrink > 0.7) { fitText(shrink * 0.99 / worst); return; }
  // Phone upright + A+: the same printed page, only bigger (like pinching to zoom). The lines keep the
  // printed layout; the page is slid left / right and up / down to read it.
  // Text and page width grow by the same amount, so every line breaks exactly where it did.
}
// A+ / A− on a phone held upright: zoom of the whole fitted page (1 = the normal page on the screen).
const isUpright = () => !S.spread && innerWidth <= innerHeight && innerWidth < 600;
var upZoom = Math.max(1, Math.min(4, parseFloat(store.get('upZoom')) || 1));
function setUpZoom(v) {
  const r = $('reader'), old = upZoom;
  upZoom = Math.max(1, Math.min(4, Math.round(v * 4) / 4));
  store.set('upZoom', upZoom);
  // keep the same spot of the page in the middle of the screen
  const cx = r.scrollLeft + r.clientWidth / 2, cy = r.scrollTop + r.clientHeight / 2;
  fitPage();
  const k = upZoom / old;
  r.scrollLeft = cx * k - r.clientWidth / 2;
  r.scrollTop = cy * k - r.clientHeight / 2;
  placeBtns(true);
}
// The buttons around the page, all in the header row so none of them covers the words:
// the green ☰ (with A+ / A−) in the middle, 🔖 at the top-left corner, 📜 🎨 at the top-right corner.
// Each header row gets padding so its surah / juz boxes stay clear of them. `pos` = only move them
// (when the page scrolls): the corner buttons go with the header; the ☰ always stays reachable.
function placeBtns(pos) {
  const pages = bookPages().filter(p => p.querySelector('.phead'));
  const fb = $('fontBtns'), sb = $('sideBar'), bm = $('bmBtn'), fsb = $('fsTop');
  if (!pages.length) { sb.style.top = bm.style.top = '-100px'; return; }
  // If the header row is too narrow for them (a phone held upright, or one page whose surah / juz names
  // would be cut), 🔖 and 📜 🎨 sit in the footer row instead, left and right of the page number.
  const fsOn = getComputedStyle(fsb).display !== 'none', gap = 6, inset = 2;
  const heads = pages.map(p => p.querySelector('.phead'));
  if (!pos) {
    heads.forEach(h => { h.style.paddingLeft = h.style.paddingRight = h.style.columnGap = ''; });
    const lw = bm.offsetWidth + (fsOn ? fsb.offsetWidth + gap : 0) + 8, rw = sb.offsetWidth + 8;
    if (pages.length > 1) {                      // open book: corners in the header, the ☰ group over the spine
      const half = Math.ceil(fb.offsetWidth / 2) + 4 + 'px';
      heads[1].style.paddingLeft = lw + 'px'; heads[0].style.paddingRight = rw + 'px';
      heads[0].style.paddingLeft = half; heads[1].style.paddingRight = half;
      S.btnFoot = false;
    } else {                                     // one page: the ☰ group sits between the boxes, in the middle
      // Fits = no name is cut, the boxes stay inside the row, and none of them touches the ☰ group.
      const h = heads[0], fits = () => {
        const f = fb.getBoundingClientRect(), hb = h.getBoundingClientRect();
        const pl = parseFloat(getComputedStyle(h).paddingLeft), pr = parseFloat(getComputedStyle(h).paddingRight);
        return [...h.children].every(s => {
          const r = s.getBoundingClientRect();
          return s.scrollWidth <= s.clientWidth + 1 && r.left >= hb.left + pl - 1 && r.right <= hb.right - pr + 1 && (r.right <= f.left + 2 || r.left >= f.right - 2);
        });
      };
      h.style.columnGap = fb.offsetWidth + 16 + 'px';
      h.style.paddingLeft = h.style.paddingRight = Math.max(lw, rw) + 'px';
      S.btnFoot = innerWidth < 600 && innerWidth <= innerHeight || !fits();
      if (S.btnFoot) { h.style.paddingLeft = h.style.paddingRight = ''; if (!fits()) h.style.columnGap = ''; }
      // a zoomed page slides under the ☰, so its header needs no gap for it (the gap would cut the names)
      if ($('reader').classList.contains('zoomed')) h.style.columnGap = '';
    }
  }
  const row = S.btnFoot ? '.pfoot' : '.phead';
  const rh = pages[0].querySelector(row), lh = pages[pages.length - 1].querySelector(row);
  const rr = rh.getBoundingClientRect(), lr = lh.getBoundingClientRect();
  const hr = pages[0].querySelector('.phead').getBoundingClientRect();
  const midR = rr.top + rr.height / 2, midL = lr.top + lr.height / 2;
  sb.style.top = midR - sb.offsetHeight / 2 + 'px';
  sb.style.left = rr.right - inset - sb.offsetWidth + 'px';
  bm.style.top = midL - bm.offsetHeight / 2 + 'px';
  bm.style.left = lr.left + inset + 'px';
  if (fsOn) { fsb.style.top = midL - fsb.offsetHeight / 2 + 'px'; fsb.style.left = lr.left + inset + bm.offsetWidth + gap + 'px'; }
  fb.style.top = Math.max(2, hr.top + hr.height / 2 - fb.offsetHeight / 2) + 'px';
  // upright phone: A− / A+ beside the page number, fixed to the screen (they do not slide with a zoomed page)
  const uf = $('upFont'), up = isUpright() && pages.length === 1;
  uf.classList.toggle('on', up);
  if (up && !pos) {
    const rd = $('reader').getBoundingClientRect(), pn = pages[0].querySelector('.hPage');
    const zoomed = $('reader').classList.contains('zoomed'), gap = 8, bw = 34;
    const half = pn.offsetWidth / 2;
    const cx = rd.left + rd.width / 2, foot = pages[0].querySelector('.pfoot').getBoundingClientRect();
    // zoomed: the footer is off the screen, so they keep the place they had on the normal page
    if (!zoomed || !S.upY) S.upY = Math.min(foot.top + foot.height / 2, innerHeight - 26);
    const top = S.upY - bw / 2 + 'px';
    $('uPlus').style.top = $('uMinus').style.top = top;
    $('uPlus').style.left = cx + half + gap + 'px';
    $('uMinus').style.left = cx - half - gap - bw + 'px';
  }
  if (!$('bmBox').hidden) closeBm();
}
$('reader').addEventListener('scroll', () => placeBtns(true), { passive: true });

// ---------- Bookmark (🔖, top left) ----------
// One saved page. Tap 🔖: no bookmark yet → save this page; on the saved page → remove it;
// on another page → go back to the saved page, or save this page instead.
const bmGet = () => parseInt(store.get('bm')) || 0;
const shownPages = () => S.spread ? [S.page, S.page + 1] : [S.page];
function showBm() {
  const b = bmGet(), here = shownPages();
  $('bmBtn').classList.toggle('on', here.includes(b));
  bookPages().forEach((pg, i) => pg.classList.toggle('bmk', here[i] === b));
}
function closeBm() { clearTimeout(S.bmTimer); $('bmBox').hidden = true; }
function bmBox(text, btns) {
  const box = $('bmBox');
  clearTimeout(S.bmTimer);
  box.replaceChildren();
  const msg = document.createElement('div'); msg.textContent = text; box.appendChild(msg);
  btns.forEach(([label, fn, cls]) => {
    const b = document.createElement('button'); b.textContent = label;
    if (cls) b.className = cls;
    b.onclick = e => { e.stopPropagation(); fn(); };
    box.appendChild(b);
  });
  box.dir = rtlLang() ? 'rtl' : 'ltr'; box.lang = L;
  box.hidden = false;
  const r = $('bmBtn').getBoundingClientRect();
  // Below the 🔖 button, or above it when the button is at the bottom of the page (phone upright).
  box.style.top = (r.bottom + 8 + box.offsetHeight > innerHeight ? Math.max(8, r.top - 8 - box.offsetHeight) : r.bottom + 8) + 'px';
  box.style.left = Math.max(8, Math.min(r.left, innerWidth - box.offsetWidth - 8)) + 'px';
}
function bmSave() {
  store.set('bm', S.page); showBm();
  bmBox(loc('bmSaved', num(S.page)), []);
  S.bmTimer = setTimeout(closeBm, 2000);
}
$('bmBtn').onclick = e => {
  e.stopPropagation(); setMenu(false); closeList();
  if (!$('bmBox').hidden) return closeBm();
  const b = bmGet();
  if (!b) return bmSave();
  if (shownPages().includes(b)) return bmBox(loc('bmIs', num(b)), [[loc('bmDel'), () => { store.set('bm', ''); showBm(); closeBm(); }], [loc('close'), closeBm]]);
  bmBox(loc('bmIs', num(b)), [[loc('bmGo', num(b)), () => { closeBm(); loadPage(b); }, 'go'], [loc('bmHere'), bmSave], [loc('close'), closeBm]]);
};
$('bmBox').onclick = e => e.stopPropagation();
document.addEventListener('click', e => { if (!$('bmBox').hidden && !e.target.closest('#bmBox,#bmBtn')) closeBm(); });
// ---------- Top-right toolbar: surah list and tajweed ----------
$('sbList').onclick = e => { e.stopPropagation(); closeBm(); setMenu(false); openList(); };
$('sbTj').onclick = e => { e.stopPropagation(); closeBm(); $('tjBtn').onclick(); };
// Letters that join to the next letter, combining marks, and letters that can be joined to.
const KD_JOIN = 'بتثجحخسشصضطظعغفقكلمنهيئیـ', KD_MARK = /[ً-ٰٟۖ-ۭ]/,
      KD_NEXT = /[آ-يٱ-ۓ]/;
function kashida(line, room) {
  // Width of one kashida at this line's size, measured between two joined letters: a lone kashida
  // is drawn wider than one inside a word, which made long gaps get far too few kashidas.
  const probe = document.createElement('span');
  probe.style.cssText = 'position:absolute;visibility:hidden;white-space:nowrap';
  line.appendChild(probe);
  probe.textContent = 'بب';
  const w0 = probe.offsetWidth;
  probe.textContent = 'ب' + 'ـ'.repeat(20) + 'ب';
  const kw = (probe.offsetWidth - w0) / 20;
  probe.remove();
  if (!kw) return;
  // One place per word: the last join in it (never between lam and alef, which form one ligature).
  const spots = [];
  const walk = document.createTreeWalker(line, NodeFilter.SHOW_TEXT);
  for (let n; (n = walk.nextNode());) {
    if (n.parentNode.closest('.num')) continue;
    const s = n.data;
    let last = -1;
    for (let i = 0; i <= s.length; i++) {
      if (i === s.length || s[i] === ' ') {
        // Never stretch the name of Allah (its letters form one special ligature).
        const word = s.slice(s.lastIndexOf(' ', i - 1) + 1, i).replace(new RegExp(KD_MARK.source, 'g'), '');
        if (last >= 0 && !word.includes('لله')) spots.push([n, last]);
        last = -1; continue;
      }
      if (!KD_JOIN.includes(s[i])) continue;
      let j = i + 1;
      while (j < s.length && KD_MARK.test(s[j])) j++;
      if (j < s.length && KD_NEXT.test(s[j]) && !(s[i] === 'ل' && 'اأإآٱله'.includes(s[j]))) last = j;
    }
  }
  if (!spots.length) return;
  const box = line.parentNode, start = (box.classList.add('measure'), line.offsetWidth);
  box.classList.remove('measure');
  const limit = start + room;                  // the line may grow by `room`, never more
  // Insert from the end of each text node backwards so earlier positions stay valid; keep the
  // original text so a re-fit (rotating the phone) starts from clean text.
  const orig = new Map(spots.map(([n]) => [n, n.data]));
  // Only a gentle stretch, like the printed Mushaf: at most 2 kashidas in a word and at most half of
  // the empty room; the rest goes to the spaces between words. (Filling all of it on a short line with
  // few words, e.g. page 536 lines 14-15, made every word look pulled far too long.)
  let need = Math.min(Math.floor(room * 0.5 / kw), spots.length * 2);
  for (let tries = 0; tries < 10 && need >= 1; tries++) {
    const cap = 2;
    const count = spots.map((_, i) => Math.min(cap, Math.floor(need * (i + 1) / spots.length) - Math.floor(need * i / spots.length)));
    for (let i = spots.length - 1; i >= 0; i--) {
      const [n, at] = spots[i];
      if (count[i]) n.data = n.data.slice(0, at) + 'ـ'.repeat(count[i]) + n.data.slice(at);
    }
    box.classList.add('measure');
    const w = line.offsetWidth;
    box.classList.remove('measure');
    if (w <= limit) { line._kd = [...orig]; return; }
    orig.forEach((d, n) => { n.data = d; });  // a little too wide: undo and try with fewer
    need = Math.floor(need * 0.9);
  }
}
// Re-fit whenever the reading area really changes size (rotating the phone, browser bars showing or
// hiding). iPhone Safari reports the new size late after a rotation, so also re-fit a moment later.
let fitTimer;
// When the window becomes wide enough for the open book (or too narrow for it), redraw as one / two pages.
const refit = () => {
  clearTimeout(fitTimer);
  fitTimer = setTimeout(() => { if (S.ayahs.length && isWide() !== !!S.spread) loadPage(S.page, { noAnim: true }); else fitPage(); }, 100);
};
addEventListener('resize', refit);
addEventListener('orientationchange', () => { refit(); setTimeout(fitPage, 500); setTimeout(fitPage, 1200); });
if (window.ResizeObserver) {
  let lastW = 0, lastH = 0;
  new ResizeObserver(([e]) => {
    const { width, height } = e.contentRect;
    if (Math.abs(width - lastW) > 1 || Math.abs(height - lastH) > 1) { lastW = width; lastH = height; refit(); }
  }).observe($('reader'));
}
if (document.fonts) {
  document.fonts.ready.then(() => fitPage());
  // The Quran font can arrive after the page was first measured with a narrower stand-in font;
  // measure again when it does, or the lines come out too wide for the screen.
  document.fonts.addEventListener('loadingdone', refit);
}

// ---------- Tap handling ----------
// The big circle at the top opens and closes the menu with all the buttons.
function setMenu(open) {
  document.body.classList.toggle('menu', open);
  $('menuBtn').setAttribute('aria-expanded', open);
  $('menuBtn').textContent = open ? '✕' : '☰';
}
$('menuBtn').onclick = e => { e.stopPropagation(); setMenu(!document.body.classList.contains('menu')); };
// Open book on a laptop / desktop: a mouse click on the outer edge of a page turns it, like taking
// hold of a real page. Left page = next, right page = previous (Arabic books open to the left).
// The rest of the page still works as before: click an ayah for its tafsir.
function edgeTurn(e) {
  if (!S.spread || e.pointerType === 'touch') return 0;
  const pg = e.target.closest && e.target.closest('#book > .page');
  if (!pg) return 0;
  const r = pg.getBoundingClientRect(), edge = r.width * 0.2;
  if (pg === $('book').firstElementChild) return e.clientX > r.right - edge ? -1 : 0;
  return e.clientX < r.left + edge ? 1 : 0;
}
$('reader').addEventListener('mousemove', e => {
  const d = edgeTurn(e);
  bookPages().forEach((pg, i) => pg.classList.toggle('hot', !!d && i === (d > 0 ? 1 : 0)));
});
$('reader').addEventListener('mouseleave', () => bookPages().forEach(pg => pg.classList.remove('hot')));
// Dragging a page with the mouse also turns it (drag to the right = next, as with a finger).
let mdx = null, dragged = false;
$('reader').addEventListener('mousedown', e => { mdx = S.spread && e.button === 0 ? e.clientX : null; dragged = false; });
$('reader').addEventListener('mouseup', e => {
  if (mdx === null) return;
  const dx = e.clientX - mdx; mdx = null;
  if (Math.abs(dx) > 60 && !getSelection().toString()) { dragged = true; go(dx > 0 ? 1 : -1); }
});
$('reader').addEventListener('click', e => {
  if (dragged) { dragged = false; return; }
  closeList();
  const d = edgeTurn(e);
  if (d) { closeSheet(); return go(d); }
  const a = e.target.closest('.ayah');
  if (a) return selectAyah(+a.dataset.i);
  if ($('sheet').classList.contains('open')) return closeSheet();
  setMenu(!document.body.classList.contains('menu'));
});

function selectAyah(i) {
  S.sel = i;
  $('book').querySelectorAll('.ayah.sel').forEach(e => e.classList.remove('sel'));
  $('book').querySelectorAll(`.ayah[data-i="${i}"]`).forEach(e => e.classList.add('sel'));
  const a = S.ayahs[i];
  $('ref').textContent = refText(a);
  $('sheet').classList.add('open');
  $('ans').textContent = ''; $('aq').value = '';
  fill(i);
}
function closeSheet() {
  $('sheet').classList.remove('open');
  $('book').querySelectorAll('.ayah.sel').forEach(e => e.classList.remove('sel'));
  S.sel = -1;
}
async function fill(i) {
  const p = S.page, ed = $('trSel').value;
  $('tr').textContent = ed === 'none' ? '' : '…';
  $('tr').dir = ed === 'ur.jalandhry' ? 'rtl' : 'ltr';
  $('tf').textContent = '…';
  const a = S.ayahs[i];                       // by global ayah number, so it works on either page of a spread
  const put = async (el, ed) => {
    try { const list = await edition(ed); if (S.page === p && S.sel === i) el.textContent = list[a.number - 1]; }
    catch (e) { if (S.page === p && S.sel === i) el.textContent = '—'; }
  };
  if (ed !== 'none') put($('tr'), ed);
  put($('tf'), 'ar.muyassar');
}

// ---------- Audio (one file per ayah, by its global ayah number) ----------
// Ayah repetition: each ayah is recited S.rep times in a row before moving on (1 = normal reading).
// After the last repetition it goes on to the next ayah, or stops if "auto next" is switched off.
S.rep = Math.max(1, Math.min(999, parseInt(store.get('rep')) || 1));
S.autoNext = store.get('repNext') !== '0';
// Group repetition: S.grp ayahs are read one after another (each S.rep times), then the whole group
// again, S.grpRep times in all (0 = non-stop). S.grp = 1 means no group (the old behaviour).
S.grp = Math.max(1, Math.min(286, parseInt(store.get('grp')) || 1));
S.grpRep = (v => (isNaN(v) ? 2 : Math.max(0, Math.min(999, v))))(parseInt(store.get('grpRep')));
S.playing = null;                         // { i, n, rg }: ayah index on this page, which repetition, group {s, e, r}
// Address of one ayah's recitation for the chosen reciter.
function ayahUrl(i) {
  const a = S.ayahs[i], opt = $('rec').options[$('rec').selectedIndex];
  // Most reciters come from islamic.network (by global ayah number). Reciters marked data-ea
  // come from everyayah.com, where files are named by surah + ayah, e.g. 002255.mp3.
  const pad = n => String(n).padStart(3, '0');
  return opt.dataset.ea
    ? `https://everyayah.com/data/${opt.dataset.ea}/${pad(a.surah.number)}${pad(a.numberInSurah)}.mp3`
    : `https://cdn.islamic.network/quran/audio/${opt.dataset.br || '128'}/${opt.value}/${a.number}.mp3`;
}
// While one ayah plays, the next file is downloaded into the browser's cache, so it starts sooner.
// Only the cache is warmed: every ayah still plays from its normal address in a new Audio, the way
// iPhones allow (playing a blob: copy or a pre-made Audio element stopped after one ayah on iPhone).
S.pre = '';
function preloadNext(i) {
  const j = i + 1;
  if (j >= S.ayahs.length) return;
  const url = ayahUrl(j);
  if (S.pre === url) return;
  S.pre = url;
  try { fetch(url, { mode: 'no-cors' }).catch(() => {}); } catch (e) {}
}
function stopAudio() {
  const a = S.audio; S.audio = null;
  if (a) { a.onended = a.onerror = null; a.pause(); a.removeAttribute('src'); a.load(); }
  $('play').textContent = '▶';
  $('book').querySelectorAll('.ayah.cur').forEach(e => e.classList.remove('cur'));
  S.playing = null;
  showRep();
}
function playFrom(i, n = 1, rg = null) {
  stopAudio();
  // A new group starts here: from this ayah, S.grp ayahs (not past the last ayah shown).
  if (!rg && S.grp > 1 && i < S.ayahs.length) rg = { s: i, e: Math.min(i + S.grp - 1, S.ayahs.length - 1), r: 1 };
  if (i >= S.ayahs.length) { const nx = S.page + (S.spread ? 2 : 1); if (nx <= 604) loadPage(nx, { play: true }); return; }
  const au = new Audio(ayahUrl(i));
  S.audio = au;
  $('play').textContent = '⏸';
  const parts = $('book').querySelectorAll(`.ayah[data-i="${i}"]`);
  parts.forEach(e => e.classList.add('cur'));
  if (parts[0]) parts[0].scrollIntoView({ block: 'center', behavior: 'smooth' });
  // Stop instead of silently skipping to the wrong ayah. Recitation is streamed, so say so when offline.
  const fail = () => { stopAudio(); if (!navigator.onLine) showVoice('', loc('audioOff'), true); };
  S.playing = { i, n, rg };
  showRep();
  au.onended = () => {
    if (S.audio !== au) return;
    if (S.playing.n < S.rep) {               // same ayah again, from the start of the same audio file
      S.playing.n++;
      showRep();
      au.currentTime = 0;
      au.play().catch(() => { if (S.audio === au) fail(); });
      return;
    }
    const g = S.playing.rg;                  // read again: the size may have been changed meanwhile
    if (g) {
      if (i < g.e) return playFrom(i + 1, 1, g);                 // next ayah of the group
      if (S.grpRep === 0 || g.r < S.grpRep) {                     // the whole group again
        return playFrom(g.s, 1, { s: g.s, e: g.e, r: g.r + 1 });
      }
      if (!S.autoNext) { stopAudio(); return; }
      return playFrom(g.e + 1);                                   // the next group (next page if needed)
    }
    if (S.rep > 1 && !S.autoNext) { stopAudio(); return; }
    playFrom(i + 1);
  };
  au.onerror = fail;
  au.play().catch(e => { if (S.audio === au) fail(); });
  preloadNext(i);
}

// ---------- Ayah repetition menu ----------
function showRep() {
  const btn = $('repBtn');
  const badge = S.grp > 1 ? num(S.grp) : S.rep > 1 ? num(S.rep) : '';
  btn.innerHTML = '🔁' + (badge ? `<b class="badge">${badge}</b>` : '');
  btn.classList.toggle('on', S.rep > 1 || S.grp > 1);
  document.querySelectorAll('#repPresets button').forEach(b => b.classList.toggle('on', +b.dataset.n === S.rep));
  document.querySelectorAll('#grpPresets button').forEach(b => b.classList.toggle('on', +b.dataset.n === S.grp));
  document.querySelectorAll('#grpRepPresets button').forEach(b => b.classList.toggle('on', +b.dataset.n === S.grpRep));
  $('grpTimesBox').hidden = S.grp === 1;
  if (document.activeElement !== $('repN')) $('repN').value = S.rep;
  if (document.activeElement !== $('grpN')) $('grpN').value = S.grp;
  $('repNext').checked = S.autoNext;
  const p = S.playing, a = p && S.ayahs[p.i];
  const times = S.grpRep === 0 ? loc('grpLoop') : loc('grpTimesN', num(S.grpRep));
  const lines = [];
  if (!a) {
    if (S.grp > 1) lines.push(loc('grpEach', num(S.grp), times));
    if (S.rep > 1 || S.grp === 1) lines.push(S.rep > 1 ? loc('repEach', num(S.rep)) : loc('repOff'));
  } else {
    if (p.rg) {
      const x = S.ayahs[p.rg.s], y = S.ayahs[p.rg.e];   // same surah: the end is only its ayah number
      const to = x.surah.number !== y.surah.number || shownNo(y) <= 0 ? refText(y)
        : rtlLang() ? `﴿${num(shownNo(y))}﴾` : `${y.surah.number}:${shownNo(y)}`;
      lines.push(loc('grpNow', refText(x), to, num(p.rg.r), S.grpRep === 0 ? '∞' : num(S.grpRep)));
    }
    if (S.rep > 1 || !p.rg) lines.push(loc('repNow', refText(a), num(p.n), num(S.rep)));
  }
  $('repStat').textContent = lines.join('\n');
}
function setGrp(n) {
  S.grp = Math.max(1, Math.min(286, parseInt(n) || 1));
  store.set('grp', S.grp);
  // While playing, the group being read changes to the new size from where it started.
  const p = S.playing;
  if (p && p.rg) p.rg.e = Math.min(p.rg.s + S.grp - 1, S.ayahs.length - 1);
  if (p && p.rg && S.grp === 1) p.rg = null;
  showRep();
}
function setGrpRep(n) {
  const v = parseInt(n);
  S.grpRep = isNaN(v) ? 2 : Math.max(0, Math.min(999, v));
  store.set('grpRep', S.grpRep);
  showRep();
}
function setRep(n) {
  S.rep = Math.max(1, Math.min(999, parseInt(n) || 1));
  store.set('rep', S.rep);
  if (S.playing && S.playing.n > S.rep) S.playing.n = S.rep;   // lowering it mid-ayah finishes this ayah
  showRep();
}
$('repBtn').onclick = e => {
  e.stopPropagation();
  const open = !$('repPanel').classList.contains('show');
  $('repPanel').classList.toggle('show', open);
  $('repBtn').setAttribute('aria-expanded', open);
  showRep();
};
$('repX').onclick = () => { $('repPanel').classList.remove('show'); $('repBtn').setAttribute('aria-expanded', false); };
$('repPresets').onclick = e => { const b = e.target.closest('button'); if (b) setRep(b.dataset.n); };
$('repN').onchange = () => setRep($('repN').value);
$('grpPresets').onclick = e => { const b = e.target.closest('button'); if (b) setGrp(b.dataset.n); };
$('grpN').onchange = () => setGrp($('grpN').value);
$('grpRepPresets').onclick = e => { const b = e.target.closest('button'); if (b) setGrpRep(b.dataset.n); };
$('repNext').onchange = () => { S.autoNext = $('repNext').checked; store.set('repNext', S.autoNext ? '1' : '0'); };
// Start from the ayah being recited, else the tapped ayah, else the first ayah of the page.
$('repPlay').onclick = () => {
  const i = S.playing ? S.playing.i : (S.sel >= 0 ? S.sel : 0);
  if (S.rep === 1 && S.grp === 1) setRep(parseInt($('repN').value) > 1 ? $('repN').value : 20);
  // Start a fresh group from here (not in the middle of the group being read).
  playFrom(S.playing && S.playing.rg ? S.playing.rg.s : i);
};
$('repStop').onclick = stopAudio;
function togglePlay() {
  const a = S.audio;
  if (a) {
    if (a.paused) { a.play(); $('play').textContent = '⏸'; }
    else { a.pause(); $('play').textContent = '▶'; }
    return;
  }
  playFrom(S.sel >= 0 ? S.sel : 0);
}
$('play').onclick = togglePlay;
$('stop').onclick = stopAudio;
$('sp').onclick = () => { const i = S.sel; closeSheet(); playFrom(i); };
$('sx').onclick = closeSheet;

// ---------- Navigation ----------
$('next').onclick = () => go(1);
$('prev').onclick = () => go(-1);
$('pg').onchange = () => loadPage(parseInt($('pg').value) || S.page);
// Three ways to turn pages (menu setting): flip (page turns), slide (sideways), scroll (up / down).
const TURNS = ['flip', 'slide', 'scroll'], TURN_ANIMS = ['slide-next', 'slide-prev', 'scroll-next', 'scroll-prev'];
function setTurn(t) {
  S.turn = TURNS.includes(t) ? t : 'flip';
  $('turnSel').value = S.turn;
  $('turnBtn').textContent = TURN_ICONS[S.turn];
  $('turnBtn').title = loc('turnPre') + loc(S.turn);
  store.set('turn', S.turn);
}
const TURN_ICONS = { flip: '📖', slide: '↔', scroll: '↕' };
$('turnSel').onchange = () => setTurn($('turnSel').value);
// Top-bar button: each tap moves to the next way, and says which one is now on.
let turnMsgTimer;
$('turnBtn').onclick = () => {
  setTurn(TURNS[(TURNS.indexOf(S.turn) + 1) % TURNS.length]);
  const lbl = $('lbl'), old = lbl.dataset.old ?? lbl.textContent;
  lbl.dataset.old = old;
  const msg = lbl.textContent = TURN_ICONS[S.turn] + ' ' + loc(S.turn);
  clearTimeout(turnMsgTimer);
  turnMsgTimer = setTimeout(() => {          // put the page name back, unless a new page already did
    if (lbl.textContent === msg) lbl.textContent = lbl.dataset.old;
    delete lbl.dataset.old;
  }, 1500);
};
function endTurnAnim() {
  $('book').classList.remove(...TURN_ANIMS);
  $('reader').classList.remove('anim');
}
$('book').addEventListener('animationend', e => { if (e.target === $('book')) endTurnAnim(); });
// In scroll mode a page that is taller than the screen first scrolls normally; the page turns only
// when it is already at its bottom (next) or top (previous).
const atBottom = () => { const r = $('reader'); return r.scrollTop + r.clientHeight >= r.scrollHeight - 2; };
const atTop = () => $('reader').scrollTop <= 1;
// Full screen on a laptop / desktop: the ⛶ circle (top corner or menu) or the F key; Esc leaves it.
// The book re-fits itself to the bigger screen. Hidden where the browser cannot do it (iPhone).
const fsEl = document.documentElement;
const fsOn = () => !!(document.fullscreenElement || document.webkitFullscreenElement);
function toggleFullscreen() {
  if (fsOn()) (document.exitFullscreen || document.webkitExitFullscreen).call(document);
  else {
    const req = fsEl.requestFullscreen || fsEl.webkitRequestFullscreen;
    const r = req && req.call(fsEl);
    if (r && r.catch) r.catch(() => {});
  }
}
function showFs() {
  const on = fsOn();
  document.querySelectorAll('.fsBtn').forEach(b => { b.textContent = on ? '🗗' : '⛶'; b.title = loc(on ? 'fsExit' : 'fs') + ' (F)'; });
  const lbl = $('fsMenu').nextElementSibling;
  if (lbl) lbl.textContent = loc(on ? 'fsExit' : 'fs');
}
if (!(fsEl.requestFullscreen || fsEl.webkitRequestFullscreen)) document.body.classList.add('noFs');
document.querySelectorAll('.fsBtn').forEach(b => b.onclick = e => { e.stopPropagation(); toggleFullscreen(); });
document.addEventListener('fullscreenchange', showFs);
document.addEventListener('webkitfullscreenchange', showFs);
document.addEventListener('keydown', e => {
  if (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT') return;
  if ((e.key === 'f' || e.key === 'F' || e.key === 'ب') && !e.ctrlKey && !e.metaKey && !e.altKey) toggleFullscreen();
  if (e.key === 'ArrowLeft') go(1);
  if (e.key === 'ArrowRight') go(-1);
  if (S.turn === 'scroll') {
    if ((e.key === 'ArrowDown' || e.key === 'PageDown') && atBottom()) go(1);
    if ((e.key === 'ArrowUp' || e.key === 'PageUp') && atTop()) go(-1);
  }
});
let tx = 0, ty = 0, sx0 = 0, startBottom = false, startTop = false;   // swipe right = next page (Arabic reads right to left)
$('reader').addEventListener('touchstart', e => {
  tx = e.touches[0].clientX; ty = e.touches[0].clientY; sx0 = $('reader').scrollLeft;
  startBottom = atBottom(); startTop = atTop();
}, { passive: true });
$('reader').addEventListener('touchend', e => {
  const dx = e.changedTouches[0].clientX - tx, dy = e.changedTouches[0].clientY - ty;
  if (S.turn === 'scroll') {                // finger up = next page, finger down = previous page
    if (Math.abs(dy) > 70 && Math.abs(dy) > 2 * Math.abs(dx)) {
      if (dy < 0 && startBottom) go(1);
      else if (dy > 0 && startTop) go(-1);
    }
    return;
  }
  // A zoomed page slides left / right first; the page turns only when it is already at its edge.
  if ($('reader').classList.contains('zoomed') && Math.abs($('reader').scrollLeft - sx0) > 2) return;
  if (Math.abs(dx) > 70 && Math.abs(dx) > 2 * Math.abs(dy)) go(dx > 0 ? 1 : -1);
}, { passive: true });
// Mouse wheel / touchpad on a laptop, scroll mode only. A short pause after each turn so one
// flick of the wheel turns one page, not several.
let wheelSum = 0, wheelLock = 0;
$('reader').addEventListener('wheel', e => {
  if (S.turn !== 'scroll' && !S.spread) return;     // the open book on a laptop turns with the wheel too
  if (Date.now() < wheelLock) { wheelSum = 0; return; }
  if ((e.deltaY > 0 && atBottom()) || (e.deltaY < 0 && atTop())) {
    wheelSum += e.deltaY;
    if (Math.abs(wheelSum) > 120) { wheelLock = Date.now() + 900; go(wheelSum > 0 ? 1 : -1); wheelSum = 0; }
  } else wheelSum = 0;
}, { passive: true });

// ---------- Surah list ----------
function renderList() {
  const q = $('q').value.trim().toLowerCase();
  $('list').innerHTML = S.surahs.filter(s =>
    s.name.includes(q) || s.englishName.toLowerCase().includes(q) || String(s.number) === q
  ).map(s => `<li data-n="${esc(s.number)}"><span>${esc(num(s.number))}</span><span>${esc(s.name)}<br><small>${esc(s.englishName)} · ${esc(num(s.numberOfAyahs))}</small></span></li>`).join('');
}
async function openList() {
  $('drawer').classList.add('open');
  setMenu(false);
  if (!S.surahs) {
    try { S.surahs = (await db()).surahs; renderList(); }
    catch (e) { $('list').innerHTML = '<li>' + esc(loc('listErr')) + '</li>'; }
  }
}
function closeList() { $('drawer').classList.remove('open'); }
$('openList').onclick = openList;
$('closeList').onclick = closeList;
$('q').oninput = () => S.surahs && renderList();
$('list').onclick = async e => {
  const li = e.target.closest('li'); if (!li) return;
  closeList();
  try { loadPage(await surahPage(+li.dataset.n)); } catch (err) {}
};
$('trSel').onchange = () => { store.set('tr', $('trSel').value); applyLang(); if (S.sel >= 0) fill(S.sel); };
$('rec').onchange = () => { store.set('rec', $('rec').value); };

// ---------- Tajweed switch ----------
function setTajweed(on) {
  document.body.classList.toggle('tj', on);
  $('tjBtn').textContent = loc('tj') + loc(on ? 'on' : 'off');
  $('tjBtn').setAttribute('aria-pressed', on);
  $('sbTj').classList.toggle('on', on);
  $('sbTj').title = loc('tj') + loc(on ? 'on' : 'off');
  $('sbTj').setAttribute('aria-pressed', on);
  $('lgBtn').style.display = on ? '' : 'none';
  $('legend').classList.toggle('show', on && $('legend').dataset.open === '1');
  store.set('tj', on ? '1' : '0');
}
$('tjBtn').onclick = () => {
  const on = !document.body.classList.contains('tj');
  setTajweed(on);
  loadPage(S.page, { noAnim: true });     // reload same page with / without tajweed text
};
$('lgBtn').onclick = () => {
  const l = $('legend');
  l.dataset.open = l.dataset.open === '1' ? '0' : '1';
  l.classList.toggle('show', l.dataset.open === '1');
};

// ---------- Theme & font ----------
// ◐ opens a row of colour swatches; each swatch shows that theme's page colour inside its frame colour.
// [name, page colour, frame colour] — keep in step with the body.<name> colours in index.html.
const THEMES = [['light', '#fffdf7', '#8e2b35'], ['sepia', '#f7ecd3', '#9c7433'], ['green', '#f5faf4', '#4f8a5f'],
  ['blue', '#f6f9fd', '#4b79a8'], ['rose', '#fdf7f8', '#b36b7c'], ['dark', '#1f1f36', '#8f7650'], ['night', '#0d0d0d', '#6e5a2c']];
const themes = THEMES.map(t => t[0]);
function setTheme(t) {
  if (!themes.includes(t)) t = 'light';
  const keep = ['menu', 'tj'].filter(c => document.body.classList.contains(c));
  document.body.className = [t, ...keep].join(' ');
  store.set('theme', t);
  document.querySelectorAll('#thRow button').forEach(b => {
    const on = b.dataset.th === t;
    b.classList.toggle('on', on);
    b.setAttribute('aria-pressed', on);
  });
}
$('thRow').innerHTML = THEMES.map(([n, p, f]) =>
  `<label class="it"><button data-th="${n}" data-tt="th_${n}" style="--sw-p:${p};--sw-f:${f}"></button><span data-t="th_${n}"></span></label>`).join('');
$('thRow').onclick = e => { const b = e.target.closest('button[data-th]'); if (b) setTheme(b.dataset.th); };
$('theme').onclick = () => {
  const r = $('thRow');
  r.hidden = !r.hidden;
  $('theme').setAttribute('aria-expanded', !r.hidden);
  if (!r.hidden) r.scrollIntoView({ block: 'nearest' });   // a short sideways phone: the menu scrolls to show it
};
let fs = parseFloat(store.get('fs2')) || 1.9;      // fs2: sizes are now relative to the fitted page
function setFont(v) {
  fs = Math.max(1.0, Math.min(5, +v.toFixed(1)));
  document.documentElement.style.setProperty('--fs', fs + 'rem');
  store.set('fs2', fs);
  fitPage();
}
// Each tap changes the size by about 10%, so it is easy to see.
$('fMinus').onclick = e => { e.stopPropagation(); setFont(fs - 0.2); };
$('fPlus').onclick = e => { e.stopPropagation(); setFont(fs + 0.2); };
// upright phone: zoom the whole page
$('uMinus').onclick = e => { e.stopPropagation(); setUpZoom(upZoom - 0.5); };
$('uPlus').onclick = e => { e.stopPropagation(); setUpZoom(upZoom + 0.5); };

// ---------- Keep the screen on while reading ----------
// The phone would turn its screen off after a short time without touches, in the middle of reading.
// The Screen Wake Lock asks it to stay on while the app is open. The phone drops the lock whenever the
// app is hidden, so take it again when the app comes back, and on the next touch if it was refused.
S.awake = store.get('awake') !== '0';
let wakeLock = null, wakeAsking = false;
async function keepAwake() {
  if (!S.awake || wakeLock || wakeAsking || !('wakeLock' in navigator) || document.visibilityState !== 'visible') return;
  wakeAsking = true;
  try {
    const l = await navigator.wakeLock.request('screen');
    l.addEventListener('release', () => { if (wakeLock === l) wakeLock = null; });
    if (S.awake) wakeLock = l; else l.release();
  } catch (e) {}
  wakeAsking = false;
}
function setAwake(on) {
  S.awake = on;
  store.set('awake', on ? '1' : '0');
  $('awakeBtn').textContent = loc('awake') + loc(on ? 'on' : 'off');
  $('awakeBtn').setAttribute('aria-pressed', on);
  if (on) keepAwake();
  else if (wakeLock) { const l = wakeLock; wakeLock = null; l.release().catch(() => {}); }
}
$('awakeBtn').onclick = () => setAwake(!S.awake);
document.addEventListener('visibilitychange', keepAwake);
['click', 'touchend', 'keydown'].forEach(ev => document.addEventListener(ev, keepAwake, { passive: true }));

// ---------- App language (see I18N at the top) ----------
// Surah + ayah as shown in the menu, the tafsir sheet and the repeat panel.
function refText(a) {
  const latin = !rtlLang(), name = latin ? a.surah.englishName : a.surah.name;
  if (a.surah.number === 1 && a.numberInSurah === 1) return `${name} · ${loc('bism')}`;
  return latin ? `${name} ${a.surah.number}:${shownNo(a)}` : `${name} ﴿${num(shownNo(a))}﴾`;
}
// The line at the top of the menu: surah · juz · page.
function setLbl() {
  const first = S.ayahs[0];
  if (!first) return;
  const p = S.page, name = rtlLang() ? first.surah.name : first.surah.englishName;
  $('lbl').textContent = `${name} · ${loc('juz')} ${num(first.juz)} · ${loc('pageW')} ${num(p)}${S.spread ? '–' + num(p + 1) : ''}`;
}
function applyLang() {
  L = store.get('tr') ? (LANG_OF[$('trSel').value] || 'ar') : 'ar';
  const dir = rtlLang() ? 'rtl' : 'ltr';
  document.querySelectorAll('[data-t]').forEach(e => { e.textContent = loc(e.dataset.t); });
  document.querySelectorAll('[data-tt]').forEach(e => { e.title = loc(e.dataset.tt); });
  document.querySelectorAll('[data-tp]').forEach(e => { e.placeholder = loc(e.dataset.tp); });
  document.querySelectorAll('[data-ta]').forEach(e => { e.setAttribute('aria-label', loc(e.dataset.ta)); });
  document.title = loc('title');
  // The panels read left to right in English, French and Turkish. The menu keeps its right-to-left order,
  // because its ▶ / ◀ buttons follow the direction pages turn in the Mushaf.
  ['sheet', 'repPanel', 'vp', 'drawer', 'recite'].forEach(id => { $(id).dir = dir; $(id).lang = L; });
  $('menu').lang = L; $('lbl').dir = dir;
  [...$('rec').options].forEach(o => {
    if (!o.dataset.ar) o.dataset.ar = o.textContent;
    const n = RECITERS[o.value];
    o.textContent = n && !rtlLang() ? n[L === 'tr' ? 1 : 0] : o.dataset.ar;
  });
  [...$('turnSel').options].forEach(o => { o.textContent = loc('turnPre') + loc(o.value); });
  document.querySelectorAll('#repPresets button').forEach(b => { b.textContent = b.dataset.n === '1' ? loc('repNone') : num(b.dataset.n); });
  document.querySelectorAll('#grpPresets button, #grpRepPresets button').forEach(b => { b.textContent = b.dataset.n === '0' ? '∞' : num(b.dataset.n); });
  setTajweed(document.body.classList.contains('tj'));
  setAwake(S.awake);
  showFs();
  setTurn(S.turn);
  showRep();
  setLbl();
  if (S.sel >= 0) $('ref').textContent = refText(S.ayahs[S.sel]);
  if (S.surahs) renderList();
}

// ---------- Start ----------
setAwake(S.awake);
setTheme(store.get('theme') || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'));
setFont(fs);
// Nothing chosen yet = Arabic, with no translation (the app's language follows this list).
$('trSel').value = store.get('tr') || 'none';
if (!$('trSel').value) $('trSel').value = 'none';
if (store.get('rec')) $('rec').value = store.get('rec');
if (!$('rec').value) $('rec').selectedIndex = 0;
setTajweed(store.get('tj') === '1');
setTurn(store.get('turn'));
applyLang();
loadPage(parseInt(store.get('lastPage')) || 1, { noAnim: true });

// ---------- Ask the assistant (typed box + voice share one endpoint) ----------
// On the website the assistant is at /api/ask. The iPhone app carries the site inside it
// (capacitor://localhost), so it has to call the website's server by its full address.
const ASK_URL = location.protocol.startsWith('http') ? '/api/ask' : 'https://www.laithissa.online/api/ask';

// Ask once before the first question is sent to Google Gemini (required by the App Store, fair on the web too).
function aiConsent() {
  if (store.get('aiOk') === '1') return Promise.resolve(true);
  return new Promise(done => {
    const bg = document.createElement('div');
    bg.style.cssText = 'position:fixed;inset:0;z-index:9999;background:rgba(0,0,0,.55);display:flex;align-items:center;justify-content:center;padding:16px';
    bg.innerHTML = `<div dir="rtl" style="max-width:420px;background:var(--page,#fff);color:var(--text,#222);border-radius:18px;padding:20px;font:16px/1.6 system-ui,sans-serif;box-shadow:0 8px 30px rgba(0,0,0,.4)">
      <b style="font-size:18px">المساعد الذكي</b>
      <p style="margin:10px 0">للإجابة، يُرسل سؤالك ورقم الصفحة والآية المختارة إلى خادمنا ثم إلى خدمة <b>Google Gemini</b> للذكاء الاصطناعي. لا تكتب معلومات شخصية. للبالغين ١٨ سنة فأكثر.</p>
      <p dir="ltr" style="margin:10px 0;font-size:14px;opacity:.85">To answer, your question, page and selected ayah are sent to our server and then to <b>Google Gemini</b> AI. Don't type personal information. Adults 18+ only.</p>
      <a href="privacy.html" target="_blank" style="font-size:14px">سياسة الخصوصية · Privacy policy</a>
      <div style="display:flex;gap:10px;margin-top:16px">
        <button data-ok style="flex:1;padding:12px;border:0;border-radius:999px;background:#3d7a55;color:#fff;font-size:16px">موافق · Agree</button>
        <button data-no style="flex:1;padding:12px;border:0;border-radius:999px;background:#8884;color:inherit;font-size:16px">لا · No</button>
      </div></div>`;
    const end = ok => { bg.remove(); if (ok) store.set('aiOk', '1'); done(ok); };
    bg.querySelector('[data-ok]').onclick = () => end(true);
    bg.querySelector('[data-no]').onclick = () => end(false);
    document.body.appendChild(bg);
  });
}

async function askServer(q, useAyah) {
  if (!await aiConsent()) throw new Error(loc('notSent'));
  const body = { question: q, state: { page: S.page, surah: S.ayahs[0] ? S.ayahs[0].surah.number : null } };
  if (useAyah && S.sel >= 0) { const a = S.ayahs[S.sel]; body.surah = a.surah.number; body.ayah = a.numberInSurah; }
  let r, d;
  try {
    r = await fetch(ASK_URL, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    d = await r.json();
  } catch (e) { throw new Error(loc('connErr')); }
  if (!r.ok) throw new Error(d.error || loc('err'));
  return d;
}

// The server only ever sends an action from a fixed, validated list. Anything else is ignored here too.
async function runAction(d) {
  const say = d.answer || '';
  switch (d.action) {
    case 'goto_surah': await loadPage(await surahPage(+d.value)); break;
    case 'goto_page': await loadPage(d.value); break;
    case 'next_page': await go(1); break;
    case 'prev_page': await go(-1); break;
    case 'tajweed': setTajweed(!!d.value); await loadPage(S.page, { noAnim: true }); break;
    case 'reciter': $('rec').value = d.value; store.set('rec', d.value); break;
    case 'translation': $('trSel').value = d.value; store.set('tr', d.value); applyLang(); if (S.sel >= 0) fill(S.sel); break;
    case 'theme': setTheme(d.value); break;
    case 'font': setFont(fs + (d.value === 'up' ? 0.2 : -0.2)); break;
    case 'play': if (S.audio && S.audio.paused) togglePlay(); else if (!S.audio) playFrom(S.sel >= 0 ? S.sel : 0); break;
    case 'stop': stopAudio(); break;
    default: break;            // "answer": nothing to do on the page
  }
  return say || loc('done');
}

async function askAI() {
  const i = S.sel; if (i < 0) return;
  const q = $('aq').value.trim(); if (!q) return;
  $('ab').disabled = true; $('ans').className = ''; $('ans').textContent = '…';
  try {
    const d = await askServer(q, true);
    const msg = await runAction(d);
    if (S.sel === i) $('ans').textContent = msg;
  } catch (e) {
    if (S.sel === i) { $('ans').className = 'err'; $('ans').textContent = e.message || loc('err'); }
  }
  $('ab').disabled = false;
}
$('ab').onclick = askAI;
$('aq').addEventListener('keydown', e => { if (e.key === 'Enter') askAI(); });

// ---------- Voice assistant ----------
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
let vlang = store.get('vlang') === 'en-US' ? 'en-US' : 'ar-SA';
let recog = null, listening = false;
const setMic = on => document.querySelectorAll('.mic').forEach(b => b.classList.toggle('on', on));
function showVoice(you, bot, isErr) {
  $('vyou').textContent = you || '';
  $('vbot').textContent = bot || '';
  $('vp').classList.toggle('err', !!isErr);
  $('vp').classList.add('show');
}
function speak(t) {
  if (!('speechSynthesis' in window) || !t) return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(t);
  u.lang = /[\u0600-\u06FF]/.test(t) ? 'ar-SA' : 'en-US';
  speechSynthesis.speak(u);
}
async function handleVoice(text) {
  showVoice(text, '…');
  try {
    const d = await askServer(text, S.sel >= 0);
    const msg = await runAction(d);
    showVoice(text, msg); speak(msg);
  } catch (e) { showVoice(text, e.message || loc('connErr'), true); }
}
function startVoice() {
  if (!SR) return showVoice('', loc('noSR'), true);
  if (listening) { try { recog.stop(); } catch (e) {} return; }
  if (S.audio && !S.audio.paused) { S.audio.pause(); $('play').textContent = '▶'; }   // so the recitation is not heard as speech
  if ('speechSynthesis' in window) speechSynthesis.cancel();
  recog = new SR();
  recog.lang = vlang; recog.interimResults = true; recog.continuous = false; recog.maxAlternatives = 1;
  let heard = '';
  recog.onstart = () => { listening = true; setMic(true); showVoice('', vlang === 'ar-SA' ? 'أستمع إليك…' : 'Listening…'); };
  recog.onresult = e => { heard = Array.from(e.results).map(r => r[0].transcript).join(' ').trim(); $('vyou').textContent = heard; };
  recog.onerror = e => {
    heard = '';
    const msg = e.error === 'not-allowed' || e.error === 'service-not-allowed' ? loc('micDenied')
      : e.error === 'no-speech' ? loc('noSpeech') : loc('listenErr');
    showVoice('', msg, true);
  };
  recog.onend = () => { listening = false; setMic(false); if (heard) handleVoice(heard); };
  try { recog.start(); } catch (e) { showVoice('', loc('micErr'), true); }
}
document.querySelectorAll('.mic').forEach(b => b.onclick = e => { e.stopPropagation(); startVoice(); });
$('vl').textContent = vlang === 'ar-SA' ? 'ع' : 'EN';
$('vl').onclick = () => { vlang = vlang === 'ar-SA' ? 'en-US' : 'ar-SA'; store.set('vlang', vlang); $('vl').textContent = vlang === 'ar-SA' ? 'ع' : 'EN'; };
$('vx').onclick = () => {
  $('vp').classList.remove('show');
  if ('speechSynthesis' in window) speechSynthesis.cancel();
  if (listening) { try { recog.stop(); } catch (e) {} }
};

// ---------- Offline / install ----------
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  // An iPhone home-screen app is usually resumed from memory, not reloaded, so it would keep
  // showing the old version. Look for a new version every time the app comes back on screen,
  // and reload once when it is installed (not while a recitation is playing).
  const hadWorker = !!navigator.serviceWorker.controller;
  let reloading = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!hadWorker || reloading || (S.audio && !S.audio.paused)) return;
    reloading = true;
    location.reload();
  });
  window.addEventListener('load', () => navigator.serviceWorker.register('/sw.js').then(reg => {
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') reg.update().catch(() => {});
    });
  }));
}
// Anonymous visit counting (Vercel Web Analytics: no cookies, no names, no tracking across sites).
// Only on the live website (and the Android app, which opens it) — never in the iPhone app's offline copy.
if (/(^|\.)laithissa\.online$/.test(location.hostname)) {
  window.va = window.va || function () { (window.vaq = window.vaq || []).push(arguments); };
  const va = document.createElement('script');
  va.defer = true; va.src = '/_vercel/insights/script.js';
  document.head.appendChild(va);
}
// Keep the chosen translation on the phone too (the Quran text and tafsir are saved when the app installs).
$('trSel').addEventListener('change', () => edition($('trSel').value).catch(() => {}));
if ($('trSel').value !== 'none') edition($('trSel').value).catch(() => {});

// ---------- Share the app ----------
// Opens the phone's share menu (WhatsApp, Messages...). Where there is none, the message is copied instead.
// Then a thank-you with the hadith «مَن دَلَّ على خيرٍ فله مثلُ أجرِ فاعلِه» and how many times this phone shared.
// The count stays on this phone only. No points: only Allah counts the reward.
const SHARE_WEB = 'https://www.laithissa.online';
const SHARE_IOS = 'https://apps.apple.com/app/id6833301011';
function shareThanks(copied) {
  const n = (parseInt(store.get('shares'), 10) || 0) + 1;
  store.set('shares', n);
  $('shareBox').dir = rtlLang() ? 'rtl' : 'ltr'; $('shareBox').lang = L;
  $('shMsg').textContent = (copied ? loc('shCopied') + ' ' : '') + loc('shCount', n);
  $('shareBox').hidden = false;
  $('shOk').focus();
}
$('shareBtn').onclick = async () => {
  const text = loc('shText') + '\n' + SHARE_WEB + '\n\n' + loc('shIos') + '\n' + SHARE_IOS +
    '\n\n«مَن دَلَّ على خيرٍ فله مثلُ أجرِ فاعلِه» (رواه مسلم)';
  if (navigator.share) {
    try { await navigator.share({ title: loc('title'), text }); shareThanks(false); return; }
    catch (e) { if (e && e.name === 'AbortError') return; }   // closed the menu: nothing shared
  }
  try { await navigator.clipboard.writeText(text); shareThanks(true); }
  catch (e) { shareThanks(false); $('shMsg').textContent = SHARE_WEB; }   // nothing worked: show the link to copy by hand
};
$('shOk').onclick = () => { $('shareBox').hidden = true; };
$('shareBox').onclick = e => { if (e.target === $('shareBox')) $('shareBox').hidden = true; };
document.addEventListener('keydown', e => { if (e.key === 'Escape' && !$('shareBox').hidden) $('shareBox').hidden = true; });

// ---------- Recitation check (تسميع) ----------
// The reader recites; the phone's own free speech recognition turns it into words, and each word is
// compared with the Mushaf words of the page, in order. Words heard right turn green; skipped or wrong
// words turn red and are listed at the end (tap one to hear the ayah). "Hide the words" (for memorising)
// hides the ayah until each word is recited. It hears WORDS only: it cannot judge tajweed (madd length,
// ghunnah...) or harakat, so it only reminds of the tajweed rule of the next word.
const RC_RULES = {   // tajweed class -> colour, [ar, en, fr, ur, tr]
  ham_wasl: ['#9a9a9a', ['همزة وصل: لا تُنطق عند الوصل', 'Hamzat al-wasl: silent when joined', 'Hamzat al-wasl : muette en liaison', 'ہمزۂ وصل: ملا کر پڑھیں تو نہیں پڑھا جاتا', 'Vasl hemzesi: geçişte okunmaz']],
  laam_shamsiyah: ['#9a9a9a', ['لام شمسية: لا تُنطق', 'Sun-letter lam: silent', 'Lam solaire : muet', 'لامِ شمسی: نہیں پڑھا جاتا', 'Şemsî lam: okunmaz']],
  slnt: ['#9a9a9a', ['حرف لا يُنطق', 'Silent letter', 'Lettre muette', 'یہ حرف نہیں پڑھا جاتا', 'Okunmayan harf']],
  madda_permissible: ['#f07c00', ['مد جائز: ٢ أو ٤ أو ٦ حركات', 'Permissible madd: 2, 4 or 6 counts', 'Madd permis : 2, 4 ou 6 temps', 'مدِ جائز: ۲، ۴ یا ۶ حرکات', 'Caiz med: 2, 4 veya 6 hareke']],
  madda_necessary: ['#8b0000', ['مد لازم: ٦ حركات', 'Necessary madd: 6 counts', 'Madd nécessaire : 6 temps', 'مدِ لازم: ۶ حرکات', 'Lazım med: 6 hareke']],
  madda_obligatory_mottasel: ['#e01e1e', ['مد واجب متصل: ٤ أو ٥ حركات', 'Connected madd: 4 or 5 counts', 'Madd attaché : 4 ou 5 temps', 'مدِ متصل: ۴ یا ۵ حرکات', 'Muttasıl med: 4 veya 5 hareke']],
  madda_obligatory_monfasel: ['#e01e1e', ['مد منفصل: ٤ أو ٥ حركات', 'Separated madd: 4 or 5 counts', 'Madd séparé : 4 ou 5 temps', 'مدِ منفصل: ۴ یا ۵ حرکات', 'Munfasıl med: 4 veya 5 hareke']],
  qalaqah: ['#1a96d4', ['قلقلة: اقلقل الحرف الساكن', 'Qalqalah: bounce the still letter', 'Qalqala : faire rebondir la lettre', 'قلقلہ: ساکن حرف کو جنبش دیں', 'Kalkale: sakin harfi titret']],
  ikhafa: ['#16a34a', ['إخفاء: غنة بمقدار حركتين', 'Ikhfa: hidden noon, ghunnah 2 counts', 'Ikhfa : noun cachée, ghunna 2 temps', 'اخفاء: غنہ دو حرکات', 'İhfa: gunne 2 hareke']],
  ikhafa_shafawi: ['#16a34a', ['إخفاء شفوي: غنة حركتان', 'Lip ikhfa: ghunnah 2 counts', 'Ikhfa labial : ghunna 2 temps', 'اخفاءِ شفوی: غنہ دو حرکات', 'İhfa-i şefevî: gunne 2 hareke']],
  iqlab: ['#16a34a', ['إقلاب: تُقلب النون ميمًا مع غنة', 'Iqlab: noon becomes meem, with ghunnah', 'Iqlab : la noun devient mim, avec ghunna', 'اقلاب: نون میم بن جاتا ہے، غنہ کے ساتھ', 'İklab: nun mim olur, gunneli']],
  idgham_ghunnah: ['#16a34a', ['إدغام بغنة: غنة حركتان', 'Idgham with ghunnah: 2 counts', 'Idgham avec ghunna : 2 temps', 'ادغام مع غنہ: دو حرکات', 'Gunneli idgam: 2 hareke']],
  idgham_wo_ghunnah: ['#9a9a9a', ['إدغام بلا غنة', 'Idgham without ghunnah', 'Idgham sans ghunna', 'ادغام بلا غنہ', 'Gunnesiz idgam']],
  idgham_shafawi: ['#16a34a', ['إدغام شفوي: ميم مع غنة', 'Lip idgham: meem with ghunnah', 'Idgham labial : mim avec ghunna', 'ادغامِ شفوی: میم غنہ کے ساتھ', 'İdgam-ı şefevî: gunneli mim']],
  idgham_mutajanisayn: ['#9a9a9a', ['إدغام متجانسين', 'Idgham of similar letters', 'Idgham de lettres proches', 'ادغامِ متجانسین', 'Mütecaniseyn idgamı']],
  idgham_mutaqaribayn: ['#9a9a9a', ['إدغام متقاربين', 'Idgham of close letters', 'Idgham de lettres voisines', 'ادغامِ متقاربین', 'Mütekaribeyn idgamı']],
  ghunnah: ['#16a34a', ['غنة: حركتان', 'Ghunnah: 2 counts', 'Ghunna : 2 temps', 'غنہ: دو حرکات', 'Gunne: 2 hareke']],
};
const R = { on: false, words: [], pos: 0, buf: [], flush: false, rec: null, started: false, unmatched: 0, ok: 0, mistakes: [], turning: false, shownAi: null };
const RC_MARK = /[ؐ-ًؚ-ٟۖ-ۭ࣓-ࣿـ​-‏⁠ۥۦ]/g;
// Hamza is written in many ways (شَيۡـٔٗا / شيئا, يَسۡـَٔلُ / يسأل), so the hamza on its own and on ي و is
// left out on both sides; the alif of واو الجماعة too (ءَامَنُواْ / آمنوا, جَآءُو / جاءوا).
const rcBase = w => w.replace(/[ٱأإآٲٳ]/g, 'ا').replace(/[ءئؤٕٔ]/g, '').replace(/[ىی]/g, 'ي')
  .replace(/ة/g, 'ه').replace(/وا$/, 'و');
// Mushaf spelling -> the spoken forms: صَلَوٰة -> صلاه, مَٰلِك -> مالك, عَلَىٰ -> علي (and علا),
// and with the small ي / و read (يُحۡيِۦ -> يحيي, دَاوُۥدَ -> داوود).
function rcForms(w) {
  const strip = s => rcBase(s.replace(/صۜ/g, 'س').replace(RC_MARK, '').replace(/ٰ|\s/g, ''));   // يَبۡصُۜطُ is read يبسط
  const f = [
    strip(w.replace(/[وىي]ٰ/g, 'ٰ').replace(/ٰ/g, 'ا')),
    strip(w.replace(/ٰ/g, '')),
    strip(w.replace(/ۦ/g, 'ي').replace(/ۥ/g, 'و').replace(/ٰ/g, '')),
  ].filter(Boolean);
  return [...new Set(f)];
}
const rcHeard = w => rcBase(w.replace(RC_MARK, '').replace(/ٰ/g, '').replace(/[^ء-يٱ-ۓ]/g, ''));
// Letters added or left out between two spellings (a changed letter counts 2). Mushaf and everyday
// spelling differ by added/missing letters (ٱلَّيۡلِ / الليل), never by a changed letter, so الرحيم and
// الرجيم or الرحمن stay different words. An added/missing ا ي و counts half: that is how the two
// spellings mostly differ (رَءَا / رأى, يُحۡيِ / يحيي).
const rcCost = c => 'ايو'.includes(c) ? 0.5 : 1;
function rcDist(a, b) {
  const d = [0];
  for (let j = 1; j <= b.length; j++) d[j] = d[j - 1] + rcCost(b[j - 1]);
  for (let i = 1; i <= a.length; i++) {
    let prev = d[0]; d[0] += rcCost(a[i - 1]);
    for (let j = 1; j <= b.length; j++) {
      const t = d[j];
      d[j] = Math.min(d[j] + rcCost(a[i - 1]), d[j - 1] + rcCost(b[j - 1]), prev + (a[i - 1] === b[j - 1] ? 0 : 2));
      prev = t;
    }
  }
  return d[b.length];
}
const rcGap = (h, w) => !h || !w ? 99 : Math.min(...w.forms.map(f => rcDist(h, f)));
// Same word? Short words must be exact (من / ما are different); longer ones may have one or two
// letters more or less. `exact` = no difference at all (used before the first word is matched).
function rcSame(h, w, exact) {
  const g = rcGap(h, w);
  if (exact) return g === 0;
  const n = Math.max(h ? h.length : 0, ...(w ? w.forms.map(f => f.length) : [0]));
  return g <= (n <= 2 ? 0 : n <= 4 ? 0.5 : n <= 7 ? 1 : 2);
}
// All the words of the page(s) on screen, in reading order, with the tajweed rules of each word.
async function rcBuild(startAyah) {
  const out = [];
  let off = 0;
  for (const d of S.pdata || []) {
    let tj = null;
    try { tj = await tajweed(d.p); } catch (e) { tj = null; }
    const base = d.ayahs[0].number;
    d.lines.forEach((ln, L) => {
      // The Bismillah line is read too, but it is not an ayah here: it is never counted as a mistake.
      if (ln[0] === 'b') { 'بِسۡمِ ٱللَّهِ ٱلرَّحۡمَٰنِ ٱلرَّحِيمِ'.split(' ').forEach(w => out.push({ w, ai: -1, opt: true, forms: rcForms(w), cls: [], st: '' })); return; }
      if (!Array.isArray(ln[0])) return;
      ln.forEach(([g, words]) => {
        if (!words) return;
        const ws = words.split(' ').reduce((acc, w) => {
          if (acc.length && /^[ۖ-ۭ]+$/.test(w)) acc[acc.length - 1] += ' ' + w; else acc.push(w);
          return acc;
        }, []);
        const tw = tj && tj[(L + 1) + ':' + g], same = tw && tw.length === ws.length;
        ws.forEach((w, j) => {
          const forms = rcForms(w);
          if (!forms.length) return;            // a sign, not a word (۞ at the start of a hizb quarter)
          out.push({
            w, ai: off + g - base, opt: false, forms, st: '',
            cls: same ? [...new Set([...tw[j].matchAll(/class="([a-z_-]+)"/g)].map(m => m[1]))].filter(c => RC_RULES[c]) : []
          });
        });
      });
    });
    off += d.ayahs.length;
  }
  R.words = out;
  let p = Math.max(0, out.findIndex(x => x.ai === startAyah));
  while (p > 0 && out[p - 1].opt) p--;          // start with the Bismillah when it is right before
  R.pos = p;
  R.unmatched = 0;
}
function rcRef(i) { const a = S.ayahs[i]; return a ? refText(a) : ''; }
function rcMiss(i) {
  const x = R.words[i];
  if (!x || x.opt || x.st) return;
  x.st = 'miss';
  const a = S.ayahs[x.ai];
  R.mistakes.push({ w: x.w, ref: rcRef(x.ai), page: S.page, num: a && a.number, x });
}
function rcOk(i) {
  const x = R.words[i];
  if (!x) return;
  if (x.st === 'miss') {
    // Corrected. With "wait until fixed" it turns orange and stays in the list to review at the end.
    if ($('rcStrict').checked) { x.st = 'fixed'; return; }
    R.mistakes = R.mistakes.filter(m => m.x !== x);
  }
  if (x.st !== 'ok' && x.st !== 'fixed' && !x.opt) R.ok++;
  x.st = 'ok';
}
// ---- On a mistake: a sound (and vibration), wait at the word, and help after 3 tries ----
const RC_TRIES = 3;
let rcAC = null;
function rcBeep() {
  if (!$('rcBeep').checked) return;
  try { if (navigator.vibrate) navigator.vibrate(150); } catch (e) {}
  try {
    rcAC = rcAC || new (window.AudioContext || window.webkitAudioContext)();
    const t = rcAC.currentTime;
    [[660, 0], [440, 0.17]].forEach(([f, d]) => {          // a soft two-note "try again"
      const o = rcAC.createOscillator(), g = rcAC.createGain();
      o.type = 'sine'; o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, t + d);
      g.gain.exponentialRampToValueAtTime(0.25, t + d + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + d + 0.16);
      o.connect(g); g.connect(rcAC.destination);
      o.start(t + d); o.stop(t + d + 0.18);
    });
  } catch (e) {}
}
const rcMsg = t => { $('rcMsg').textContent = t || ''; };
// The word due was not read right (wrong, skipped, or read past it). One try per 1.5 s, not one per word heard.
function rcWrong() {
  const now = Date.now();
  if (now - (R.lastWrong || 0) < 1500) return;
  R.lastWrong = now;
  const x = R.words[R.pos];
  rcMiss(R.pos);
  R.tries = (R.tries || 0) + 1;
  rcBeep();
  if (R.tries >= RC_TRIES) { rcHelp(); return; }
  rcMsg(loc('rcRetry', num(R.tries), num(RC_TRIES), $('rcHide').checked ? '' : x.w));
}
// After 3 tries: show the word, let the reciter read the ayah (not listening meanwhile, so the reciter is
// not taken for the reader), then go on from the next word, so nobody gets stuck on a word the phone
// keeps mishearing.
function rcHelp() {
  const W = R.words, x = W[R.pos];
  rcMsg(loc('rcHelpMsg', x.w));
  const rec = R.rec; R.rec = null;
  if (rec) { try { rec.abort(); } catch (e) {} }
  R.buf = []; R.flush = false;
  R.pos++; R.tries = 0; R.unmatched = 0;
  R.helping = true;
  rcShow();
  if (x.ai < 0) { R.helping = false; if (R.on) rcListen(true); return; }
  const token = {};
  R.helpAudio = token;
  rcPlayAyah(x.ai, token).then(() => {
    if (R.helpAudio !== token) return;
    R.helpAudio = null; R.helping = false;
    if (R.on && !R.rec) { rcMsg(''); rcListen(true); }
    rcShow();
    if (R.on && R.pos >= W.length) rcNextPage();
  });
}
// The iPhone does not let a normal player start without a tap, and after a mistake there is no tap.
// So the ayah is loaded and played through the sound channel opened at the 🎙 tap (the one the beep
// uses). That needs a server that allows it: everyayah.com, which has every reciter of the list.
const RC_EA = { 'ar.alafasy': 'Alafasy_128kbps', 'ar.husary': 'Husary_128kbps', 'ar.minshawi': 'Minshawy_Murattal_128kbps',
  'ar.abdulbasitmurattal': 'Abdul_Basit_Murattal_64kbps', 'ar.abdurrahmaansudais': 'Abdurrahmaan_As-Sudais_64kbps' };
function rcEaUrl(i) {
  const a = S.ayahs[i], opt = $('rec').options[$('rec').selectedIndex];
  const f = (opt && (opt.dataset.ea || RC_EA[opt.value])) || 'Alafasy_128kbps';
  const pad = n => String(n).padStart(3, '0');
  return `https://everyayah.com/data/${f}/${pad(a.surah.number)}${pad(a.numberInSurah)}.mp3`;
}
// Plays ayah i; resolves when it has ended (or was stopped). Falls back to a normal player.
function rcPlayAyah(i, token) {
  return new Promise(async resolve => {
    try {
      if (!rcAC) throw new Error('no sound channel');
      if (rcAC.state !== 'running') {
        await Promise.race([rcAC.resume(), new Promise(ok => setTimeout(ok, 1500))]);
        if (rcAC.state !== 'running') throw new Error('sound channel closed');
      }
      const data = await (await fetch(rcEaUrl(i))).arrayBuffer();
      const buf = await new Promise((ok, no) => rcAC.decodeAudioData(data, ok, no));
      if (R.helpAudio !== token) return resolve();
      const src = rcAC.createBufferSource();
      src.buffer = buf; src.connect(rcAC.destination);
      token.stop = () => { src.onended = null; try { src.stop(); } catch (e) {} resolve(); };
      src.onended = () => resolve();
      src.start();
    } catch (e) {
      if (R.helpAudio !== token) return resolve();
      const au = new Audio(ayahUrl(i));
      token.stop = () => { au.onended = au.onerror = null; au.pause(); resolve(); };
      au.onended = au.onerror = () => resolve();
      au.play().catch(() => resolve());
    }
  });
}
// One heard word (and the next one, to be sure before skipping words). Returns how many were used.
function rcStep(h, la) {
  const W = R.words;
  // "Wait until fixed": the reader must read the word due before going on (never for the Bismillah line).
  const strict = R.started && $('rcStrict').checked && R.pos < W.length && !W[R.pos].opt;
  // Until the first word is matched (the reader may say the isti'adha first), only the exact word due counts.
  // If they start a few words later, two exact words in a row show where; nothing before it is a mistake.
  for (let j = 0; j < (R.started ? 6 : 12) && R.pos + j < W.length; j++) {
    const w = W[R.pos + j], ex = !R.started;
    const one = rcSame(h, w, ex), two = !one && la && rcSame(h + la, w, ex);   // يَٰٓأَيُّهَا is heard as يا أيها
    if (!one && !two) continue;
    if (!R.started && j > 0) {
      if (!(la && (two || rcSame(la, W[R.pos + j + 1], true)))) continue;
      R.pos += j; j = 0;
    }
    // Skipping 2 or more words: only when the next heard word fits the word after it too.
    if (j >= 2 && !(la && (rcSame(la, W[R.pos + j + 1]) || two))) continue;
    if (strict && j > 0 && W.slice(R.pos, R.pos + j).some(x => !x.opt)) { rcWrong(); return two ? 2 : 1; }   // read past the word due
    for (let k = 0; k < j; k++) rcMiss(R.pos + k);
    if (W.slice(R.pos, R.pos + j).some(x => !x.opt)) rcBeep();
    rcOk(R.pos + j);
    R.pos += j + 1; R.unmatched = 0; R.started = true; R.tries = 0;
    if (strict) rcMsg('');
    return two ? 2 : 1;
  }
  // A word just read, said again (going back to repeat, or to correct a mistake): fine.
  // The closest-spelled word wins, so a red word read again correctly turns green.
  let best = -1;
  for (let j = 1; j <= 8 && R.pos - j >= 0; j++) {
    const w = W[R.pos - j];
    if (rcSame(h, w) && (best < 0 || rcGap(h, w) < rcGap(h, W[best]))) best = R.pos - j;
  }
  if (best >= 0) { if (W[best].st === 'miss' && !strict) rcOk(best); return 1; }
  // Before the first matching word (e.g. the isti'adha) nothing counts. After it, three words that fit
  // nothing mean the word due was not read right.
  // While already waiting at a word (a try was counted), every wrong word is the next try.
  if (R.started && ++R.unmatched >= (strict && R.tries > 0 ? 1 : 3)) {
    R.unmatched = 0;
    if (strict) { rcWrong(); return 1; }
    while (R.pos < W.length && W[R.pos].opt) R.pos++;
    rcMiss(R.pos); R.pos++;
    rcBeep();
  }
  return 1;
}
function rcRun() {
  if (R.turning) return;
  while (R.buf.length >= 2 || (R.flush && R.buf.length)) {
    if (R.pos >= R.words.length) break;
    R.buf.splice(0, rcStep(R.buf[0], R.buf[1]));
  }
  if (!R.buf.length) R.flush = false;
  rcShow();
  if (R.on && R.pos >= R.words.length && R.words.length) rcNextPage();
}
async function rcNextPage() {
  const nx = S.page + (S.spread ? 2 : 1);
  if (nx > 604) { rcStop(); return; }
  R.turning = true;                     // heard words wait in R.buf until the new page's words are ready
  const before = S.loadId;
  await loadPage(nx);
  if (S.loadId === before) R.turning = false;   // the page did not change (S.onPage was not called)
}
// The ayah being recited: highlighted on the page and shown word by word in the panel.
function rcShow() {
  const W = R.words, cur = W[Math.min(R.pos, W.length - 1)];
  if (!cur) return;
  const book = $('book');
  book.querySelectorAll('.ayah.cur').forEach(e => { if (+e.dataset.i !== cur.ai) e.classList.remove('cur'); });
  book.querySelectorAll(`.ayah[data-i="${cur.ai}"]`).forEach(e => e.classList.add('cur'));
  W.forEach(x => { if (x.st === 'miss' && x.ai >= 0) book.querySelectorAll(`.ayah[data-i="${x.ai}"]`).forEach(e => e.classList.add('rerr')); });
  // Hide mode (memorising): the page's ayahs stay hidden until they have been recited.
  document.body.classList.toggle('rcHide', R.on && $('rcHide').checked);
  const done = new Set(W.slice(0, R.pos).map(x => x.ai));
  done.delete(cur.ai);
  book.querySelectorAll('.ayah').forEach(e => e.classList.toggle('rdone', done.has(+e.dataset.i)));
  if (R.shownAi !== cur.ai) {
    R.shownAi = cur.ai;
    const el = book.querySelector(`.ayah[data-i="${cur.ai}"]`);
    if (el && S.turn === 'scroll') el.scrollIntoView({ block: 'center', behavior: 'smooth' });
  }
  const box = $('rcWords');
  box.innerHTML = W.map((x, i) => x.ai !== cur.ai ? '' :
    `<span class="${(x.st || 'td') + (i === R.pos && R.on ? ' nx' : '')}">${esc(x.w)}</span>`).join(' ');
  const nx = box.querySelector('.nx');
  if (nx) nx.scrollIntoView({ block: 'nearest' });
  $('rcStat').textContent = loc('rcCount', num(R.ok), num(R.mistakes.length));
  $('rcGo').textContent = loc(!R.on ? 'rcStart' : R.needTap ? 'rcResume' : 'rcStop');
  const next = R.on && W[R.pos];
  $('rcRule').innerHTML = next && next.cls.length
    ? next.cls.map(c => `<span><i style="background:${RC_RULES[c][0]}"></i>${esc(RC_RULES[c][1][LANGS.indexOf(L)] || RC_RULES[c][1][1])}</span>`).join('')
    : '';
}
function rcSummary() {
  const m = R.mistakes;
  $('rcSum').innerHTML = '';
  if (!R.ok && !m.length) return;
  const head = document.createElement('p');
  head.textContent = m.length ? loc('rcMissT') : loc('rcNone');
  $('rcSum').appendChild(head);
  m.forEach(x => {
    const b = document.createElement('button');
    b.className = 'rcM';
    b.innerHTML = `<b>${esc(x.w)}</b> <small>${esc(x.ref)}</small>`;
    b.onclick = async () => {        // hear that ayah from the reciter
      let i = S.ayahs.findIndex(a => a.number === x.num);
      if (i < 0) { await loadPage(x.page); i = S.ayahs.findIndex(a => a.number === x.num); }
      if (i >= 0) playFrom(i);
    };
    $('rcSum').appendChild(b);
  });
}
// iPhone (Safari) lets the microphone start only right at a tap. So it starts first thing in the tap, and
// when it cannot start again by itself (after a silence, or after the help recitation) the reader is asked
// to tap ▶ to go on. `again` = started without a tap.
function rcTapToGo() {
  R.needTap = true; R.rec = null;
  rcMsg(loc('rcTap'));
  rcShow();
}
function rcListen(again) {
  const rec = new SR();
  R.rec = rec;
  rec.lang = 'ar-SA'; rec.continuous = true; rec.interimResults = true; rec.maxAlternatives = 1;
  const used = [];
  rec.onresult = e => {
    if (R.helping || R.rec !== rec) return;      // the reciter is reading the ayah (help): not the reader
    let txt = '';
    for (let i = e.resultIndex; i < e.results.length; i++) {
      const r = e.results[i], t = r[0].transcript.trim(), ws = t.split(/\s+/).map(rcHeard).filter(Boolean);
      txt = t;
      if (used[i] === undefined) {
        used[i] = 0;
        // Some Android phones repeat everything said so far in each new result: skip what was used.
        const prev = i > 0 ? e.results[i - 1][0].transcript.trim() : '';
        if (prev && t.startsWith(prev)) used[i] = prev.split(/\s+/).map(rcHeard).filter(Boolean).length;
      }
      // The last word of an unfinished result may still change, so it waits.
      const stable = r.isFinal ? ws.length : Math.max(0, ws.length - 1);
      if (stable > used[i]) { R.buf.push(...ws.slice(used[i], stable)); used[i] = stable; }
      if (r.isFinal) R.flush = true;
    }
    $('rcHeard').textContent = txt;
    rcRun();
  };
  rec.onerror = e => {
    if (R.rec !== rec) return;
    if (e.error === 'not-allowed' || e.error === 'service-not-allowed') {
      if (again) rcTapToGo(); else { rcStop(); $('rcHeard').textContent = loc('micDenied'); }
    }
    else if (e.error === 'network') { rcStop(); $('rcHeard').textContent = loc('rcNet'); }
  };
  rec.onend = () => {                // the phone stops listening after a silence: listen again
    if (R.on && R.rec === rec) { R.flush = true; rcRun(); setTimeout(() => { if (R.on && R.rec === rec) rcListen(true); }, 200); }
  };
  try { rec.start(); } catch (e) { if (again) rcTapToGo(); else { rcStop(); $('rcHeard').textContent = loc('micErr'); } }
}
async function rcStart() {
  if (!SR) { $('recite').hidden = false; $('rcHeard').textContent = loc('noSR'); return; }
  stopAudio();
  if (listening) { try { recog.stop(); } catch (e) {} }
  if ('speechSynthesis' in window) speechSynthesis.cancel();
  const start = S.sel >= 0 ? S.sel : 0;
  if (typeof closeSheet === 'function') closeSheet();
  Object.assign(R, { on: true, buf: [], flush: false, started: false, ok: 0, mistakes: [], shownAi: null, tries: 0, lastWrong: 0, helping: false, needTap: false, words: [], pos: 0 });
  R.turning = true;                     // words heard wait until the page's words are ready
  rcListen(false);                      // first, while still in the tap (iPhone)
  if (!R.on) return;
  rcMsg('');
  // The sound must be allowed by this tap (iPhone): open it now, used later on a mistake.
  try { rcAC = rcAC || new (window.AudioContext || window.webkitAudioContext)(); rcAC.resume(); } catch (e) {}
  $('book').querySelectorAll('.ayah.rerr').forEach(e => e.classList.remove('rerr'));
  $('recite').hidden = false;
  $('rcSum').innerHTML = '';
  $('rcHeard').textContent = loc('rcListen');
  $('rcGo').textContent = loc('rcStop');
  $('reciteBtn').classList.add('on');
  await rcBuild(start);
  R.turning = false;
  rcShow();
  rcRun();
}
function rcStop() {
  if (!R.on) return;
  R.on = false;
  const rec = R.rec; R.rec = null;
  if (R.helpAudio) { const a = R.helpAudio; R.helpAudio = null; if (a.stop) a.stop(); }
  R.helping = false; rcMsg('');
  if (rec) { try { rec.abort(); } catch (e) {} }
  R.flush = true; rcRun();              // use the last words heard
  $('rcGo').textContent = loc('rcStart');
  $('reciteBtn').classList.remove('on');
  document.body.classList.remove('rcHide');
  $('rcHeard').textContent = '';
  rcShow();
  rcSummary();
}
function rcClose() {
  rcStop();
  $('recite').hidden = true;
  $('book').querySelectorAll('.ayah.rerr,.ayah.cur').forEach(e => e.classList.remove('rerr', 'cur'));
}
// A new page (turned by the reader, or at the end of the page): follow it from its first ayah.
S.onPage = () => {
  if (!R.on) return;
  R.shownAi = null; R.turning = true;
  rcBuild(0).then(() => { R.turning = false; rcShow(); rcRun(); });
};
$('reciteBtn').onclick = e => { e.stopPropagation(); setMenu(false); if (R.on) rcStop(); else rcStart(); };
$('rcGo').onclick = () => {
  if (R.on && R.needTap) { R.needTap = false; rcMsg(''); rcListen(false); rcShow(); return; }   // ▶ go on (iPhone)
  if (R.on) rcStop(); else rcStart();
};
$('rcX').onclick = rcClose;
$('rcHide').checked = store.get('rcHide') === '1';
// Sound and "wait until fixed" are on unless the reader turned them off.
$('rcBeep').checked = store.get('rcBeep') !== '0';
$('rcStrict').checked = store.get('rcStrict') !== '0';
$('rcBeep').onchange = () => store.set('rcBeep', $('rcBeep').checked ? '1' : '0');
$('rcStrict').onchange = () => { store.set('rcStrict', $('rcStrict').checked ? '1' : '0'); R.tries = 0; rcMsg(''); };
$('recite').classList.toggle('hide', $('rcHide').checked);
$('rcHide').onchange = () => { store.set('rcHide', $('rcHide').checked ? '1' : '0'); $('recite').classList.toggle('hide', $('rcHide').checked); rcShow(); };
