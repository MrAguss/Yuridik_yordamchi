/**
 * LexPro — Interaktiv Huquqiy O'yinlar Markazi (100% Client-Side, Serverga yuksiz)
 * 1. Sudya Bo'l! (Kazuslar simulyatori)
 * 2. Qonuniy yoki Noqonuniy? (60 soniyalik Blits)
 * 3. Modda va Ma'no (Juftlikni top)
 * 4. Qonun Detektivi (Hujjatdagi xatoni top)
 */
(function () {
    "use strict";

    const STATS_KEY = "lexpro_games_stats_v1";

    const RANKS = [
        { min: 0, title: "Tinglovchi", icon: "🎓", color: "text-slate-300" },
        { min: 100, title: "Stajyor Yurist", icon: "📘", color: "text-sky-400" },
        { min: 300, title: "Advokat", icon: "⚖️", color: "text-emerald-400" },
        { min: 600, title: "Prokuror", icon: "🛡️", color: "text-amber-400" },
        { min: 1000, title: "Oliy Sudya", icon: "🏛️", color: "text-rose-400" }
    ];

    const CASES_DATA = [
        {
            id: "case-1",
            category: "Mehnat huquqi",
            title: "5 oylik sinov muddati nizosi",
            facts: "Fuqaro A. IT kompaniyaga dasturchi sifatida ishga kirdi. Ish beruvchi shartnomaga 5 oylik dastlabki sinov muddati yozdi va 4-oyda «sinovdan o‘tmadingiz» deb ishdan bo‘shatdi.",
            question: "Sudya sifatida qanday qaror chiqarasiz?",
            options: [
                "Ish beruvchi haq, chunki shartnomada 5 oy yozilgan",
                "Xodim haq: umumiy sinov muddati 3 oydan oshmasligi kerak (MK 129-modda)",
                "Sinov muddati faqat 6 oy bo‘lishi mumkin",
                "Dasturchilarga sinov muddati qo‘llanilmaydi"
            ],
            answer: 1,
            basis: "O‘zR Mehnat kodeksi 129-modda: Dastlabki sinov muddati umumiy qoida bo‘yicha 3 oydan oshib ketishi mumkin emas (rahbarlar va bosh buxgalterlar uchun 6 oygacha)."
        },
        {
            id: "case-2",
            category: "Iste’molchi huquqi",
            title: "Sifatli kiyimni almashtirish",
            facts: "Xaridor do‘kondan kurtka sotib oldi, lekin uyga kelib o‘lchami biroz noqulay ekanini ko‘rdi. 6 kundan so‘ng cheki va yorlig‘i bilan do‘konga qaytib keldi. Sotuvchi «sifatli tovar qaytarilmaydi» deb rad etdi.",
            question: "Qonun bo‘yicha kim haq?",
            options: [
                "Sotuvchi haq, sifatli tovar almashtirilmaydi",
                "Xaridor haq: 10 kun ichida shunga o‘xshash tovarga almashtirishga haqli",
                "Faqat 24 soat ichida almashtirish mumkin",
                "Xaridor faqat 50% pulini qaytarib oladi"
            ],
            answer: 1,
            basis: "«Iste’molchilarning huquqlarini himoya qilish to‘g‘risida»gi Qonun 18-modda: Maqbul sifatli nooziq-ovqat tovari 10 kun ichida (foydalanilmagan va cheki saqlangan bo‘lsa) almashtirilishi mumkin."
        },
        {
            id: "case-3",
            category: "Konstitutsiyaviy huquq",
            title: "Sud qarorisiz tintuv",
            facts: "Tergovchi gumonlanuvchining uyiga kelib, «tezkor vaziyat» degan bahona bilan sud qarorisiz uy ichini tintuv qilishni boshladi. Uy egasi bunga e’tiroz bildirdi.",
            question: "Tergovchining harakati qonuniymi?",
            options: [
                "Ha, tergovchi istagan paytda tintuv o‘tkaza oladi",
                "Ha, agar mahalla raisi guvoh bo‘lsa yetarli",
                "Yo‘q: uy-joyda tintuv faqat qonunga muvofiq va sud qaroriga asosan o‘tkaziladi",
                "Ha, faqat kunduz kuni ruxsat etiladi"
            ],
            answer: 2,
            basis: "O‘zR Konstitutsiyasi 31-modda: Uy-joy daxlsizdir. Uy-joyda tintuv o‘tkazishga faqat qonunga muvofiq va sudning qaroriga asosan yo‘l qo‘yiladi."
        },
        {
            id: "case-4",
            category: "Fuqarolik huquqi",
            title: "Qo‘lda yozilgan tilxat",
            facts: "Fuqaro B. tanishiga 15 mln so‘m qarz berdi va notariusga bormasdan oddiy oq qog‘ozga tilxat yozdirib oldi. Qarzdor «notarius tasdiqlamagan, bu qog‘oz o‘tmaydi» deb pulni bermayapti.",
            question: "Sud tilxatni dalil sifatida qabul qiladimi?",
            options: [
                "Yo‘q, notarius tasdiqlamagan tilxat haqiqiy emas",
                "Ha: oddiy yozma shakldagi tilxat qarz shartnomasi tuzilganini tasdiqlaydi",
                "Faqat bank o‘tkazmasi bo‘lsagina qabul qilinadi",
                "Tilxat faqat 1 mln so‘mgacha amal qiladi"
            ],
            answer: 1,
            basis: "O‘zR Fuqarolik kodeksi 733-modda: Qarz oluvchining tilxati qarz shartnomasi tuzilganligini va uning shartlarini tasdiqlovchi yozma dalil hisoblanadi."
        },
        {
            id: "case-5",
            category: "Ma’muriy huquq",
            title: "YPX kamerasi jarimasi muddati",
            facts: "Haydovchiga kamera orqali noto‘g‘ri jarima qarori keldi. Haydovchi qaror nusxasini olgan kundan 7 kun o‘tib sudga/organlarga shikoyat berdi. Xodim «3 kun o‘tib ketgan» deb qabul qilmoqchi emas.",
            question: "Shikoyat berish muddati o‘tganmi?",
            options: [
                "Ha, shikoyat muddati 3 kun",
                "Yo‘q: qaror nusxasi olingan kundan boshlab 10 kun ichida shikoyat berish mumkin",
                "Ha, kamera jarimalariga shikoyat qilib bo‘lmaydi",
                "Shikoyat muddati 24 soat"
            ],
            answer: 1,
            basis: "O‘zR Ma’muriy javobgarlik to‘g‘risidagi kodeks (MJtK) 315-modda: Qaror ustidan uning nusxasi olingan kundan e’tiboran 10 kun ichida shikoyat berilishi mumkin."
        },
        {
            id: "case-6",
            category: "Mehnat huquqi",
            title: "15 yoshli o‘smirni ishga olish",
            facts: "15 yoshli maktab o‘quvchisi yozgi ta’tilda ota-onasining yozma roziligi bilan o‘qishdan bo‘sh vaqtda yengil (kuryerlik/kitob do‘koni) ishiga kirmoqchi.",
            question: "Qonun bunga ruxsat beradimi?",
            options: [
                "Yo‘q, 18 yoshgacha ishlash qat’iyan taqiqlanadi",
                "Ha: ota-onasidan birining yozma roziligi bilan yengil ishlarga 15 yoshdan ruxsat etiladi",
                "Ha, hatto 12 yoshdan ham roziliksiz mumkin",
                "Faqat tungi smenada ishlash mumkin"
            ],
            answer: 1,
            basis: "O‘zR Mehnat kodeksi 118-modda: Umumiy yosh 16 yosh, biroq ota-onadan birining yozma roziligi bilan sog‘lig‘iga zarar yetkazmaydigan yengil ishlarga 15 yoshdan yo‘l qo‘yiladi."
        },
        {
            id: "case-7",
            category: "Konstitutsiyaviy huquq",
            title: "Qonundagi noaniqlik kimga ishlaydi?",
            facts: "Soliq to‘lovchi va soliq organi o‘rtasidagi nizoda qonun hujjatining bir bandi ikki xil talqin qilinmoqda. Soliq organi talqinni davlat byudjeti foydasiga hal qilmoqchi.",
            question: "Konstitutsiyaga ko‘ra noaniqlik kimning foydasiga hal qilinadi?",
            options: [
                "Har doim davlat organi foydasiga",
                "Inson (fuqaro/tadbirkor) foydasiga",
                "Katta soliq to‘lagan tomon foydasiga",
                "Qonun bekor qilinadi"
            ],
            answer: 1,
            basis: "O‘zR Konstitutsiyasi 20-modda: Inson bilan davlat organlarining o‘zaro munosabatlarida yuzaga keladigan qonunchilikdagi barcha ziddiyatlar va noaniqliklar inson foydasiga talqin etiladi."
        },
        {
            id: "case-8",
            category: "Oila huquqi",
            title: "Ikki farzand uchun aliment miqdori",
            facts: "Ajrashgan ota voyaga yetmagan 2 nafar farzandi uchun aliment to‘lashi kerak. Uning rasmiy oylik maoshi 6 mln so‘m. Ona «kamida 50% to‘lasin» deb talab qilmoqda.",
            question: "Oila kodeksiga ko‘ra 2 nafar bola uchun aliment ulushi qancha?",
            options: [
                "Daromadning 1/4 qismi (25%)",
                "Daromadning 1/3 qismi (33.3%)",
                "Daromadning 1/2 qismi (50%)",
                "Daromadning 75% qismi"
            ],
            answer: 1,
            basis: "O‘zR Oila kodeksi 99-modda: Aliment 1 bola uchun 1/4, 2 bola uchun 1/3, 3 va undan ortiq bola uchun daromadning 1/2 qismi miqdorida undiriladi."
        },
        {
            id: "case-9",
            category: "Mehnat huquqi",
            title: "O‘z xohishi bilan ishdan bo‘shash ogohlantirishi",
            facts: "Xodim boshqa ishga o‘tmoqchi bo‘lib, ish beruvchiga ariza berdi. Rahbar «3 oy ishlab bermasang bo‘shatmayman» deb arizani qabul qilmayapti.",
            question: "Xodim qonun bo‘yicha necha kun oldin ogohlantirishi shart?",
            options: [
                "3 oy oldin",
                "14 kalendar kun (2 hafta) oldin",
                "1 yil oldin",
                "Ogohlantirish shart emas, ertasi kuni ketadi"
            ],
            answer: 1,
            basis: "O‘zR Mehnat kodeksi 160-modda: Xodim nomuayyan muddatli mehnat shartnomasini 14 kalendar kun oldin yozma ravishda ogohlantirib bekor qilishga haqli."
        },
        {
            id: "case-10",
            category: "Jinoyat-protsessual huquq",
            title: "Ushlangan shaxsning advokat huquqi",
            facts: "Fuqaro gumonlanuvchi sifatida ushlandi. Tergovchi «advokat keyinroq, tergov tugagandan keyin keladi, hozir ko‘rsatma ber» deb talab qildi.",
            question: "Bu talab qonuniymi?",
            options: [
                "Ha, dastlabki so‘roq advokatsiz o‘tadi",
                "Yo‘q: shaxs ushlangan paytdan boshlab advokat yordamidan foydalanish huquqiga ega",
                "Advokat faqat sud jarayonida beriladi",
                "Faqat og‘ir jinoyatlardagina advokat mumkin"
            ],
            answer: 1,
            basis: "O‘zR Konstitutsiyasi 27 va 29-moddalar: Har bir shaxs ushlangan paytdan boshlab o‘z tanloviga ko‘ra advokat xizmatidan foydalanish va sukut saqlash huquqiga ega."
        },
        {
            id: "case-11",
            category: "Uy-joy huquqi",
            title: "Ijarachini qishda ko‘chaga chiqarish",
            facts: "Uy egasi yozma ijara shartnomasi muddati tugamagan bo‘lsa-da, «qarindoshim kelyapti, ertaga chiqib keting» deb ijarachining eshigini qulflab qo‘ydi.",
            question: "Uy egasining harakati qonunga muvofiqmi?",
            options: [
                "Ha, uy uning mulki, xohlagan payt chiqaradi",
                "Yo‘q: shartnoma muddati tugamasdan faqat shartnomada ko‘rsatilgan asoslar yoki sud tartibida chiqariladi",
                "Ha, agar og‘zaki 1 kun oldin aytsa bo‘ldi",
                "Ijarachi faqat yarim pulini to‘lasa qoladi"
            ],
            answer: 1,
            basis: "O‘zR Fuqarolik kodeksi 615-modda: Ijaraga beruvchi shartnomani muddatidan oldin faqat qonunda yoki shartnomada belgilangan asoslar bo‘yicha sud tartibida bekor qilishi mumkin."
        },
        {
            id: "case-12",
            category: "Ta’lim huquqi",
            title: "Talabani kontrakt uchun imtihonga kiritmaslik",
            facts: "Universitet talabasi to‘lov-kontraktning bir qismini kechiktirgani uchun dekanat uni yakuniy imtihonga kiritmaslik haqida og‘zaki buyruq berdi.",
            question: "Talaba qaysi huquqiy asosga tayanib himoyalanishi mumkin?",
            options: [
                "Hech qanday, dekanat haq",
                "Ta’lim to‘g‘risidagi qonun va shartnoma shartlari: yozma ogohlantirishsiz talaba huquqi cheklanmaydi",
                "Talaba faqat boshqa OTMga ko‘chishi kerak",
                "Imtihon faqat naqd pul to‘lansa olinadi"
            ],
            answer: 1,
            basis: "O‘zR Konstitutsiyasi 50-modda va «Ta’lim to‘g‘risida»gi Qonun: Ta’lim oluvchilarning huquqlari faqat qonun va shartnomada belgilangan tartibda ko‘rib chiqiladi."
        },
        {
            id: "case-13",
            category: "Ma’muriy huquq",
            title: "14 yoshli o‘smirga jarima",
            facts: "14 yoshli maktab o‘quvchisi jamoat joyida tartib buzdi. Inspektor uning o‘ziga nisbatan MJtK bo‘yicha jarima bayonnomasi rasmiylashtirdi.",
            question: "14 yoshli shaxs ma’muriy javobgarlikka tortiladimi?",
            options: [
                "Ha, 12 yoshdan tortiladi",
                "Yo‘q: ma’muriy javobgarlik 16 yoshdan boshlanadi (ota-onasi javobgar bo‘lishi mumkin)",
                "Ha, 14 yoshdan barcha moddalar bo‘yicha",
                "Faqat maktab direktori ruxsati bilan"
            ],
            answer: 1,
            basis: "MJtK 13-modda: Ma’muriy javobgarlikka huquqbuzarlik sodir etgan paytda 16 yoshga to‘lgan shaxslar tortiladilar. 16 yoshgacha bo‘lganlar uchun ota-onalar (MJtK 47-modda) javob beradi."
        },
        {
            id: "case-14",
            category: "Iste’molchi huquqi",
            title: "Yaroqlilik muddati o‘tgan mahsulot",
            facts: "Supermarketdan olingan sut mahsulotining muddati 3 kun oldin o‘tib ketgan ekan. Kassir «ochib bo‘libsiz, almashtirmaymiz» dedi.",
            question: "Iste’molchi nima talab qilishga haqli?",
            options: [
                "Hech narsa, ochilgan tovar qaytarilmaydi",
                "Sifatli tovarga almashtirish yoki pulini to‘liq qaytarish hamda zararni qoplashni",
                "Faqat 10% chegirma olishni",
                "Mahsulotni tashlab yuborishni"
            ],
            answer: 1,
            basis: "«Iste’molchilarning huquqlarini himoya qilish to‘g‘risida»gi Qonun 13–14-moddalar: Muddati o‘tgan tovarni sotish taqiqlanadi; iste’molchi pulini to‘liq qaytarib olishga haqli."
        },
        {
            id: "case-15",
            category: "Konstitutsiyaviy huquq",
            title: "Murojaatga javob berish muddati",
            facts: "Fuqaro hokimiyatga ariza topshirdi. Oradan 2 oy o‘tsa ham hech qanday javob kelmadi.",
            question: "Qonun bo‘yicha arizaga javob berishning umumiy muddati qancha?",
            options: [
                "15 kun (qo‘shimcha o‘rganish talab etilsa 1 oygacha)",
                "6 oy",
                "1 yil",
                "Javob berish majburiy emas"
            ],
            answer: 0,
            basis: "«Jismoniy va yuridik shaxslarning murojaatlari to‘g‘risida»gi Qonun 28-modda: Ariza va shikoyatlar 15 kun ichida, qo‘shimcha o‘rganish talab etilganda 1 oygacha muddatda ko‘rib chiqiladi."
        }
    ];

    const BLITZ_DATA = [
        { text: "O‘zbekistonda o‘lim jazosi taqiqlangan (Konstitutsiya 25-modda).", isTrue: true, note: "To‘g‘ri! Konstitutsiyaning 25-moddasiga ko‘ra O‘zbekistonda o‘lim jazosi taqiqlanadi." },
        { text: "YPX xodimi to‘xtatganda haydovchi avtomobildan tushishga majbur.", isTrue: false, note: "Noto‘g‘ri! Haydovchi mashinadan tushmasdan muloqot qilish huquqiga ega (ayrim maxsus holatlardan tashqari)." },
        { text: "Ma’muriy javobgarlikka tortish umumiy qoida bo‘yicha 16 yoshdan boshlanadi.", isTrue: true, note: "To‘g‘ri! MJtK 13-moddasiga ko‘ra 16 yoshga to‘lgan shaxslar ma’muriy javobgarlikka tortiladi." },
        { text: "Shaxs tergov xulosasi tuzilgan zahoti aybdor deb topiladi.", isTrue: false, note: "Noto‘g‘ri! Aybsizlik prezumpsiyasi (Konstitutsiya 28-modda): faqat sudning qonuniy kuchga kirgan hukmi bilan aybdor deb topiladi." },
        { text: "Xodim uchun haftalik normal ish vaqti 40 soatdan oshmasligi kerak.", isTrue: true, note: "To‘g‘ri! Mehnat kodeksi 181-moddasiga ko‘ra normal ish vaqti haftasiga 40 soatdan ortiq bo‘lishi mumkin emas." },
        { text: "Notarius tasdiqlamagan oddiy tilxat sudda umuman kuchga ega emas.", isTrue: false, note: "Noto‘g‘ri! Fuqarolik kodeksi 733-moddasiga ko‘ra oddiy tilxat ham yozma dalil hisoblanadi." },
        { text: "Har kim o‘ziga va yaqin qarindoshlariga qarshi guvohlik bermaslik huquqiga ega.", isTrue: true, note: "To‘g‘ri! O‘zR Konstitutsiyasi 28-moddasi bu huquqni kafolatlaydi." },
        { text: "O‘zbekiston Respublikasi 1992-yil 2-martda BMTga a’zo bo‘lgan.", isTrue: true, note: "To‘g‘ri! 1992-yil 2-mart kuni O‘zbekiston BMTga teng huquqli a’zo bo‘lgan." },
        { text: "Yangi tahrirdagi Konstitutsiya 2022-yil 8-dekabrda qabul qilingan.", isTrue: false, note: "Noto‘g‘ri! Yangi tahrirdagi Konstitutsiya 2023-yil 30-aprelda umumxalq referendumida qabul qilingan." },
        { text: "Davlat hokimiyatining birdan-bir manbai — xalqdir (7-modda).", isTrue: true, note: "To‘g‘ri! Konstitutsiyaning 7-moddasi shunday belgilaydi." },
        { text: "Nikoh yoshi erkaklar va ayollar uchun 17 yosh etib belgilangan.", isTrue: false, note: "Noto‘g‘ri! Oila kodeksi 15-moddasiga ko‘ra nikoh yoshi erkaklar va ayollar uchun 18 yosh." },
        { text: "Majburiy mehnatga faqat sud qarori yoki qonunda belgilangan alohida hollardagina yo‘l qo‘yiladi.", isTrue: true, note: "To‘g‘ri! Konstitutsiya 42-modda: majburiy mehnat taqiqlanadi (sud hukmi va favqulodda holatlar bundan mustasno)." },
        { text: "Iste’molchi cheksiz ham nuqsonli tovarni qaytarishga umuman haqli emas.", isTrue: false, note: "Noto‘g‘ri! Chek yo‘qolgan taqdirda ham guvohlar yoki boshqa dalillar bilan xaridni isbotlash mumkin." },
        { text: "Konstitutsiya mamlakatning butun hududida oliy yuridik kuchga ega.", isTrue: true, note: "To‘g‘ri! Konstitutsiya 15-moddasi oliy yuridik kuchni belgilaydi." },
        { text: "O‘zbekistonda shaxs sud qarorisiz 48 soatdan ortiq ushlab turilishi mumkin emas.", isTrue: true, note: "To‘g‘ri! Konstitutsiya 27-moddasiga ko‘ra sud qarorisiz 48 soatdan ortiq ushlab turish taqiqlanadi." },
        { text: "Ish beruvchi xodimning pasportini garov sifatida olib qo‘yishi mumkin.", isTrue: false, note: "Noto‘g‘ri! Fuqaroning pasportini noqonuniy olib qo‘yish MJtK 223-moddasiga ko‘ra javobgarlikka sabab bo‘ladi." },
        { text: "Yillik asosiy mehnat ta’tilining eng kam muddati 21 kalendar kunni tashkil etadi.", isTrue: true, note: "To‘g‘ri! Yangi Mehnat kodeksi 217-moddasiga ko‘ra yillik asosiy ta’til kamida 21 kalendar kun." },
        { text: "Mulk huquqi daxlsizdir va hech kim sud qarorisiz uy-joyidan mahrum etilmaydi.", isTrue: true, note: "To‘g‘ri! Konstitutsiya 41 va 47-moddalari mulk va uy-joy daxlsizligini kafolatlaydi." },
        { text: "Voyaga yetmagan 17 yoshli shaxs to‘liq muomala layoqatiga (18+) avtomatik ega bo‘ladi.", isTrue: false, note: "Noto‘g‘ri! To‘liq muomala layoqati 18 yoshdan (yoki nikoh/emansipatsiya holatlarida) vujudga keladi." },
        { text: "O‘zbekistonda senzuraga yo‘l qo‘yilmaydi (Konstitutsiya 81-modda).", isTrue: true, note: "To‘g‘ri! Ommaviy axborot vositalari erkindir va senzura taqiqlangan." },
        { text: "Barcha fuqarolar jinsi, irqi, millati va dinidan qat’i nazar qonun oldida tengdir.", isTrue: true, note: "To‘g‘ri! Konstitutsiya 19-modda tenglik prinsipini belgilaydi." },
        { text: "Fuqarolar davlat organlariga faqat advokat orqaligina ariza yozishlari mumkin.", isTrue: false, note: "Noto‘g‘ri! Konstitutsiya 40-modda: har kim bevosita o‘zi ham ariza va shikoyat bilan murojaat qilish huquqiga ega." },
        { text: "Jinoyat kodeksiga ko‘ra umumiy jinoiy javobgarlik yoshi 16 yosh (ayrim og‘ir jinoyatlarda 14 yosh).", isTrue: true, note: "To‘g‘ri! JK 17-moddasiga ko‘ra umumiy yosh 16, o‘ta og‘ir jinoyatlar uchun 14 yosh (qasddan odam o‘ldirish 13/14)." },
        { text: "Xodim tungi vaqtda (22:00–06:00) ishlasa, kamida 1.5 baravar haq to‘lanishi shart.", isTrue: true, note: "To‘g‘ri! Mehnat kodeksi 264-moddasiga ko‘ra tungi vaqtdagi ish kamida 1.5 baravar haq to‘lanadi." },
        { text: "Davlat tilini bilmaydigan shaxsga sudda tarjimon berilmaydi.", isTrue: false, note: "Noto‘g‘ri! Sudda ona tilida so‘zlash va bepul tarjimon xizmatidan foydalanish huquqi kafolatlangan." },
        { text: "Davlat byudjeti mablag‘lari hisobidan bepul umumiy o‘rta ta’lim olish kafolatlangan.", isTrue: true, note: "To‘g‘ri! Konstitutsiya 50-moddasi bepul umumiy o‘rta ta’limni kafolatlaydi." },
        { text: "18 yoshga to‘lgan har bir fuqaro saylash huquqiga ega.", isTrue: true, note: "To‘g‘ri! Konstitutsiya 128-modda: 18 yoshga to‘lgan fuqarolar saylash huquqiga ega." },
        { text: "Ishdan noqonuniy bo‘shatilgan xodim faqat 1 yildan keyingina sudga murojaat qila oladi.", isTrue: false, note: "Noto‘g‘ri! Ishga tiklash bo‘yicha sudga murojaat qilish muddati — buyruq nusxasi berilgan kundan 3 oy (MK 560-modda)." },
        { text: "O‘zbekiston Respublikasi Prezidenti 7 yil muddatga saylanadi.", isTrue: true, note: "To‘g‘ri! Yangi tahrirdagi Konstitutsiyaga ko‘ra Prezident 7 yil muddatga saylanadi." },
        { text: "Qonunda nazarda tutilmagan soliqlar mahalliy hokim qarori bilan joriy etilishi mumkin.", isTrue: false, note: "Noto‘g‘ri! Soliq va yig‘imlar faqat qonun bilan belgilanadi." },
        { text: "Atrof-muhitga yetkazilgan zarar uchun javobgarlik mavjud va har kim qulay atrof-muhitga haqli.", isTrue: true, note: "To‘g‘ri! Konstitutsiya 49-moddasi ekologik huquqlarni kafolatlaydi." },
        { text: "Shartnoma tuzishda tomonlarning erki va roziligi majburiy shart hisoblanadi.", isTrue: true, note: "To‘g‘ri! Fuqarolik kodeksi 354-modda: shartnoma tuzishda erkinlik prinsipi amal qiladi." }
    ];

    const MATCH_SETS = [
        [
            { id: "m1", left: "Konstitutsiya 7-modda", right: "Xalq — davlat hokimiyatining birdan-bir manbai" },
            { id: "m2", left: "Konstitutsiya 28-modda", right: "Aybsizlik prezumpsiyasi (sud hukmisiz aybsiz)" },
            { id: "m3", left: "Konstitutsiya 31-modda", right: "Uy-joy daxlsizligi va tintuvga sud qarori" },
            { id: "m4", left: "Mehnat kodeksi 181-modda", right: "Haftalik normal ish vaqti — 40 soatgacha" },
            { id: "m5", left: "MJtK 13-modda", right: "Ma’muriy javobgarlik yoshi — 16 yoshdan" }
        ],
        [
            { id: "m6", left: "Konstitutsiya 20-modda", right: "Qonundagi noaniqliklar inson foydasiga" },
            { id: "m7", left: "Konstitutsiya 25-modda", right: "Yashash huquqi va o‘lim jazosining taqiqlanishi" },
            { id: "m8", left: "Konstitutsiya 42-modda", right: "Munosib mehnat va majburiy mehnat taqiqi" },
            { id: "m9", left: "Oila kodeksi 15-modda", right: "Nikoh yoshi — 18 yosh" },
            { id: "m10", left: "Fuqarolik kodeksi 733-m.", right: "Tilxat qarz shartnomasining yozma dalili" }
        ],
        [
            { id: "m11", left: "Suverenitet", right: "Davlatning ichki va tashqi mustaqilligi" },
            { id: "m12", left: "Referendum", right: "Muhim masalalar bo‘yicha umumxalq ovoz berishi" },
            { id: "m13", left: "Pretenziya", right: "Sudgacha yuboriladigan rasmiy yozma talabnoma" },
            { id: "m14", left: "Aliment", right: "Voyaga yetmagan farzand ta’minoti uchun to‘lov" },
            { id: "m15", left: "Apellyatsiya", right: "Sud qarori ustidan yuqori sudga shikoyat" }
        ],
        [
            { id: "m16", left: "Konstitutsiya 1-modda", right: "Suveren, demokratik, huquqiy, ijtimoiy, dunyoviy davlat" },
            { id: "m17", left: "Konstitutsiya 11-modda", right: "Hokimiyatning qonun chiqaruvchi, ijro, sudga bo‘linishi" },
            { id: "m18", left: "Konstitutsiya 15-modda", right: "Konstitutsiyaning oliy yuridik kuchi" },
            { id: "m19", left: "Konstitutsiya 19-modda", right: "Barcha fuqarolarning qonun oldida tengligi" },
            { id: "m20", left: "Konstitutsiya 27-modda", right: "Sud qarorisiz 48 soatdan ortiq ushlab turmaslik" }
        ],
        [
            { id: "m21", left: "Mehnat kodeksi 129-m.", right: "Dastlabki sinov muddati — 3 oygacha" },
            { id: "m22", left: "Mehnat kodeksi 160-m.", right: "O‘z xohishi bilan bo‘shash — 14 kun ogohlantirish" },
            { id: "m23", left: "Mehnat kodeksi 217-m.", right: "Yillik asosiy ta’til — kamida 21 kalendar kun" },
            { id: "m24", left: "Mehnat kodeksi 264-m.", right: "Tungi ish uchun kamida 1.5 baravar haq" },
            { id: "m25", left: "Mehnat kodeksi 560-m.", right: "Noqonuniy bo‘shatilganda sud orqali ishga tiklash" }
        ],
        [
            { id: "m26", left: "Oila kodeksi 99-modda", right: "1 bola — 1/4, 2 bola — 1/3, 3+ bola — 1/2 aliment" },
            { id: "m27", left: "MJtK 315-modda", right: "Ma’muriy jarimaga 10 kun ichida shikoyat" },
            { id: "m28", left: "Iste’molchi qonuni 18-m.", right: "Sifatli tovarni 10 kun ichida almashtirish" },
            { id: "m29", left: "Murojaatlar qonuni 28-m.", right: "Arizaga 15 kun (1 oygacha) javob berish" },
            { id: "m30", left: "JK 17-modda", right: "Umumiy jinoiy javobgarlik yoshi — 16 yosh" }
        ],
        [
            { id: "m31", left: "Kvorum", right: "Majlis qaror qabul qilishi uchun yetarli a’zolar soni" },
            { id: "m32", left: "Veto", right: "Qonun kuchga kirishini to‘xtatish/rad etish huquqi" },
            { id: "m33", left: "Amnistiya", right: "Ayrim toifadagi mahkumlarni jazodan ozod qilish" },
            { id: "m34", left: "Kassatsiya", right: "Qonuniy kuchga kirgan sud qarori ustidan shikoyat" },
            { id: "m35", left: "Sanksiya", right: "Huquqbuzarlik uchun belgilangan jazo chorasi" }
        ]
    ];

    const DETECTIVE_DATA = [
        {
            id: "det-1",
            title: "Mehnat shartnomasi loyihasidan parcha",
            instruction: "Qonunga ZID (noqonuniy) bandni topib bosing:",
            clauses: [
                { text: "1. Xodim dasturchi lavozimiga 16 yoshdan katta fuqaro sifatida qabul qilinadi.", isIllegal: false },
                { text: "2. Xodimning normal ish vaqti haftasiga 40 soatni tashkil etadi.", isIllegal: false },
                { text: "3. Xodim kasal bo‘lib qolsa yoki kechiksa, pasporti olib qo‘yiladi va 1 yil tekin ishlaydi.", isIllegal: true },
                { text: "4. Ish haqi har oyda kamida ikki marta to‘lab boriladi.", isIllegal: false }
            ],
            explanation: "3-band qonunga zid! Pasportni olib qo‘yish (MJtK 223-modda) va majburiy/tekin mehnat (Konstitutsiya 42-modda) qat’iyan taqiqlanadi."
        },
        {
            id: "det-2",
            title: "Ijara shartnomasidan parcha",
            instruction: "Qonunga ZID bandni topib bosing:",
            clauses: [
                { text: "1. Ijaraga oluvchi oylik to‘lovni har oyning 5-sanasigacha to‘laydi.", isIllegal: false },
                { text: "2. Uy egasi istagan vaqtda ogohlantirishsiz va sud qarorisiz ijarachining narsalarini ko‘chaga uloqtirib chiqarib yuborishga haqli.", isIllegal: true },
                { text: "3. Kommunal to‘lovlar hisoblagich ko‘rsatkichiga qarab to‘lanadi.", isIllegal: false },
                { text: "4. Shartnoma muddati 1 yil etib belgilanadi.", isIllegal: false }
            ],
            explanation: "2-band noqonuniy! O‘zboshimchalik bilan uy-joydan chiqarish mumkin emas — nizolar sud tartibida hal qilinadi (Uy-joy kodeksi va Konstitutsiya 31-modda)."
        },
        {
            id: "det-3",
            title: "Do‘kon ichki qoidalaridan parcha",
            instruction: "Iste’molchi huquqini buzadigan bandni toping:",
            clauses: [
                { text: "1. Do‘kon har kuni soat 09:00 dan 21:00 gacha ishlaydi.", isIllegal: false },
                { text: "2. Barcha tovarlar narxi so‘mda aniq ko‘rsatilgan.", isIllegal: false },
                { text: "3. Sotib olingan nuqsonli texnika ham hech qanday holatda qaytarilmaydi va almashtirilmaydi.", isIllegal: true },
                { text: "4. Naqd va bank kartasi orqali to‘lovlar qabul qilinadi.", isIllegal: false }
            ],
            explanation: "3-band noqonuniy! «Iste’molchilarning huquqlarini himoya qilish to‘g‘risida»gi Qonun 13-moddasiga ko‘ra nuqsonli tovar almashtirilishi, ta’mirlanishi yoki puli qaytarilishi shart."
        },
        {
            id: "det-4",
            title: "Kredit shartnomasi eslatmasi",
            instruction: "Qonunga ZID bandni topib bosing:",
            clauses: [
                { text: "1. Qarz oluvchi pasport nusxasini taqdim etadi.", isIllegal: false },
                { text: "2. To‘lov kechiksa, bank qarzdorning barcha qarindoshlaridan majburan pul undiradi, hatto ular kafil bo‘lmasa ham.", isIllegal: true },
                { text: "3. Kredit muddatidan oldin so‘ndirilishi mumkin.", isIllegal: false },
                { text: "4. Foiz stavkasi shartnomada aniq ko‘rsatiladi.", isIllegal: false }
            ],
            explanation: "2-band qonunga zid! Kafil bo‘lmagan qarindoshlar boshqa shaxsning krediti uchun javobgar emas (Fuqarolik kodeksi)."
        },
        {
            id: "det-5",
            title: "Mehnat ta’tili to‘g‘risidagi buyruq",
            instruction: "Qonunga ZID bandni toping:",
            clauses: [
                { text: "1. Xodimga 6 oy ishlagandan so‘ng yillik mehnat ta’tili beriladi.", isIllegal: false },
                { text: "2. Xodimning yillik asosiy mehnat ta’tili muddati atigi 7 kalendar kun etib belgilansin.", isIllegal: true },
                { text: "3. Ta’til puli ta’til boshlanishidan oldin to‘lanadi.", isIllegal: false },
                { text: "4. Ta’til davrida xodimning ish o‘rni saqlanadi.", isIllegal: false }
            ],
            explanation: "2-band noqonuniy! Mehnat kodeksi 217-moddasiga ko‘ra yillik asosiy ta’til kamida 21 kalendar kun bo‘lishi shart."
        },
        {
            id: "det-6",
            title: "Ma’muriy bayonnoma matni",
            instruction: "Protsessual qoidabuzarlikni toping:",
            clauses: [
                { text: "1. Huquqbuzarlik sodir etilgan sana va joy aniq ko‘rsatildi.", isIllegal: false },
                { text: "2. Haydovchiga huquqlari tushuntirildi.", isIllegal: false },
                { text: "3. Haydovchi «noroziman» deb yozishga haqli emas, bayonnomaga faqat tasdiq imzosi qo‘yiladi.", isIllegal: true },
                { text: "4. Bayonnoma nusxasi fuqaroga topshirildi.", isIllegal: false }
            ],
            explanation: "3-band noqonuniy! Fuqaro bayonnomaga o‘z e’tirozini («Noroziman») yozish va tushuntirish berish huquqiga ega (MJtK 281-modda)."
        },
        {
            id: "det-7",
            title: "Kafolat taloni shartlari",
            instruction: "Iste’molchi huquqiga ZID bandni toping:",
            clauses: [
                { text: "1. Telefon uchun 1 yil rasmiy kafolat beriladi.", isIllegal: false },
                { text: "2. Zavod nuqsoni chiqsa, servis markazi bepul ta’mirlaydi.", isIllegal: false },
                { text: "3. Agar zavod nuqsoni chiqsa ham, ta’mirlash xarajati to‘liq xaridor hisobidan qoplanadi.", isIllegal: true },
                { text: "4. Kafolat muddati xarid kunidan boshlanadi.", isIllegal: false }
            ],
            explanation: "3-band qonunga zid! Kafolat muddati ichidagi zavod nuqsonlari sotuvchi/ishlab chiqaruvchi hisobidan bepul bartaraf etiladi."
        },
        {
            id: "det-8",
            title: "Xususiy maktab shartnomasi",
            instruction: "Qonunga ZID bandni toping:",
            clauses: [
                { text: "1. O‘quvchi tasdiqlangan o‘quv dasturi bo‘yicha tahsil oladi.", isIllegal: false },
                { text: "2. Maktab hududida xavfsizlik ta’minlanadi.", isIllegal: false },
                { text: "3. O‘quvchi darsga 5 daqiqa kechiksa, maktab ota-onasidan shaxsiy avtomobilini musodara qiladi.", isIllegal: true },
                { text: "4. Ota-ona farzandining davomatini kuzatib borishi mumkin.", isIllegal: false }
            ],
            explanation: "3-band mutlaqo noqonuniy! Mulkni musodara qilish faqat sud qarori bilan amalga oshiriladi (Konstitutsiya 41-modda)."
        },
        {
            id: "det-9",
            title: "Qarz tilxati matni",
            instruction: "Qonunga ZID talabni toping:",
            clauses: [
                { text: "1. Men, Alimov Sardor, 10 000 000 so‘m qarz oldim.", isIllegal: false },
                { text: "2. Qarzni 2026-yil 1-oktabrgacha qaytarish majburiyatini olaman.", isIllegal: false },
                { text: "3. Agar vaqtida qaytarmasam, qarz beruvchi meni 3 oyga yerto‘laga qamab qo‘yishga haqli.", isIllegal: true },
                { text: "4. Tilxat ikki nusxada tuzilib imzolandi.", isIllegal: false }
            ],
            explanation: "3-band jinoyat! Hech kim boshqa shaxsni o‘zboshimchalik bilan ozodlikdan mahrum qila olmaydi (JK 138-modda, Konstitutsiya 27-modda)."
        },
        {
            id: "det-10",
            title: "Ishga qabul qilish e’loni",
            instruction: "Konstitutsiya va Mehnat kodeksiga ZID bandni toping:",
            clauses: [
                { text: "1. Bosh hisobchi lavozimiga oliy ma’lumotli mutaxassis kerak.", isIllegal: false },
                { text: "2. Ish tajribasi kamida 2 yil bo‘lishi maqsadga muvofiq.", isIllegal: false },
                { text: "3. Faqat ma’lum bir viloyatda tug‘ilgan yoki muayyan millat vakillari qabul qilinadi.", isIllegal: true },
                { text: "4. Oylik maosh suhbat natijasiga ko‘ra belgilanadi.", isIllegal: false }
            ],
            explanation: "3-band noqonuniy! Mehnat sohasida kamsitish (millati, tug‘ilgan joyi, jinsi bo‘yicha) qat’iyan taqiqlanadi (Konstitutsiya 19-modda, MK 4-modda)."
        }
    ];

    function esc(str) {
        return String(str ?? "")
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#39;");
    }

    function getStats() {
        try {
            const raw = localStorage.getItem(STATS_KEY);
            const parsed = raw ? JSON.parse(raw) : {};
            return {
                xp: Number(parsed.xp) || 0,
                gamesPlayed: Number(parsed.gamesPlayed) || 0,
                bestStreak: Number(parsed.bestStreak) || 0,
                casesSolved: Number(parsed.casesSolved) || 0
            };
        } catch {
            return { xp: 0, gamesPlayed: 0, bestStreak: 0, casesSolved: 0 };
        }
    }

    function saveStats(st) {
        try {
            localStorage.setItem(STATS_KEY, JSON.stringify(st));
            if (window.FirebaseSync) window.FirebaseSync.scheduleSync();
        } catch {}
    }

    function getRank(xp) {
        let current = RANKS[0];
        for (const r of RANKS) {
            if (xp >= r.min) current = r;
        }
        return current;
    }

    function addXP(amount, extra = {}) {
        const st = getStats();
        st.xp += Math.max(0, Number(amount) || 0);
        if (extra.gameCompleted) st.gamesPlayed += 1;
        if (extra.caseSolved) st.casesSolved += 1;
        if (extra.streak && extra.streak > st.bestStreak) st.bestStreak = extra.streak;
        saveStats(st);
        return st;
    }

    let activeTimer = null;
    function stopAllTimers() {
        if (activeTimer) {
            clearInterval(activeTimer);
            activeTimer = null;
        }
    }

    function getModal() {
        return document.getElementById("lexpro-quiz-modal");
    }

    function getNextRank(xp) {
        for (const r of RANKS) {
            if (xp < r.min) return r;
        }
        return null;
    }

    function renderModeHeader(activeMode) {
        const st = getStats();
        const rank = getRank(st.xp);
        const nextRank = getNextRank(st.xp);
        const prevMin = rank.min;
        const pct = nextRank
            ? Math.min(100, Math.max(4, Math.round(((st.xp - prevMin) / (nextRank.min - prevMin)) * 100)))
            : 100;
        const nextLabel = nextRank ? `${nextRank.title} (${nextRank.min} XP)` : "Maksimal unvon!";

        return `
            <div class="space-y-2.5 border-b border-slate-800 pb-3.5">
                <div class="flex items-center justify-between gap-2">
                    <div class="flex items-center gap-2.5">
                        <div class="w-10 h-10 rounded-2xl bg-slate-800 border border-slate-700 flex items-center justify-center text-xl shadow-inner">${rank.icon}</div>
                        <div>
                            <div class="text-xs font-extrabold ${rank.color}">${rank.title} • ${st.xp} XP</div>
                            <div class="text-[11px] text-slate-400">O‘yinlar: ${st.gamesPlayed} | Kazuslar: ${st.casesSolved} | Rekord: ${st.bestStreak}x</div>
                        </div>
                    </div>
                    <button onclick="closeQuizModal()" class="w-8 h-8 rounded-xl bg-slate-800 hover:bg-rose-500/20 text-slate-300 font-bold text-xs transition">✕</button>
                </div>
                <div class="space-y-1">
                    <div class="flex justify-between text-[10px] text-slate-400 font-semibold">
                        <span>Daraja taraqqiyoti</span>
                        <span>Keyingi: ${nextLabel}</span>
                    </div>
                    <div class="w-full h-1.5 rounded-full bg-slate-800 overflow-hidden">
                        <div class="h-full bg-gradient-to-r from-emerald-400 to-amber-400 transition-all duration-500" style="width:${pct}%"></div>
                    </div>
                </div>
            </div>
            <div class="grid grid-cols-2 gap-2 bg-slate-950/80 p-1.5 rounded-2xl border border-slate-800">
                <button type="button" onclick="LegalGames.switchToQuiz()" class="py-2.5 rounded-xl text-xs font-extrabold transition ${activeMode === "quiz" ? "bg-emerald-500 text-slate-950 shadow-lg" : "text-slate-300 hover:text-white"}">📝 Klassik Test</button>
                <button type="button" onclick="LegalGames.renderHub()" class="py-2.5 rounded-xl text-xs font-extrabold transition ${activeMode === "games" ? "bg-amber-400 text-slate-950 shadow-lg" : "text-slate-300 hover:text-white"}">🎮 Huquqiy O‘yinlar</button>
            </div>
        `;
    }

    function renderHub() {
        stopAllTimers();
        if (typeof clearQuizTimers === "function") clearQuizTimers();
        const modal = getModal();
        if (!modal) return;

        modal.innerHTML = `
            <div class="w-full max-w-xl rounded-3xl bg-gradient-to-b from-slate-900 to-slate-950 border border-amber-500/30 p-6 text-slate-100 shadow-2xl space-y-4 my-auto max-h-[92vh] overflow-y-auto">
                ${renderModeHeader("games")}
                <div class="flex items-center justify-between gap-2">
                    <div>
                        <h2 class="text-base font-extrabold text-amber-300">🎮 Interaktiv Huquqiy O‘yinlar</h2>
                        <p class="text-xs text-slate-400">O‘ynab o‘rganing, XP yig‘ing va «Oliy Sudya» unvoniga erishing!</p>
                    </div>
                </div>

                <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <button type="button" onclick="LegalGames.startJudgeGame()" class="group text-left p-4 rounded-2xl bg-gradient-to-br from-amber-500/10 to-slate-800/80 hover:from-amber-500/20 border border-amber-500/25 hover:border-amber-400 transition space-y-2 shadow-sm">
                        <div class="flex items-center justify-between">
                            <span class="text-2xl">⚖️</span>
                            <span class="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300">${CASES_DATA.length} kazus</span>
                        </div>
                        <div class="font-extrabold text-sm text-white group-hover:text-amber-300 transition">Sudya Bo‘l!</div>
                        <p class="text-[11px] text-slate-400 leading-relaxed">Hayotiy nizolarni o‘qing va qonuniy hukm chiqaring (+25 XP).</p>
                    </button>

                    <button type="button" onclick="LegalGames.startBlitzGame()" class="group text-left p-4 rounded-2xl bg-gradient-to-br from-emerald-500/10 to-slate-800/80 hover:from-emerald-500/20 border border-emerald-500/25 hover:border-emerald-400 transition space-y-2 shadow-sm">
                        <div class="flex items-center justify-between">
                            <span class="text-2xl">⚡</span>
                            <span class="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300">${BLITZ_DATA.length} savol</span>
                        </div>
                        <div class="font-extrabold text-sm text-white group-hover:text-emerald-300 transition">60s Huquqiy Blits</div>
                        <p class="text-[11px] text-slate-400 leading-relaxed">Qonuniy yoki noqonuniy? 3 ta yurak va combo bilan tezkor sinov!</p>
                    </button>

                    <button type="button" onclick="LegalGames.startMatchGame()" class="group text-left p-4 rounded-2xl bg-gradient-to-br from-sky-500/10 to-slate-800/80 hover:from-sky-500/20 border border-sky-500/25 hover:border-sky-400 transition space-y-2 shadow-sm">
                        <div class="flex items-center justify-between">
                            <span class="text-2xl">🧩</span>
                            <span class="text-[10px] font-bold px-2 py-0.5 rounded-full bg-sky-500/20 text-sky-300">${MATCH_SETS.length} to‘plam</span>
                        </div>
                        <div class="font-extrabold text-sm text-white group-hover:text-sky-300 transition">Modda va Ma’no</div>
                        <p class="text-[11px] text-slate-400 leading-relaxed">Moddalar va yuridik atamalarni to‘g‘ri juftlang (+35 XP).</p>
                    </button>

                    <button type="button" onclick="LegalGames.startDetectiveGame()" class="group text-left p-4 rounded-2xl bg-gradient-to-br from-rose-500/10 to-slate-800/80 hover:from-rose-500/20 border border-rose-500/25 hover:border-rose-400 transition space-y-2 shadow-sm">
                        <div class="flex items-center justify-between">
                            <span class="text-2xl">🔍</span>
                            <span class="text-[10px] font-bold px-2 py-0.5 rounded-full bg-rose-500/20 text-rose-300">${DETECTIVE_DATA.length} hujjat</span>
                        </div>
                        <div class="font-extrabold text-sm text-white group-hover:text-rose-300 transition">Qonun Detektivi</div>
                        <p class="text-[11px] text-slate-400 leading-relaxed">Shartnoma va hujjatdagi noqonuniy bandni toping (+25 XP).</p>
                    </button>
                </div>
            </div>
        `;
    }

    // ==================== 1. SUDYA BO'L! ====================
    let judgeState = { list: [], idx: 0, score: 0, answered: false };

    function startJudgeGame() {
        stopAllTimers();
        judgeState = {
            list: [...CASES_DATA].sort(() => Math.random() - 0.5).slice(0, 5),
            idx: 0,
            score: 0,
            answered: false
        };
        renderJudgeCase();
    }

    function renderJudgeCase() {
        const modal = getModal();
        const item = judgeState.list[judgeState.idx];
        modal.innerHTML = `
            <div class="w-full max-w-lg rounded-3xl bg-slate-900 border border-amber-500/30 p-6 text-slate-100 shadow-2xl space-y-4 my-auto max-h-[92vh] overflow-y-auto">
                <div class="flex items-center justify-between text-xs font-bold">
                    <button onclick="LegalGames.renderHub()" class="px-3 py-1 rounded-xl bg-slate-800 text-slate-300">← O‘yinlar</button>
                    <span class="px-3 py-1 rounded-full bg-amber-500/20 text-amber-300">⚖️ Kazus ${judgeState.idx + 1} / ${judgeState.list.length}</span>
                    <button onclick="closeQuizModal()" class="text-slate-400 hover:text-white">✕</button>
                </div>

                <div class="p-4 rounded-2xl bg-slate-800/70 border border-slate-700 space-y-2">
                    <span class="inline-block text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300">${esc(item.category)}</span>
                    <h3 class="font-extrabold text-sm text-white">${esc(item.title)}</h3>
                    <p class="text-xs text-slate-300 leading-relaxed">${esc(item.facts)}</p>
                </div>

                <div class="text-xs font-extrabold text-emerald-300">${esc(item.question)}</div>

                <div class="space-y-2">
                    ${item.options.map((opt, i) => `
                        <button id="judge-opt-${i}" onclick="LegalGames.answerJudge(${i})" class="w-full text-left p-3 rounded-2xl bg-slate-800 hover:bg-amber-500/15 border border-slate-700 hover:border-amber-400 text-xs transition flex items-center gap-2.5">
                            <span class="w-6 h-6 rounded-lg bg-slate-700 flex items-center justify-center font-bold text-amber-300 shrink-0">${String.fromCharCode(65 + i)}</span>
                            <span>${esc(opt)}</span>
                        </button>
                    `).join("")}
                </div>

                <div id="judge-feedback" class="hidden p-3.5 rounded-2xl text-xs space-y-2"></div>
            </div>
        `;
    }

    function answerJudge(optIdx) {
        if (judgeState.answered) return;
        judgeState.answered = true;
        const item = judgeState.list[judgeState.idx];
        const ok = optIdx === item.answer;
        if (ok) {
            judgeState.score++;
            addXP(25, { caseSolved: true });
        }

        item.options.forEach((_, i) => {
            const btn = document.getElementById(`judge-opt-${i}`);
            if (!btn) return;
            btn.disabled = true;
            if (i === item.answer) {
                btn.className = "w-full text-left p-3 rounded-2xl bg-emerald-500/20 border-2 border-emerald-500 text-xs text-emerald-100 flex items-center gap-2.5";
            } else if (i === optIdx && !ok) {
                btn.className = "w-full text-left p-3 rounded-2xl bg-rose-500/20 border-2 border-rose-500 text-xs text-rose-100 flex items-center gap-2.5";
            } else {
                btn.classList.add("opacity-50");
            }
        });

        const fb = document.getElementById("judge-feedback");
        fb.className = `p-3.5 rounded-2xl text-xs space-y-2 border ${ok ? "bg-emerald-500/10 border-emerald-500/40" : "bg-rose-500/10 border-rose-500/40"}`;
        fb.innerHTML = `
            <div class="font-extrabold ${ok ? "text-emerald-400" : "text-rose-400"}">${ok ? "✅ To‘g‘ri hukm! (+25 XP)" : "❌ Noto‘g‘ri qaror"}</div>
            <div class="text-slate-200 leading-relaxed">📖 ${esc(item.basis)}</div>
            <button onclick="LegalGames.nextJudge()" class="w-full py-2.5 rounded-xl bg-amber-400 text-slate-950 font-extrabold text-xs">
                ${judgeState.idx + 1 < judgeState.list.length ? "Keyingi kazus →" : "Natijani ko‘rish 🏆"}
            </button>
        `;
    }

    function nextJudge() {
        judgeState.answered = false;
        if (judgeState.idx + 1 < judgeState.list.length) {
            judgeState.idx++;
            renderJudgeCase();
        } else {
            addXP(0, { gameCompleted: true });
            renderGameEnd("⚖️ Sudya Bo‘l! Yakunlandi", `${judgeState.score} / ${judgeState.list.length} ta kazusda to‘g‘ri hukm chiqardingiz!`, judgeState.score * 25, "LegalGames.startJudgeGame()");
        }
    }

    // ==================== 2. 60s BLITS ====================
    let blitzState = { list: [], idx: 0, lives: 3, score: 0, streak: 0, xpEarned: 0, sec: 60, locked: false };

    function startBlitzGame() {
        stopAllTimers();
        blitzState = {
            list: [...BLITZ_DATA].sort(() => Math.random() - 0.5),
            idx: 0,
            lives: 3,
            score: 0,
            streak: 0,
            xpEarned: 0,
            sec: 60,
            locked: false
        };
        activeTimer = setInterval(() => {
            blitzState.sec--;
            const el = document.getElementById("blitz-timer");
            if (el) el.textContent = `${blitzState.sec}s`;
            if (blitzState.sec <= 0) finishBlitz();
        }, 1000);
        renderBlitzCard();
    }

    function renderBlitzCard() {
        if (blitzState.idx >= blitzState.list.length) {
            blitzState.list = [...BLITZ_DATA].sort(() => Math.random() - 0.5);
            blitzState.idx = 0;
        }
        const modal = getModal();
        const item = blitzState.list[blitzState.idx];
        const hearts = "❤️".repeat(blitzState.lives) + "🖤".repeat(Math.max(0, 3 - blitzState.lives));

        modal.innerHTML = `
            <div class="w-full max-w-lg rounded-3xl bg-slate-900 border border-emerald-500/30 p-6 text-slate-100 shadow-2xl space-y-4 my-auto">
                <div class="flex items-center justify-between text-xs font-bold">
                    <button onclick="LegalGames.renderHub()" class="px-3 py-1 rounded-xl bg-slate-800 text-slate-300">← Chiqish</button>
                    <span>${hearts}</span>
                    <span class="px-3 py-1 rounded-full bg-amber-500/20 text-amber-300">⏱ <span id="blitz-timer">${blitzState.sec}s</span></span>
                </div>

                <div class="flex items-center justify-between text-xs text-slate-400">
                    <span>Ball: <b class="text-emerald-400">${blitzState.score}</b></span>
                    <span>🔥 Combo: <b class="text-amber-300">${blitzState.streak}x</b></span>
                </div>

                <div class="p-5 rounded-2xl bg-slate-800/80 border border-slate-700 min-h-[120px] flex items-center justify-center text-center">
                    <p class="text-sm font-bold leading-relaxed text-white">${esc(item.text)}</p>
                </div>

                <div id="blitz-note" class="hidden p-3 rounded-xl text-xs leading-relaxed"></div>

                <div class="grid grid-cols-2 gap-3">
                    <button onclick="LegalGames.answerBlitz(true)" class="py-3.5 rounded-2xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500 text-emerald-300 font-extrabold text-sm">✅ Qonuniy / To‘g‘ri</button>
                    <button onclick="LegalGames.answerBlitz(false)" class="py-3.5 rounded-2xl bg-rose-500/20 hover:bg-rose-500/30 border border-rose-500 text-rose-300 font-extrabold text-sm">❌ Noqonuniy / Xato</button>
                </div>
            </div>
        `;
    }

    function answerBlitz(choice) {
        if (blitzState.locked) return;
        blitzState.locked = true;
        const item = blitzState.list[blitzState.idx];
        const ok = choice === item.isTrue;
        const noteEl = document.getElementById("blitz-note");

        if (ok) {
            blitzState.streak++;
            const gain = 10 + Math.min(15, (blitzState.streak - 1) * 5);
            blitzState.score += 1;
            blitzState.xpEarned += gain;
            addXP(gain, { streak: blitzState.streak });
            noteEl.className = "p-3 rounded-xl text-xs leading-relaxed bg-emerald-500/15 border border-emerald-500/40 text-emerald-200";
            noteEl.textContent = `✅ +${gain} XP! ${item.note}`;
        } else {
            blitzState.streak = 0;
            blitzState.lives--;
            noteEl.className = "p-3 rounded-xl text-xs leading-relaxed bg-rose-500/15 border border-rose-500/40 text-rose-200";
            noteEl.textContent = `❌ ${item.note}`;
        }

        setTimeout(() => {
            blitzState.locked = false;
            if (blitzState.lives <= 0 || blitzState.sec <= 0) {
                finishBlitz();
            } else {
                blitzState.idx++;
                renderBlitzCard();
            }
        }, 1250);
    }

    function finishBlitz() {
        stopAllTimers();
        addXP(0, { gameCompleted: true });
        renderGameEnd("⚡ 60s Huquqiy Blits Yakunlandi", `To‘g‘ri javoblar: ${blitzState.score} ta`, blitzState.xpEarned, "LegalGames.startBlitzGame()");
    }

    // ==================== 3. MODDA VA MA'NO (MATCHING) ====================
    let matchState = { pairs: [], leftOrder: [], rightOrder: [], selLeft: null, matchedIds: new Set(), mistakes: 0, sec: 0 };

    function startMatchGame() {
        stopAllTimers();
        const set = MATCH_SETS[Math.floor(Math.random() * MATCH_SETS.length)];
        matchState = {
            pairs: set,
            leftOrder: [...set].sort(() => Math.random() - 0.5),
            rightOrder: [...set].sort(() => Math.random() - 0.5),
            selLeft: null,
            matchedIds: new Set(),
            mistakes: 0,
            sec: 0
        };
        activeTimer = setInterval(() => {
            matchState.sec++;
            const el = document.getElementById("match-timer");
            if (el) el.textContent = `${matchState.sec}s`;
        }, 1000);
        renderMatchBoard();
    }

    function renderMatchBoard() {
        const modal = getModal();
        modal.innerHTML = `
            <div class="w-full max-w-lg rounded-3xl bg-slate-900 border border-sky-500/30 p-6 text-slate-100 shadow-2xl space-y-4 my-auto max-h-[92vh] overflow-y-auto">
                <div class="flex items-center justify-between text-xs font-bold">
                    <button onclick="LegalGames.renderHub()" class="px-3 py-1 rounded-xl bg-slate-800 text-slate-300">← O‘yinlar</button>
                    <span class="text-sky-300">🧩 ${matchState.matchedIds.size} / ${matchState.pairs.length}</span>
                    <span class="px-3 py-1 rounded-full bg-slate-800 text-amber-300">⏱ <span id="match-timer">${matchState.sec}s</span></span>
                </div>
                <p class="text-xs text-slate-400">Chapdan moddani, o‘ngdan uning mazmunini tanlang:</p>

                <div class="grid grid-cols-2 gap-2.5">
                    <div class="space-y-2">
                        ${matchState.leftOrder.map(p => {
                            const done = matchState.matchedIds.has(p.id);
                            const sel = matchState.selLeft === p.id;
                            return `<button onclick="LegalGames.pickMatchLeft('${p.id}')" ${done ? "disabled" : ""} class="w-full p-2.5 rounded-xl text-left text-xs font-bold border transition ${done ? "bg-emerald-500/20 border-emerald-500/40 text-emerald-300 opacity-60" : sel ? "bg-sky-500/25 border-sky-400 text-white" : "bg-slate-800 border-slate-700 text-slate-200 hover:border-sky-400"}">${esc(p.left)}</button>`;
                        }).join("")}
                    </div>
                    <div class="space-y-2">
                        ${matchState.rightOrder.map(p => {
                            const done = matchState.matchedIds.has(p.id);
                            return `<button onclick="LegalGames.pickMatchRight('${p.id}')" ${done ? "disabled" : ""} class="w-full p-2.5 rounded-xl text-left text-[11px] border transition ${done ? "bg-emerald-500/20 border-emerald-500/40 text-emerald-300 opacity-60" : "bg-slate-800 border-slate-700 text-slate-300 hover:border-amber-400"}">${esc(p.right)}</button>`;
                        }).join("")}
                    </div>
                </div>
                <div id="match-msg" class="text-xs text-center text-slate-400">Xatolar: ${matchState.mistakes}</div>
            </div>
        `;
    }

    function pickMatchLeft(id) {
        if (matchState.matchedIds.has(id)) return;
        matchState.selLeft = id;
        renderMatchBoard();
    }

    function pickMatchRight(id) {
        if (!matchState.selLeft || matchState.matchedIds.has(id)) return;
        if (matchState.selLeft === id) {
            matchState.matchedIds.add(id);
            matchState.selLeft = null;
            if (matchState.matchedIds.size === matchState.pairs.length) {
                stopAllTimers();
                const xp = Math.max(15, 35 - matchState.mistakes * 5);
                addXP(xp, { gameCompleted: true });
                renderGameEnd("🧩 Barcha juftliklar topildi!", `Vaqt: ${matchState.sec} soniya | Xatolar: ${matchState.mistakes} ta`, xp, "LegalGames.startMatchGame()");
                return;
            }
        } else {
            matchState.mistakes++;
            matchState.selLeft = null;
            renderMatchBoard();
            const msg = document.getElementById("match-msg");
            if (msg) msg.innerHTML = `<span class="text-rose-400 font-bold">❌ Mos kelmadi! Qayta urinib ko‘ring. (Xatolar: ${matchState.mistakes})</span>`;
            return;
        }
        renderMatchBoard();
    }

    // ==================== 4. QONUN DETEKTIVI ====================
    let detState = { list: [], idx: 0, score: 0, answered: false };

    function startDetectiveGame() {
        stopAllTimers();
        detState = {
            list: [...DETECTIVE_DATA].sort(() => Math.random() - 0.5),
            idx: 0,
            score: 0,
            answered: false
        };
        renderDetectiveCard();
    }

    function renderDetectiveCard() {
        const modal = getModal();
        const item = detState.list[detState.idx];
        modal.innerHTML = `
            <div class="w-full max-w-lg rounded-3xl bg-slate-900 border border-rose-500/30 p-6 text-slate-100 shadow-2xl space-y-4 my-auto max-h-[92vh] overflow-y-auto">
                <div class="flex items-center justify-between text-xs font-bold">
                    <button onclick="LegalGames.renderHub()" class="px-3 py-1 rounded-xl bg-slate-800 text-slate-300">← O‘yinlar</button>
                    <span class="px-3 py-1 rounded-full bg-rose-500/20 text-rose-300">🔍 Hujjat ${detState.idx + 1} / ${detState.list.length}</span>
                    <button onclick="closeQuizModal()" class="text-slate-400 hover:text-white">✕</button>
                </div>

                <div>
                    <h3 class="font-extrabold text-sm text-white">${esc(item.title)}</h3>
                    <p class="text-xs text-amber-300 font-semibold">${esc(item.instruction)}</p>
                </div>

                <div class="space-y-2">
                    ${item.clauses.map((c, i) => `
                        <button id="det-cl-${i}" onclick="LegalGames.answerDetective(${i})" class="w-full text-left p-3.5 rounded-2xl bg-slate-800 hover:bg-rose-500/15 border border-slate-700 hover:border-rose-400 text-xs leading-relaxed transition">${esc(c.text)}</button>
                    `).join("")}
                </div>

                <div id="det-feedback" class="hidden p-3.5 rounded-2xl text-xs space-y-2"></div>
            </div>
        `;
    }

    function answerDetective(idx) {
        if (detState.answered) return;
        detState.answered = true;
        const item = detState.list[detState.idx];
        const ok = item.clauses[idx].isIllegal;
        if (ok) {
            detState.score++;
            addXP(25);
        }

        item.clauses.forEach((c, i) => {
            const btn = document.getElementById(`det-cl-${i}`);
            if (!btn) return;
            btn.disabled = true;
            if (c.isIllegal) {
                btn.className = "w-full text-left p-3.5 rounded-2xl bg-emerald-500/20 border-2 border-emerald-500 text-xs text-emerald-100 leading-relaxed";
            } else if (i === idx && !ok) {
                btn.className = "w-full text-left p-3.5 rounded-2xl bg-rose-500/20 border-2 border-rose-500 text-xs text-rose-100 leading-relaxed";
            } else {
                btn.classList.add("opacity-50");
            }
        });

        const fb = document.getElementById("det-feedback");
        fb.className = `p-3.5 rounded-2xl text-xs space-y-2 border ${ok ? "bg-emerald-500/10 border-emerald-500/40" : "bg-rose-500/10 border-rose-500/40"}`;
        fb.innerHTML = `
            <div class="font-extrabold ${ok ? "text-emerald-400" : "text-rose-400"}">${ok ? "✅ Qonunbuzarlik topildi! (+25 XP)" : "❌ Bu band qonuniy edi"}</div>
            <div class="text-slate-200 leading-relaxed">📖 ${esc(item.explanation)}</div>
            <button onclick="LegalGames.nextDetective()" class="w-full py-2.5 rounded-xl bg-rose-500 text-white font-extrabold text-xs">
                ${detState.idx + 1 < detState.list.length ? "Keyingi hujjat →" : "Natijani ko‘rish 🏆"}
            </button>
        `;
    }

    function nextDetective() {
        detState.answered = false;
        if (detState.idx + 1 < detState.list.length) {
            detState.idx++;
            renderDetectiveCard();
        } else {
            addXP(0, { gameCompleted: true });
            renderGameEnd("🔍 Qonun Detektivi Yakunlandi", `${detState.score} / ${detState.list.length} ta hujjatdagi xatoni topdingiz!`, detState.score * 25, "LegalGames.startDetectiveGame()");
        }
    }

    // ==================== YAKUNIY EKRAN ====================
    function renderGameEnd(title, subtitle, xpEarned, replayFn) {
        stopAllTimers();
        const modal = getModal();
        const st = getStats();
        const rank = getRank(st.xp);
        modal.innerHTML = `
            <div class="w-full max-w-md rounded-3xl bg-slate-900 border border-amber-500/40 p-6 text-slate-100 shadow-2xl text-center space-y-4 my-auto">
                <div class="text-4xl">${rank.icon}</div>
                <h3 class="text-lg font-extrabold text-white">${esc(title)}</h3>
                <p class="text-xs text-slate-300">${esc(subtitle)}</p>
                <div class="p-4 rounded-2xl bg-slate-800/80 border border-slate-700 space-y-1">
                    <div class="text-2xl font-black text-amber-400">+${xpEarned} XP</div>
                    <div class="text-xs text-slate-300">Jami: <b>${st.xp} XP</b> • Unvon: <b class="${rank.color}">${rank.title}</b></div>
                </div>
                <div class="flex gap-2">
                    <button onclick="${replayFn}" class="flex-1 py-3 rounded-2xl bg-amber-400 text-slate-950 font-extrabold text-xs">🔄 Yana o‘ynash</button>
                    <button onclick="LegalGames.renderHub()" class="flex-1 py-3 rounded-2xl bg-slate-800 text-slate-200 font-bold text-xs">🎮 O‘yinlar</button>
                </div>
            </div>
        `;
    }

    function ensureQuizModal() {
        let modal = getModal();
        if (!modal) {
            modal = document.createElement("div");
            modal.id = "lexpro-quiz-modal";
            modal.className = "fixed inset-0 z-50 bg-slate-950/95 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto";
            document.body.appendChild(modal);
        }
        modal.classList.remove("hidden");
        return modal;
    }

    function launchGame(type) {
        ensureQuizModal();
        if (type === "judge") startJudgeGame();
        else if (type === "blitz") startBlitzGame();
        else if (type === "match") startMatchGame();
        else if (type === "detective") startDetectiveGame();
        else if (type === "quiz" && typeof renderQuizSetup === "function") renderQuizSetup(getModal());
    }

    function renderPageHub() {
        const container = document.getElementById("tab-games");
        if (!container) return;
        const st = getStats();
        const rank = getRank(st.xp);
        const nextRank = getNextRank(st.xp);
        const prevMin = rank.min;
        const pct = nextRank
            ? Math.min(100, Math.max(4, Math.round(((st.xp - prevMin) / (nextRank.min - prevMin)) * 100)))
            : 100;
        const nextLabel = nextRank ? `${nextRank.title} • ${nextRank.min} XP` : "Maksimal unvon!";

        container.innerHTML = `
            <div class="rounded-3xl bg-gradient-to-br from-[#141132] via-[#1B133A] to-[#0F172A] border border-purple-500/30 p-5 sm:p-7 text-slate-100 shadow-2xl space-y-6">
                <!-- Top Vibrant XP Banner -->
                <div class="rounded-2xl bg-gradient-to-r from-indigo-600 via-purple-600 to-amber-500 p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-xl">
                    <div class="flex-1 space-y-2.5">
                        <div class="flex items-center gap-3">
                            <div class="w-12 h-12 rounded-2xl bg-white/20 border border-white/30 flex items-center justify-center text-2xl shadow">${rank.icon}</div>
                            <div>
                                <div class="text-base sm:text-lg font-extrabold text-white">${rank.title} <span class="text-amber-200">• ${st.xp} XP</span></div>
                                <div class="text-xs text-white/90">Keyingi daraja: <span class="font-bold text-amber-100">${nextLabel}</span></div>
                            </div>
                        </div>
                        <div class="w-full h-2.5 rounded-full bg-black/25 overflow-hidden">
                            <div class="h-full bg-gradient-to-r from-emerald-300 via-amber-300 to-white transition-all duration-500" style="width:${pct}%"></div>
                        </div>
                    </div>
                    <div class="flex flex-wrap gap-2">
                        <div class="px-3.5 py-2 rounded-xl bg-black/25 border border-white/20 text-xs font-bold text-white">🎮 O‘yinlar: ${st.gamesPlayed}</div>
                        <div class="px-3.5 py-2 rounded-xl bg-black/25 border border-white/20 text-xs font-bold text-white">🏆 Kazuslar: ${st.casesSolved}</div>
                        <div class="px-3.5 py-2 rounded-xl bg-black/25 border border-white/20 text-xs font-bold text-white">🔥 Rekord: ${st.bestStreak}x</div>
                    </div>
                </div>

                <!-- Main Grid: 2/3 Games + 1/3 Classic Test -->
                <div class="grid grid-cols-1 lg:grid-cols-3 gap-5 items-start">
                    <div class="lg:col-span-2 space-y-3">
                        <div>
                            <h2 class="text-lg font-extrabold text-white">Interaktiv Huquqiy O‘yinlar & Simulyatorlar</h2>
                            <p class="text-xs text-slate-400">O‘ynab o‘rganing, XP yig‘ing va «Oliy Sudya» unvoniga erishing!</p>
                        </div>
                        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                            <div class="rounded-2xl bg-gradient-to-b from-slate-800/70 to-slate-900/90 border border-emerald-500/25 p-5 flex flex-col justify-between gap-4 hover:border-emerald-400 transition">
                                <div class="space-y-2.5">
                                    <div class="flex items-center justify-between">
                                        <span class="text-3xl">⚖️</span>
                                        <span class="text-[10px] font-bold px-2.5 py-1 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">${CASES_DATA.length} Kazus • Interaktiv</span>
                                    </div>
                                    <h3 class="text-base font-extrabold text-white">Sudya Bo‘l!</h3>
                                    <p class="text-xs text-slate-400 leading-relaxed">Hayotiy nizolarni o‘qing, dalillarni tahlil qiling va qonuniy hukm chiqaring (+25 XP).</p>
                                </div>
                                <button type="button" onclick="LegalGames.launchGame('judge')" class="w-full py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs transition shadow">Simulyatorni boshlash</button>
                            </div>

                            <div class="rounded-2xl bg-gradient-to-b from-slate-800/70 to-slate-900/90 border border-amber-500/25 p-5 flex flex-col justify-between gap-4 hover:border-amber-400 transition">
                                <div class="space-y-2.5">
                                    <div class="flex items-center justify-between">
                                        <span class="text-3xl">⚡</span>
                                        <span class="text-[10px] font-bold px-2.5 py-1 rounded-full bg-amber-500/15 text-amber-300 border border-amber-500/30">${BLITZ_DATA.length} Savol • Vaqtli</span>
                                    </div>
                                    <h3 class="text-base font-extrabold text-white">60s Huquqiy Blits</h3>
                                    <p class="text-xs text-slate-400 leading-relaxed">Qonuniy yoki noqonuniy? 3 ta yurak va combo bilan tezkor rekord o‘rnating.</p>
                                </div>
                                <button type="button" onclick="LegalGames.launchGame('blitz')" class="w-full py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-xs transition shadow">Blitsni boshlash</button>
                            </div>

                            <div class="rounded-2xl bg-gradient-to-b from-slate-800/70 to-slate-900/90 border border-sky-500/25 p-5 flex flex-col justify-between gap-4 hover:border-sky-400 transition">
                                <div class="space-y-2.5">
                                    <div class="flex items-center justify-between">
                                        <span class="text-3xl">🧩</span>
                                        <span class="text-[10px] font-bold px-2.5 py-1 rounded-full bg-sky-500/15 text-sky-300 border border-sky-500/30">${MATCH_SETS.length} To‘plam • 35 Juft</span>
                                    </div>
                                    <h3 class="text-base font-extrabold text-white">Modda va Ma’no</h3>
                                    <p class="text-xs text-slate-400 leading-relaxed">Konstitutsiya moddalari va yuridik atamalarni to‘g‘ri juftlang (+35 XP).</p>
                                </div>
                                <button type="button" onclick="LegalGames.launchGame('match')" class="w-full py-2.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-extrabold text-xs transition shadow">Juftlashni boshlash</button>
                            </div>

                            <div class="rounded-2xl bg-gradient-to-b from-slate-800/70 to-slate-900/90 border border-rose-500/25 p-5 flex flex-col justify-between gap-4 hover:border-rose-400 transition">
                                <div class="space-y-2.5">
                                    <div class="flex items-center justify-between">
                                        <span class="text-3xl">🔍</span>
                                        <span class="text-[10px] font-bold px-2.5 py-1 rounded-full bg-rose-500/15 text-rose-300 border border-rose-500/30">${DETECTIVE_DATA.length} Hujjat • Qidiruv</span>
                                    </div>
                                    <h3 class="text-base font-extrabold text-white">Qonun Detektivi</h3>
                                    <p class="text-xs text-slate-400 leading-relaxed">Shartnoma va hujjatlardagi yashirin noqonuniy bandlarni aniqlang (+25 XP).</p>
                                </div>
                                <button type="button" onclick="LegalGames.launchGame('detective')" class="w-full py-2.5 rounded-xl bg-rose-500 hover:bg-rose-400 text-white font-extrabold text-xs transition shadow">Tergovni boshlash</button>
                            </div>
                        </div>
                    </div>

                    <!-- Right 1/3: Classic Test Launcher -->
                    <div class="rounded-2xl bg-slate-900/90 border border-slate-700/80 p-5 space-y-4">
                        <div>
                            <h3 class="text-sm font-extrabold text-emerald-400">📝 Huquqiy Testlar va Tayyorgarlik</h3>
                            <p class="text-[11px] text-slate-400">Abituriyentlar va talabalar uchun AI & DTM testlari (+10 XP / savol)</p>
                        </div>
                        <div class="space-y-2 text-xs text-slate-300">
                            <div class="p-3 rounded-xl bg-slate-800/80 border border-slate-700">📖 O‘zR Konstitutsiyasi (Yangi tahrir)</div>
                            <div class="p-3 rounded-xl bg-slate-800/80 border border-slate-700">📚 Davlat va huquq asoslari (8–11-sinf)</div>
                            <div class="p-3 rounded-xl bg-slate-800/80 border border-slate-700">⚖️ O‘zR Mehnat kodeksi & Kodekslar</div>
                        </div>
                        <button type="button" onclick="LegalGames.launchGame('quiz')" class="w-full py-3 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-400 hover:from-emerald-400 hover:to-teal-300 text-slate-950 font-extrabold text-xs shadow-lg transition">🚀 Klassik Testni Boshlash</button>
                    </div>
                </div>
            </div>
        `;
    }

    function switchToQuiz() {
        stopAllTimers();
        const modal = getModal();
        if (modal && typeof renderQuizSetup === "function") {
            renderQuizSetup(modal);
        }
    }

    window.LegalGames = {
        renderModeHeader,
        renderHub,
        renderPageHub,
        launchGame,
        switchToQuiz,
        stopAllTimers,
        addXP,
        getStats,
        getRank,
        startJudgeGame,
        answerJudge,
        nextJudge,
        startBlitzGame,
        answerBlitz,
        startMatchGame,
        pickMatchLeft,
        pickMatchRight,
        startDetectiveGame,
        answerDetective,
        nextDetective
    };
})();
