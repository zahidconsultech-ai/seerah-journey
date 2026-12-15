import dotenv from 'dotenv';
import mongoose from 'mongoose';
import connectDB from './config/db.js';
import User from './models/User.js';
import Chapter from './models/Chapter.js';
import MCQ from './models/MCQ.js';
import WeeklyWinner from './models/WeeklyWinner.js';

dotenv.config();

const CHAPTERS = [
  {
    order: 1,
    title: {
      en: 'Birth & Childhood',
      ur: 'ولادت باسعادت اور بچپن',
    },
    description: {
      en: 'The blessed birth in Makkah, nursing with Halimah Sa’diyyah, and early upbringing.',
      ur: 'مکہ مکرمہ میں ولادت باسعادت، حضرت حلیمہ سعدیہ کی رضاعت اور ابتدائی پرورش۔',
    },
    period: { en: '570 – 582 CE', ur: '۵۷۰ – ۵۸۲ عیسوی' },
    icon: 'Sun',
    xpReward: 100,
  },
  {
    order: 2,
    title: {
      en: 'Youth & Pre-Prophethood',
      ur: 'جوانی اور اعلانِ نبوت سے پہلے',
    },
    description: {
      en: 'Hilf al-Fudul, reputation as As-Sadiq Al-Amin, trade to Syria, and marriage to Khadijah (RA).',
      ur: 'حلف الفضول، الصادق الامین کا لقب، شام کا تجارتی سفر اور حضرت خدیجہؓ سے نکاح۔',
    },
    period: { en: '583 – 609 CE', ur: '۵۸۳ – ۶۰۹ عیسوی' },
    icon: 'ShieldCheck',
    xpReward: 120,
  },
  {
    order: 3,
    title: {
      en: 'Makkan Period & Dawah',
      ur: 'مکی دور اور دعوتِ اسلام',
    },
    description: {
      en: 'First revelation in Cave Hira, secret & public invitation, patience amidst trials, and Al-Isra wal-Miraj.',
      ur: 'غارِ حرا میں پہلی وحی، خفیہ و اعلانیہ دعوت، صبر و استقامت اور سفرِ معراج۔',
    },
    period: { en: '610 – 622 CE', ur: '۶۱۰ – ۶۲۲ عیسوی' },
    icon: 'Compass',
    xpReward: 140,
  },
  {
    order: 4,
    title: {
      en: 'Migration & State of Madinah',
      ur: 'ہجرت اور ریاستِ مدینہ کا قیام',
    },
    description: {
      en: 'Hijrah to Madinah, building Masjid an-Nabawi, Brotherhood (Muakhat), and the Charter of Madinah.',
      ur: 'ہجرتِ مدینہ، مسجدِ نبوی کی تعمیر، مواخاتِ مدینہ اور میثاقِ مدینہ کا تاریخی معاہدہ۔',
    },
    period: { en: '622 – 623 CE', ur: '۶۲۲ – ۶۲۳ عیسوی' },
    icon: 'Landmark',
    xpReward: 150,
  },
  {
    order: 5,
    title: {
      en: 'Major Battles / Ghazwat',
      ur: 'اہم غزوات',
    },
    description: {
      en: 'Lessons of discipline, courage, and mercy in Badr, Uhud, Khandaq (Trench), and Khaybar.',
      ur: 'غزوہ بدر، غزوہ احد، غزوہ خندق اور غزوہ خیبر میں نظم و ضبط، شجاعت اور رحمت کے اسباق۔',
    },
    period: { en: '624 – 628 CE', ur: '۶۲۴ – ۶۲۸ عیسوی' },
    icon: 'Sword',
    xpReward: 160,
  },
  {
    order: 6,
    title: {
      en: 'Treaty of Hudaybiyyah & Conquest of Makkah',
      ur: 'صلحِ حدیبیہ اور فتحِ مکہ',
    },
    description: {
      en: 'Strategic peace at Hudaybiyyah, bloodless Conquest of Makkah, and universal forgiveness.',
      ur: 'صلحِ حدیبیہ کی دور اندیشی، فتحِ مکہ اور عام معافی کا بے مثال اعلان۔',
    },
    period: { en: '628 – 630 CE', ur: '۶۲۸ – ۶۳۰ عیسوی' },
    icon: 'Flag',
    xpReward: 180,
  },
  {
    order: 7,
    title: {
      en: 'Letters to Kings & Rulers',
      ur: 'بادشاہوں اور امیروں کو خطوط',
    },
    description: {
      en: 'Diplomatic envoys sent to Rome (Heraclius), Persia (Khusrau), Abyssinia (Negus), and Egypt.',
      ur: 'قیصرِ روم، کسریٰ ایران، نجاشی حبشہ اور مقوقس مصر کے نام دعوتی و سفارتی خطوط۔',
    },
    period: { en: '628 – 630 CE', ur: '۶۲۸ – ۶۳۰ عیسوی' },
    icon: 'ScrollText',
    xpReward: 180,
  },
  {
    order: 8,
    title: {
      en: 'Islamic Governance, Decrees & Rights of Citizens',
      ur: 'اسلامی ریاست، فرامین اور حقوق العباد',
    },
    description: {
      en: 'Justice, minority protections, Farewell Sermon (Khutbah Hajjatul-Wada), and civic ethics.',
      ur: 'عدل و انصاف، اقلیتوں کے حقوق، خطبہ حجۃ الوداع اور شہری و اخلاقی فرامین۔',
    },
    period: { en: '630 – 632 CE', ur: '۶۳۰ – ۶۳۲ عیسوی' },
    icon: 'Scale',
    xpReward: 200,
  },
];

const getSampleMcqsByChapterOrder = () => ({
  1: [
    {
      question: {
        en: 'Who was the foster mother of Prophet Muhammad ﷺ from the Banu Sa’d tribe?',
        ur: 'بنو سعد کی کس خوش نصیب خاتون نے نبی کریم ﷺ کی رضاعت (دودھ پلانے) کی سعادت حاصل کی؟',
      },
      options: [
        { en: 'Sayyidah Halimah Sa’diyyah (RA)', ur: 'حضرت حلیمہ سعدیہؓ' },
        { en: 'Sayyidah Thuwaybah (RA)', ur: 'حضرت ثویبہؓ' },
        { en: 'Sayyidah Barakah / Umm Ayman (RA)', ur: 'حضرت امِ ایمنؓ' },
        { en: 'Sayyidah Fatimah bint Asad (RA)', ur: 'حضرت فاطمہ بنت اسدؓ' },
      ],
      correctIndex: 0,
      explanation: {
        en: 'Sayyidah Halimah Sa’diyyah (RA) cared for the young Prophet ﷺ in the pure desert air of Banu Sa’d, bringing great blessings to her household.',
        ur: 'حضرت حلیمہ سعدیہؓ نے بنو سعد کی پاکیزہ فضا میں آپ ﷺ کی پرورش کی، جس سے ان کے گھر میں بے شمار برکتیں نازل ہوئیں۔',
      },
      difficulty: 'easy',
    },
    {
      question: {
        en: 'After the passing of his grandfather Abdul Muttalib, who became the guardian of Prophet Muhammad ﷺ?',
        ur: 'دادا حضرت عبدالمطلب کے انتقال کے بعد نبی کریم ﷺ کی کفالت کس نے سنبھالی؟',
      },
      options: [
        { en: 'Abbas ibn Abdul Muttalib', ur: 'حضرت عباس بن عبدالمطلب' },
        { en: 'Abu Talib', ur: 'جناب ابو طالب' },
        { en: 'Hamzah ibn Abdul Muttalib', ur: 'حضرت حمزہ بن عبدالمطلب' },
        { en: 'Zubayr ibn Abdul Muttalib', ur: 'زبیر بن عبدالمطلب' },
      ],
      correctIndex: 1,
      explanation: {
        en: 'His loving uncle Abu Talib took him into his home at age 8 and protected him for over four decades.',
        ur: 'آٹھ سال کی عمر میں آپ ﷺ کے شفیق چچا ابو طالب نے آپ کی کفالت سنبھالی اور زندگی بھر آپ کا ساتھ دیا۔',
      },
      difficulty: 'easy',
    },
  ],
  2: [
    {
      question: {
        en: 'What was the noble alliance formed in Makkah to defend the oppressed that Prophet Muhammad ﷺ praised even after Prophethood?',
        ur: 'مکہ میں مظلوموں کی مدد کے لیے قائم ہونے والے کس معاہدے کو آپ ﷺ نے اعلانِ نبوت کے بعد بھی سراہا؟',
      },
      options: [
        { en: 'Hilf al-Fudul', ur: 'حلف الفضول' },
        { en: 'Bay’ah al-Aqabah', ur: 'بیعتِ عقبہ' },
        { en: 'Treaty of Hudaybiyyah', ur: 'صلحِ حدیبیہ' },
        { en: 'Charter of Madinah', ur: 'میثاقِ مدینہ' },
      ],
      correctIndex: 0,
      explanation: {
        en: 'Hilf al-Fudul pledged to stand with any oppressed person in Makkah; the Prophet ﷺ said he would accept an invitation to such a pact even in Islam.',
        ur: 'حلف الفضول مظلوموں کی حمایت کا معاہدہ تھا؛ آپ ﷺ نے فرمایا کہ اسلام کے بعد بھی مجھے ایسے معاہدے کی دعوت دی جائے تو میں قبول کروں گا۔',
      },
      difficulty: 'medium',
    },
    {
      question: {
        en: 'How did Prophet Muhammad ﷺ wisely resolve the dispute over placing the Black Stone (Hajar al-Aswad)?',
        ur: 'تعمیرِ کعبہ کے وقت حجرِ اسود کو نصب کرنے کا تنازعہ آپ ﷺ نے کس حکمت سے حل فرمایا؟',
      },
      options: [
        { en: 'By drawing lots among the elders', ur: 'سرداروں کے درمیان قرعہ اندازی کر کے' },
        { en: 'By placing it on a cloak held by all tribal chiefs', ur: 'چادر میں رکھ کر تمام قبائل کے سرداروں سے اٹھوا کر' },
        { en: 'By asking the eldest chief of Makkah to lift it', ur: 'مکہ کے سب سے بزرگ سردار سے اٹھوا کر' },
        { en: 'By delaying the placement until next year', ur: 'نصب کرنے کا عمل اگلے سال تک مؤخر کر کے' },
      ],
      correctIndex: 1,
      explanation: {
        en: 'He spread his cloak, placed the Black Stone on it, let every tribe hold an edge, and lifted it into position himself—preventing bloodshed.',
        ur: 'آپ ﷺ نے اپنی چادر بچھائی، ہر قبیلے کے سردار نے ایک کونا پکڑا اور پھر آپ ﷺ نے خود اسے نصب کر کے خونریزی روک دی۔',
      },
      difficulty: 'easy',
    },
  ],
  3: [
    {
      question: {
        en: 'In which cave did Angel Jibreel (AS) bring the very first revelation ("Iqra") to Prophet Muhammad ﷺ?',
        ur: 'حضرت جبرائیلؑ سب سے پہلی وحی ("اقرأ") لے کر نبی کریم ﷺ کے پاس کس غار میں تشریف لائے؟',
      },
      options: [
        { en: 'Cave of Thawr', ur: 'غارِ ثور' },
        { en: 'Cave of Hira', ur: 'غارِ حرا' },
        { en: 'Cave of Uhud', ur: 'غارِ احد' },
        { en: 'Cave of Quba', ur: 'غارِ قبا' },
      ],
      correctIndex: 1,
      explanation: {
        en: 'The first five verses of Surah Al-Alaq were revealed in Cave Hira on Jabal an-Noor during Ramadan.',
        ur: 'سورۃ العلق کی ابتدائی پانچ آیات رمضان المبارک میں جبلِ نور پر واقع غارِ حرا میں نازل ہوئیں۔',
      },
      difficulty: 'easy',
    },
    {
      question: {
        en: 'Whose house served as the first secret learning center for early Muslims in Makkah?',
        ur: 'مکہ میں ابتدائی مسلمانوں کی خفیہ تعلیم و تربیت کا مرکز کس صحابی کا گھر تھا؟',
      },
      options: [
        { en: 'Dar al-Arqam (House of Arqam RA)', ur: 'دارِ ارقم (حضرت ارقمؓ کا گھر)' },
        { en: 'House of Abu Bakr (RA)', ur: 'حضرت ابوبکرؓ کا گھر' },
        { en: 'House of Umar (RA)', ur: 'حضرت عمرؓ کا گھر' },
        { en: 'House of Uthman (RA)', ur: 'حضرت عثمانؓ کا گھر' },
      ],
      correctIndex: 0,
      explanation: {
        en: 'Dar al-Arqam near Mount Safa allowed early believers to learn the Qur’an and pray safely together.',
        ur: 'کوہِ صفا کے قریب دارِ ارقم میں ابتدائی مسلمان جمع ہو کر قرآن سیکھتے اور عبادت کرتے تھے۔',
      },
      difficulty: 'medium',
    },
  ],
  4: [
    {
      question: {
        en: 'Which mosque was the very first mosque built by Prophet Muhammad ﷺ upon reaching the outskirts of Madinah?',
        ur: 'ہجرتِ مدینہ کے موقع پر نبی کریم ﷺ نے سب سے پہلی مسجد کون سی تعمیر فرمائی؟',
      },
      options: [
        { en: 'Masjid al-Qiblatayn', ur: 'مسجد قبلتین' },
        { en: 'Masjid Quba', ur: 'مسجد قبا' },
        { en: 'Masjid al-Ghamamah', ur: 'مسجد غمامہ' },
        { en: 'Masjid al-Fath', ur: 'مسجد فتح' },
      ],
      correctIndex: 1,
      explanation: {
        en: 'Masjid Quba was founded in 1 AH on piety (Taqwa), and praying two rak’ahs there equals the reward of an Umrah.',
        ur: 'مسجد قبا یکم ہجری میں تقویٰ کی بنیاد پر تعمیر ہوئی، اس میں دو رکعت نماز کا ثواب عمرہ کے برابر ہے۔',
      },
      difficulty: 'easy',
    },
    {
      question: {
        en: 'What constitutional document established peaceful coexistence, justice, and mutual defense among Muslims and non-Muslims in Madinah?',
        ur: 'مدینہ منورہ میں مسلمانوں اور دیگر شہریوں کے درمیان امن، انصاف اور باہمی دفاع کا کون سا آئینی معاہدہ طے پایا؟',
      },
      options: [
        { en: 'Charter of Madinah (Mithaq al-Madinah)', ur: 'میثاقِ مدینہ' },
        { en: 'Pledge of Ridwan', ur: 'بیعتِ رضوان' },
        { en: 'Treaty of Najran', ur: 'معاہدہ نجران' },
        { en: 'Hilf al-Muttayyabin', ur: 'حلف المطیبین' },
      ],
      correctIndex: 0,
      explanation: {
        en: 'Mithaq al-Madinah is recognized as one of the earliest written constitutions, guaranteeing religious freedom and civic rights.',
        ur: 'میثاقِ مدینہ دنیا کے اولین تحریری دساتیر میں سے ہے جس نے مذہبی آزادی اور شہری حقوق کی ضمانت دی۔',
      },
      difficulty: 'medium',
    },
  ],
  5: [
    {
      question: {
        en: 'Which Companion suggested digging a defensive trench around Madinah in the Battle of Khandaq (5 AH)?',
        ur: 'غزوہ خندق (۵ ہجری) میں مدینہ کے گرد دفاعی خندق کھودنے کا مشورہ کس صحابیؓ نے دیا تھا؟',
      },
      options: [
        { en: 'Sa’d ibn Mu’adh (RA)', ur: 'حضرت سعد بن معاذؓ' },
        { en: 'Salman al-Farsi (RA)', ur: 'حضرت سلمان فارسیؓ' },
        { en: 'Khalid ibn al-Walid (RA)', ur: 'حضرت خالد بن ولیدؓ' },
        { en: 'Abu Ubaydah ibn al-Jarrah (RA)', ur: 'حضرت ابو عبیدہ بن جراحؓ' },
      ],
      correctIndex: 1,
      explanation: {
        en: 'Salman al-Farsi (RA) shared this defensive strategy, and the Prophet ﷺ personally labored alongside the Companions to dig it.',
        ur: 'حضرت سلمان فارسیؓ نے یہ دفاعی حکمتِ عملی پیش کی، اور آپ ﷺ نے خود صحابہؓ کے ساتھ مل کر خندق کھودی۔',
      },
      difficulty: 'easy',
    },
    {
      question: {
        en: 'In the Battle of Badr (2 AH), roughly how many Companions stood steadfast against an army of about 1,000?',
        ur: 'غزوہ بدر (۲ ہجری) میں تقریباً ایک ہزار کے لشکر کے مقابلے میں کتنے صحابہ کرامؓ شریک تھے؟',
      },
      options: [
        { en: '313 Companions', ur: '۳۱۳ صحابہ کرامؓ' },
        { en: '700 Companions', ur: '۷۰۰ صحابہ کرامؓ' },
        { en: '1,400 Companions', ur: '۱۴۰۰ صحابہ کرامؓ' },
        { en: '10,000 Companions', ur: '۱۰,۰۰۰ صحابہ کرامؓ' },
      ],
      correctIndex: 0,
      explanation: {
        en: 'Around 313 Muslims faced a much larger force and achieved a decisive victory through faith, discipline, and Divine help.',
        ur: 'تقریباً ۳۱۳ مسلمانوں نے ایمان، نظم و ضبط اور اللہ کی نصرت سے ایک بڑے لشکر پر عظیم فتح حاصل کی۔',
      },
      difficulty: 'easy',
    },
  ],
  6: [
    {
      question: {
        en: 'Why does the Qur’an describe the Treaty of Hudaybiyyah as "Fathan Mubeena" (a clear victory)?',
        ur: 'قرآنِ مجید نے صلحِ حدیبیہ کو "فتحِ مبین" (کھلی فتح) کیوں قرار دیا؟',
      },
      options: [
        { en: 'Because Makkah was captured that very day', ur: 'کیونکہ اسی دن مکہ فتح ہو گیا تھا' },
        { en: 'Because peace allowed Islam to spread rapidly across Arabia', ur: 'کیونکہ امن کی فضا میں اسلام تیزی سے پورے عرب میں پھیلا' },
        { en: 'Because a large war booty was won', ur: 'کیونکہ بہت سا مالِ غنیمت حاصل ہوا' },
        { en: 'Because the Romans signed a trade deal', ur: 'کیونکہ رومیوں نے تجارتی معاہدہ کیا تھا' },
      ],
      correctIndex: 1,
      explanation: {
        en: 'During the two years of peace after Hudaybiyyah, more people embraced Islam than in the previous 19 years combined.',
        ur: 'صلحِ حدیبیہ کے بعد دو سالہ امن کے دور میں اتنے لوگ مسلمان ہوئے جتنے پچھلے انیس سالوں میں نہیں ہوئے تھے۔',
      },
      difficulty: 'medium',
    },
    {
      question: {
        en: 'What did Prophet Muhammad ﷺ declare to the former enemies of Makkah on the day of its Conquest (8 AH)?',
        ur: 'فتحِ مکہ (۸ ہجری) کے دن نبی کریم ﷺ نے اہلِ مکہ کے لیے کیا تاریخی اعلان فرمایا؟',
      },
      options: [
        { en: 'Exile from Makkah for 10 years', ur: 'دس سال کے لیے مکہ بدر کرنے کا حکم' },
        { en: '"Go, for you are all free!" (General Amnesty)', ur: '"جاؤ، تم سب آزاد ہو!" (عام معافی کا اعلان)' },
        { en: 'Heavy taxation on every household', ur: 'ہر گھرانے پر بھاری ٹیکس کا نفاذ' },
        { en: 'Imprisonment of all tribal leaders', ur: 'تمام قبائلی سرداروں کی قید' },
      ],
      correctIndex: 1,
      explanation: {
        en: 'Despite 21 years of persecution, he forgave them completely—an unmatched example of mercy in human history.',
        ur: 'اکیس سال کے مظالم کے باوجود آپ ﷺ نے سب کو معاف فرما دیا—جو انسانی تاریخ میں رحمت کی بے مثال مثال ہے۔',
      },
      difficulty: 'easy',
    },
  ],
  7: [
    {
      question: {
        en: 'Which ruler respectfully received the Prophet’s ﷺ letter, treated the envoy kindly, and had earlier sheltered Muslim migrants?',
        ur: 'کس بادشاہ نے نبی کریم ﷺ کا خط نہایت احترام سے قبول کیا اور اس سے قبل مہاجر مسلمانوں کو پناہ بھی دی تھی؟',
      },
      options: [
        { en: 'Khusrau Parvez of Persia', ur: 'کسریٰ پرویز (شاہِ ایران)' },
        { en: 'Ashamah an-Najashi (Negus of Abyssinia)', ur: 'اصحمہ نجاشی (شاہِ حبشہ)' },
        { en: 'Governor of Busra', ur: 'بصرہ کا گورنر' },
        { en: 'Chosroes of Yemen', ur: 'یمن کا بادشاہ' },
      ],
      correctIndex: 1,
      explanation: {
        en: 'King Negus (Ashamah) of Abyssinia protected the Muslim refugees and accepted Islam with great humility.',
        ur: 'حبشہ کے بادشاہ نجاشی نے مہاجرین کو پناہ دی اور نہایت عاجزی کے ساتھ اسلام قبول کیا۔',
      },
      difficulty: 'medium',
    },
    {
      question: {
        en: 'What was written on the silver seal ring used by Prophet Muhammad ﷺ to stamp his letters to kings and rulers?',
        ur: 'بادشاہوں کو بھیجے جانے والے خطوط پر مہر لگانے کے لیے آپ ﷺ کی چاندی کی انگوٹھی پر کیا الفاظ کندہ تھے؟',
      },
      options: [
        { en: 'Muhammad Rasulullah (محمد رسول اللہ)', ur: 'محمد رسول اللہ' },
        { en: 'Bismillah ir-Rahman ir-Rahim', ur: 'بسم اللہ الرحمن الرحیم' },
        { en: 'Al-Mulk Lillah', ur: 'الملک للہ' },
        { en: 'Allahu Akbar', ur: 'اللہ اکبر' },
      ],
      correctIndex: 0,
      explanation: {
        en: 'The seal read "Muhammad Rasul Allah" arranged in three lines (Allah on top, Rasul in middle, Muhammad at bottom) out of humility.',
        ur: 'انگوٹھی پر تین سطروں میں "محمد رسول اللہ" کندہ تھا، جس میں عاجزی کے سبب لفظ "اللہ" سب سے اوپر تھا۔',
      },
      difficulty: 'medium',
    },
  ],
  8: [
    {
      question: {
        en: 'In the Farewell Sermon (Khutbah Hajjatul-Wada), what standard did Prophet Muhammad ﷺ declare as the only measure of superiority?',
        ur: 'خطبہ حجۃ الوداع میں نبی کریم ﷺ نے فضیلت و برتری کا واحد معیار کس چیز کو قرار دیا؟',
      },
      options: [
        { en: 'Wealth and noble lineage', ur: 'دولت اور اونچا نسب' },
        { en: 'Piety and righteous conduct (Taqwa)', ur: 'تقویٰ اور نیک عمل' },
        { en: 'Tribal size and power', ur: 'قبیلے کی طاقت اور تعداد' },
        { en: 'Language and region', ur: 'زبان اور علاقہ' },
      ],
      correctIndex: 1,
      explanation: {
        en: 'He proclaimed equality of all humanity: no Arab has superiority over a non-Arab except through Taqwa (piety and righteousness).',
        ur: 'آپ ﷺ نے انسانی مساوات کا اعلان فرمایا کہ کسی عربی کو عجمی پر کوئی فضیلت نہیں مگر تقویٰ اور نیکی کی بنیاد پر۔',
      },
      difficulty: 'easy',
    },
    {
      question: {
        en: 'How did the Islamic governance of Madinah safeguard the rights of non-Muslim citizens (Ahl al-Dhimmah)?',
        ur: 'ریاستِ مدینہ کے اسلامی نظام میں غیر مسلم شہریوں کے حقوق کا تحفظ کیسے کیا گیا؟',
      },
      options: [
        { en: 'Protection of their lives, property, and places of worship', ur: 'ان کی جان، مال اور عبادت گاہوں کے تحفظ کی ضمانت دے کر' },
        { en: 'Banning them from trade and commerce', ur: 'ان پر تجارت اور کاروبار کی پابندی لگا کر' },
        { en: 'Forcing them to abandon their languages', ur: 'انہیں اپنی زبان چھوڑنے پر مجبور کر کے' },
        { en: 'Denying them access to courts', ur: 'انہیں عدالتوں تک رسائی سے محروم رکھ کر' },
      ],
      correctIndex: 0,
      explanation: {
        en: 'The Prophet ﷺ strictly forbade oppression against peaceful non-Muslim citizens, declaring himself the advocate of any wronged covenant-holder on Judgment Day.',
        ur: 'آپ ﷺ نے پرامن غیر مسلم شہریوں پر کسی بھی ظلم سے سختی سے منع فرمایا اور ان کے جان و مال اور عبادت گاہوں کے تحفظ کی ضمانت دی۔',
      },
      difficulty: 'medium',
    },
  ],
});

const seedDatabase = async () => {
  try {
    await connectDB();

    console.log('Clearing existing seed collections...');
    await Promise.all([
      Chapter.deleteMany({}),
      MCQ.deleteMany({}),
      WeeklyWinner.deleteMany({}),
    ]);

    // Ensure Admin account exists
    let admin = await User.findOne({ username: 'admin' });
    if (!admin) {
      admin = await User.create({
        fullName: 'Seerah Academy Admin',
        username: 'admin',
        phoneNumber: '03000000000',
        password: process.env.ADMIN_PASSWORD || 'Admin@1234',
        ageGroup: '16-18',
        city: 'Lahore',
        schoolOrMadrasa: 'Seerah Academy HQ',
        preferredLanguage: 'en',
        avatar: 'boy',
        role: 'admin',
      });
      console.log('Created default Admin account -> username: admin | password: Admin@1234');
    } else {
      admin.role = 'admin';
      await admin.save();
      console.log('Admin account already exists -> username: admin');
    }

    // Create sample youth accounts if none exist
    const existingStudents = await User.countDocuments({ role: 'user' });
    let sampleTopStudent = null;
    if (existingStudents === 0) {
      const today = new Date().toISOString().slice(0, 10);
      const students = await User.create([
        {
          fullName: 'Zayd Ahmad',
          username: 'zayd_ahmad',
          phoneNumber: '03011112222',
          password: 'Student@123',
          ageGroup: '13-15',
          city: 'Lahore',
          schoolOrMadrasa: 'Al-Huda Youth Academy',
          preferredLanguage: 'en',
          avatar: 'boy',
          role: 'user',
          totalXP: 420,
          weeklyXP: 185,
          correctAnswers: 16,
          wrongAnswers: 2,
          streakDays: 5,
          lastActivityDate: new Date(),
          xpHistory: [{ date: today, xp: 185, correct: 7, wrong: 1 }],
        },
        {
          fullName: 'Ayesha Siddiqa',
          username: 'ayesha_s',
          phoneNumber: '03023334444',
          password: 'Student@123',
          ageGroup: '10-12',
          city: 'Karachi',
          schoolOrMadrasa: 'Madrasa Noor-ul-Ilm',
          preferredLanguage: 'ur',
          avatar: 'girl',
          role: 'user',
          totalXP: 390,
          weeklyXP: 160,
          correctAnswers: 14,
          wrongAnswers: 2,
          streakDays: 4,
          lastActivityDate: new Date(),
          xpHistory: [{ date: today, xp: 160, correct: 6, wrong: 1 }],
        },
        {
          fullName: 'Hamza Tariq',
          username: 'hamza_t',
          phoneNumber: '03035556666',
          password: 'Student@123',
          ageGroup: '16-18',
          city: 'Islamabad',
          schoolOrMadrasa: 'Beacon Islamic School',
          preferredLanguage: 'en',
          avatar: 'boy',
          role: 'user',
          totalXP: 310,
          weeklyXP: 120,
          correctAnswers: 12,
          wrongAnswers: 3,
          streakDays: 3,
          lastActivityDate: new Date(),
          xpHistory: [{ date: today, xp: 120, correct: 5, wrong: 1 }],
        },
      ]);
      sampleTopStudent = students[0];
      console.log('Created 3 demo student accounts (password: Student@123)');
    } else {
      sampleTopStudent = await User.findOne({ role: 'user' }).sort({ weeklyXP: -1 });
    }

    // Seed 8 Chapters
    const insertedChapters = await Chapter.insertMany(CHAPTERS);
    console.log(`Seeded ${insertedChapters.length} Seerah chapters.`);

    // Seed 16 Bilingual MCQs (2 per chapter)
    const sampleMap = getSampleMcqsByChapterOrder();
    const mcqDocs = [];

    for (const chapter of insertedChapters) {
      const items = sampleMap[chapter.order] || [];
      for (const item of items) {
        mcqDocs.push({
          chapterId: chapter._id,
          question: item.question,
          options: item.options,
          correctIndex: item.correctIndex,
          explanation: item.explanation,
          difficulty: item.difficulty,
          xpValue: item.difficulty === 'easy' ? 15 : 20,
          status: 'published',
          source: 'seed',
        });
      }
    }

    const insertedMcqs = await MCQ.insertMany(mcqDocs);
    console.log(`Seeded ${insertedMcqs.length} bilingual MCQs.`);

    // Seed 1 active Weekly Winner banner for immediate visual polish
    if (sampleTopStudent) {
      await WeeklyWinner.create({
        userId: sampleTopStudent._id,
        fullName: sampleTopStudent.fullName,
        username: sampleTopStudent.username,
        city: sampleTopStudent.city,
        ageGroup: sampleTopStudent.ageGroup,
        avatar: sampleTopStudent.avatar,
        weeklyXP: sampleTopStudent.weeklyXP,
        accuracy: 89,
        weekLabel: 'Current Featured Champion',
        announcedBy: admin._id,
        isActiveBanner: true,
      });
      console.log(`Seeded Weekly Winner Banner -> ${sampleTopStudent.fullName}`);
    }

    console.log('Database seeding complete!');
    await mongoose.connection.close();
    process.exit(0);
  } catch (err) {
    console.error('Seeding error:', err);
    process.exit(1);
  }
};

seedDatabase();
