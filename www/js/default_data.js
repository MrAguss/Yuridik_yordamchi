const LEXPRO_DATA = {
    sosCases: [
        { title: "1. YPX (GAI) xodimi to‘xtatganda", steps: "1) Mashinadan tushishga majbur emassiz. 2) Xodim ko‘krak nishonini ko‘rsatishi shart (VM 975-qaror). 3) Videoga olish huquqingiz bor. 4) Asossiz bayonnomaga 'Noroziman' deb yozing." },
        { title: "2. Ish beruvchi majburan ariza yozdirganda", steps: "1) Bosim ostida ariza yozmang. 2) Ovozni yozib oling. 3) O‘zR Konstitutsiyasi 42-moddasiga ko‘ra majburiy mehnat taqiqlangan. 4) 1176 raqamiga qo‘ng‘iroq qiling." },
        { title: "3. Uyga ruxsatsiz kirishga urinilganda", steps: "1) O‘zR Konstitutsiyasi 31-moddasiga ko‘ra uy-joy daxlsiz. 2) Sud qarorisiz hech kim kira olmaydi. 3) Eshikni ochmang va darhol 102 ga qo‘ng‘iroq qiling." },
        { title: "4. Bank kartasidan pul yechilganda", steps: "1) Bank ilovasida kartani darhol bloklang. 2) Bankka Chargeback arizasi bering. 3) 102 ga kiberjinoyat haqida xabar bering." }
    ],
    laws: [
        { id: "k1", code: "Konstitutsiya", article: "O‘zR Konstitutsiyasi, 1-modda", title: "O‘zbekiston — huquqiy va ijtimoiy davlat", official: "O‘zbekiston — boshqaruvning respublika shakliga ega bo‘lgan suveren, demokratik, huquqiy, ijtimoiy va dunyoviy davlatdir.", simple: "Davlatimizda qonun ustuvor, barcha fuqarolar teng va ijtimoiy himoya kafolatlangan.", url: "https://constitution.uz" },
        { id: "k7", code: "Konstitutsiya", article: "O‘zR Konstitutsiyasi, 7-modda", title: "Xalq — davlat hokimiyatining manbai", official: "Xalq davlat hokimiyatining birdan-bir manbaidir.", simple: "Davlat hokimiyati xalqqa tegishli bo‘lib, saylov va referendumlar orqali amalga oshiriladi.", url: "https://constitution.uz" },
        { id: "k20", code: "Konstitutsiya", article: "O‘zR Konstitutsiyasi, 20-modda", title: "Qonundagi noaniqliklar inson foydasiga", official: "Inson bilan davlat organlarining o‘zaro munosabatlarida yuzaga keladigan qonunchilikdagi barcha ziddiyatlar va noaniqliklar inson foydasiga talqin etiladi.", simple: "Agar qonunda ikki xil tushuniladigan joy bo‘lsa, masala fuqaro foydasiga hal qilinadi.", url: "https://constitution.uz" },
        { id: "k27", code: "Konstitutsiya", article: "O‘zR Konstitutsiyasi, 27-28-modda", title: "48 soatlik ushlab turish va aybsizlik prezumpsiyasi", official: "Shaxs sudning qarorisiz 48 soatdan ortiq ushlab turilishi mumkin emas. Aybi sud hukmi bilan isbotlanmaguncha aybsiz hisoblanadi.", simple: "Sud qarorisiz hech kim 48 soatdan ko‘p ushlab turilmaydi va sud hukmisiz aybdor deyilmaydi.", url: "https://constitution.uz" },
        { id: "k29", code: "Konstitutsiya", article: "O‘zR Konstitutsiyasi, 29-modda", title: "Malakali yuridik yordam olish huquqi", official: "Har kimga malakali yuridik yordam olish huquqi kafolatlanadi.", simple: "Har bir fuqaro muammoga tushganda yurist va advokat yordamidan foydalanishga haqli.", url: "https://constitution.uz" },
        { id: "k31", code: "Uy-joy", article: "O‘zR Konstitutsiyasi, 31-modda", title: "Shaxsiy hayot va uy-joy daxlsizligi", official: "Hech kim sud qarorisiz uy-joyga kira olmaydi va tintuv o‘tkaza olmaydi.", simple: "Ruxsatingizsiz yoki sud qarorisiz hech kim uyingizga kira olmaydi.", url: "https://constitution.uz" },
        { id: "k42", code: "Konstitutsiya", article: "O‘zR Konstitutsiyasi, 42-modda", title: "Munosib mehnat va haq olish huquqi", official: "Har kim adolatli mehnat sharoitlarida ishlash va mehnatiga yarasha haq olish huquqiga ega. Majburiy mehnat taqiqlanadi.", simple: "Ish beruvchi oylik bermasligi yoki majburlab ishlatishi qonunga zid.", url: "https://constitution.uz" },
        { id: "tr975", code: "Transport", article: "VM 975-sonli qaror (YHQ)", title: "YPX xodimi bilan muloqot va videotasvir", official: "Haydovchi YPX xodimidan ko‘krak nishoni va xizmat guvohnomasini ko‘rsatishni talab qilish hamda o‘zaro munosabatni videoga olish huquqiga ega.", simple: "YPX to‘xtatganda mashinadan tushish shart emas, xodimdan guvohnoma so‘rash va videoga olish mumkin.", url: "https://lex.uz/docs/4089917" },
        { id: "tr315", code: "Transport", article: "MJtK, 315-modda (YPX)", title: "YPX kamerasi va jarimasi ustidan shikoyat", official: "Ma’muriy huquqbuzarlik to‘g‘risidagi qaror ustidan uning nusxasi olingan kundan e’tiboran 10 kun ichida shikoyat berilishi mumkin.", simple: "Kamera xato jarima yozsa, qaror kelgan kundan 10 kun ichida shikoyat qilib bekor qildirasiz.", url: "https://lex.uz/docs/97664" },
        { id: "tr128", code: "Transport", article: "MJtK, 128-modda (Yo‘l harakati)", title: "Yo‘l harakati qoidalari va tezlik oshirish", official: "Transport vositalari haydovchilarining belgilangan harakat tezligini oshirib yuborishi jarimaga sabab bo‘ladi (kamera +5 km/soat xatolik chegiriladi).", simple: "Shahar ichida umumiy tezlik 60 km/soat; kamera jarima yozganda 5 km/soat xatolik hisobga olinadi.", url: "https://lex.uz/docs/97664" },
        { id: "tr135", code: "Transport", article: "MJtK, 135-modda", title: "Avtomobil hujjatlari va sug‘urta (OSAGO)", official: "Haydovchi yonida haydovchilik guvohnomasi, texnik pasport va majburiy sug‘urta polisiga ega bo‘lishi shart (ID-karta bo‘lsa ayrimlari elektron tekshiriladi).", simple: "Majburiy avtosug‘urta (OSAGO) bo‘lmasa jarima solinadi; ID-karta bilan elektron bazadan tekshirish mumkin.", url: "https://lex.uz/docs/97664" },
        { id: "mk129", code: "Mehnat", article: "Mehnat kodeksi, 129-modda", title: "Dastlabki sinov muddati chegarasi", official: "Dastlabki sinov muddati umumiy qoida bo‘yicha uch oydan oshib ketishi mumkin emas.", simple: "Ishga kirganda sinov muddati ko‘pi bilan 3 oy bo‘ladi (rahbarlar uchun 6 oygacha).", url: "https://lex.uz/docs/6257288" },
        { id: "mk160", code: "Mehnat", article: "Mehnat kodeksi, 160-modda", title: "O‘z xohishiga ko‘ra ishdan bo‘shash", official: "Xodim nomuayyan muddatli mehnat shartnomasini 14 kalendar kun oldin yozma ravishda ogohlantirib bekor qilishga haqli.", simple: "Ishdan ketish uchun 2 hafta (14 kun) oldin ariza berish yetarli, rahbar ushlab qolishi mumkin emas.", url: "https://lex.uz/docs/6257288" },
        { id: "mk181", code: "Mehnat", article: "Mehnat kodeksi, 181, 217-moddalar", title: "Ish vaqti (40 soat) va ta’til (21 kun)", official: "Ish vaqtining normal davomiyligi haftasiga 40 soatdan oshmasligi, yillik asosiy ta’til esa kamida 21 kalendar kun bo‘lishi lozim.", simple: "Haftasiga 40 soatdan ortiq ishlash qo‘shimcha haq talab qiladi; yillik ta’til kamida 21 kun.", url: "https://lex.uz/docs/6257288" },
        { id: "mk560", code: "Mehnat", article: "Mehnat kodeksi, 560-modda", title: "Noqonuniy ishdan bo‘shatilganda ishga tiklash", official: "Qonunga xilof ravishda bo‘shatilgan xodim avvalgi ishiga tiklanishi lozim.", simple: "Sababsiz ishdan haydashsa, 3 oy ichida sudga berib ishga qaytasiz va kompensatsiya olasiz.", url: "https://lex.uz/docs/6257288" },
        { id: "fk733", code: "Fuqarolik", article: "Fuqarolik kodeksi, 733-modda", title: "Tilxat asosida qarzni undirish", official: "Qarz oluvchining tilxati qarz shartnomasi tuzilganligini tasdiqlaydi.", simple: "Qo‘lda yozilgan oddiy tilxat ham sudda to‘liq yuridik kuchga ega.", url: "https://lex.uz/docs/111189" },
        { id: "mb3030", code: "Fuqarolik", article: "Markaziy bank 3030-sonli Nizomi", title: "Kredit ta'tili va restrukturizatsiya", official: "Moliyaviy ahvol og‘irlashganda kredit to‘lovlarini kechiktirish tartibi.", simple: "Ishdan ayrilsangiz bankka ariza yozib kredit to‘lovini kechiktirishingiz mumkin.", url: "https://lex.uz/docs/3826273" },
        { id: "uy615", code: "Uy-joy", article: "Fuqarolik kodeksi, 615-modda (Ijara)", title: "Ijarachini muddatidan oldin chiqarib yubormaslik", official: "Ijaraga beruvchi shartnomani muddatidan oldin faqat qonunda yoki shartnomada belgilangan asoslar bo‘yicha sud tartibida bekor qilishi mumkin.", simple: "Yozma ijara shartnomasi bo‘lsa, uy egasi ogohlantirishsiz va sud qarorisiz chiqarib yubora olmaydi.", url: "https://lex.uz/docs/111189" },
        { id: "ist18", code: "Iste'molchi", article: "Iste'molchilar huquqlari qonuni, 13, 18-m.", title: "Tovarni 10 kun ichida qaytarish", official: "Iste'molchi maqbul sifatli nooziq-ovqat tovarini 10 kun ichida almashtirishga, nuqsonli tovarni esa qaytarishga haqli.", simple: "Sotib olingan tovar yoqmasa 10 kun ichida almashtirish, nuqsonli bo‘lsa pulini qaytarib olish mumkin.", url: "https://lex.uz/docs/4704" },
        { id: "mjtk13", code: "Ma'muriy", article: "MJtK 13, 223-moddalar", title: "Ma’muriy javobgarlik yoshi va pasport daxlsizligi", official: "Ma’muriy javobgarlik 16 yoshdan boshlanadi. Fuqaroning pasportini noqonuniy olib qo‘yish taqiqlanadi.", simple: "16 yoshdan ma’muriy jarima qo‘llanadi; hech kim pasportingizni garovga olib qo‘ya olmaydi.", url: "https://lex.uz/docs/97664" },
        { id: "ok15", code: "Oila", article: "Oila kodeksi, 15, 96–99-moddalar", title: "Nikoh yoshi (18) va bolalar uchun aliment", official: "Nikoh yoshi erkaklar va ayollar uchun 18 yosh. Aliment 1 bola uchun 1/4, 2 bola uchun 1/3, 3+ bola uchun 1/2 qism undiriladi.", simple: "18 yoshdan nikoh tuziladi; ajrashganda ham farzandlar uchun har oy aliment to‘lanishi shart.", url: "https://lex.uz/docs/104720" },
        { id: "dars8", code: "Darslik", article: "8-sinf Davlat va huquq asoslari", title: "Davlat shakllari va huquq tizimi", official: "Davlat boshqaruvi (respublika, monarxiya), tuzilishi (unitar, federativ) va huquq normalari tizimi.", simple: "O‘zbekiston — unitar respublika; huquq normalari barcha uchun majburiy qoidalardir.", url: "https://lex.uz" },
        { id: "dars9", code: "Darslik", article: "9-sinf Konstitutsiyaviy huquq", title: "Yangi tahrirdagi Konstitutsiya (2023)", official: "2023-yil 30-aprelda referendumda qabul qilingan Konstitutsiya 6 bo‘lim, 27 bob va 155 moddadan iborat.", simple: "Yangi Konstitutsiyada inson huquqlari va ijtimoiy davlat kafolatlari 3 barobarga kengaytirilgan.", url: "https://constitution.uz" },
        { id: "dars11", code: "Darslik", article: "11-sinf Xalqaro va Jinoyat huquqi", title: "BMTga a’zolik va jinoiy javobgarlik", official: "O‘zbekiston 1992-yil 2-martda BMTga a’zo bo‘lgan. Umumiy jinoiy javobgarlik yoshi 16 yosh (og‘ir jinoyatlarda 14 yosh).", simple: "Xalqaro huquq normalari va jinoiy javobgarlik asoslari 11-sinf darsligida yoritilgan.", url: "https://lex.uz" }
    ],
    templates: [
        {
            id: "t1", cat: "Mehnat",
            title: "Noqonuniy ishdan bo‘shatish ustidan da'vo arizasi",
            basis: "O‘zR Konstitutsiyasi 42-modda, Mehnat kodeksi 560-modda",
            toLabel: "Fuqarolik ishlari bo‘yicha sudga",
            extraLabel: "Tashkilot nomi, lavozim va bo‘shatilgan sana",
            amountLabel: "Talab qilinayotgan zarar (so‘m)",
            bodyTemplate: "Men, {from}, {extra} bo‘yicha mehnat shartnomasi qonun talablariga zid ravishda bekor qilinganligini ma'lum qilaman.\n\nO‘zR Mehnat kodeksining 560-moddasiga asosan meni avvalgi ishimga tiklashingizni va majburiy progul vaqti uchun {amount} so‘m miqdorida haq undirib berishingizni so‘rayman."
        },
        {
            id: "t2", cat: "Mehnat",
            title: "Kechiktirilgan oylik ish haqini undirish talabnomasi",
            basis: "O‘zR Konstitutsiyasi 42-modda, Mehnat kodeksi 253, 333-moddalar",
            toLabel: "Korxona rahbari nomiga",
            extraLabel: "Qaysi oylar uchun oylik berilmagan",
            amountLabel: "Qarzdorlik summasi (so‘m)",
            bodyTemplate: "Men, {from}, Siz rahbarlik qilayotgan tashkilotda ishlab kelaman. Biroq {extra} uchun menga hisoblangan ish haqi o‘z vaqtida to‘lanmadi.\n\nMehnat kodeksining 253 va 333-moddalariga binoan {amount} so‘m miqdoridagi ish haqi qarzdorligini hamda kechiktirilgan har bir kun uchun penyani 3 ish kuni ichida to‘lab berishingizni talab qilaman."
        },
        {
            id: "t3", cat: "Mehnat",
            title: "Ishga qabul qilish to‘g‘risida ariza",
            basis: "O‘zR Mehnat kodeksi 104, 124-moddalar",
            toLabel: "Tashkilot rahbari F.I.O va lavozimi",
            extraLabel: "Qaysi lavozimga va qaysi sanadan",
            amountLabel: "Taklif etilgan maosh (ixtiyoriy, so‘m)",
            bodyTemplate: "Meni, {from}, {extra} ishga qabul qilishingizni so‘rayman.\n\nIlova: Pasport/ID nusxasi, ma'lumotnoma (obyektivka) va diplom nusxasi."
        },
        {
            id: "t4", cat: "Mehnat",
            title: "O‘z xohishiga ko‘ra ishdan bo‘shash arizasi",
            basis: "O‘zR Mehnat kodeksi 160-modda",
            toLabel: "Tashkilot rahbari nomiga",
            extraLabel: "Lavozimingiz va oxirgi ish sanasi",
            amountLabel: "Foydalanilmagan ta'til kunlari (ixtiyoriy)",
            bodyTemplate: "Meni, {from}, {extra} o‘z xohishimga ko‘ra egallab turgan lavozimimdan ozod etishingizni hamda Mehnat kodeksining 160-moddasiga muvofiq yakuniy hisob-kitobni amalga oshirishingizni so‘rayman."
        },
        {
            id: "t5", cat: "Mehnat",
            title: "Mehnat ta'tiliga chiqish arizasi",
            basis: "O‘zR Mehnat kodeksi 216–228-moddalar",
            toLabel: "Tashkilot rahbari nomiga",
            extraLabel: "Ta'til boshlanish sanasi va muddati (masalan: 10.07.2026 dan 21 kun)",
            amountLabel: "Moddiy yordam (ixtiyoriy, so‘m)",
            bodyTemplate: "Menga, {from}, {extra} muddatga yillik asosiy mehnat ta'tilini berishingizni hamda ta'til pullarini o‘z vaqtida to‘lab berishingizni so‘rayman."
        },
        {
            id: "t6", cat: "Qarz",
            title: "Tilxat (raspiska) asosida qarzni undirish talabnomasi",
            basis: "O‘zR Konstitutsiyasi 41-modda, Fuqarolik kodeksi 732–733-moddalar",
            toLabel: "Qarzdorning F.I.O va manzili",
            extraLabel: "Tilxat sanasi va qaytarish muddati",
            amountLabel: "Qarz miqdori (so‘m)",
            bodyTemplate: "Siz, {to}, {extra} bo‘yicha mendan ({from}) {amount} so‘m miqdorida qarz olgan edingiz. Qaytarish muddati o‘tganiga qaramay, qarz hanuzgacha qaytarilmagan.\n\nFuqarolik kodeksining 733-moddasiga asosan ushbu qarzni 5 kun ichida to‘liq qaytarishingizni talab qilaman, aks holda sudga murojaat qilishga majbur bo‘laman."
        },
        {
            id: "t7", cat: "Qarz",
            title: "Kredit ta'tili (restrukturizatsiya) so‘rash arizasi",
            basis: "Markaziy bankning 3030-sonli Nizomi",
            toLabel: "Bank filiali boshqaruvchisiga",
            extraLabel: "Kredit shartnomasi raqami, sanasi va kechiktirish sababi",
            amountLabel: "Kredit qoldiq summasi (so‘m)",
            bodyTemplate: "Men, {from}, {extra} tufayli vaqtinchalik moliyaviy qiyinchilikka duch kelganligimni ma'lum qilaman.\n\nMarkaziy bankning 3030-sonli Nizomiga asosan {amount} so‘m qoldiqdagi kreditim bo‘yicha to‘lov grafigini qayta ko‘rib chiqib, kredit ta'tili berishingizni so‘rayman."
        },
        {
            id: "t8", cat: "Qarz",
            title: "Bank kartasidan ruxsatsiz yechilgan pul yuzasidan ariza",
            basis: "O‘zR «Banklar va bank faoliyati to‘g‘risida»gi Qonun, MJtK / JK",
            toLabel: "Bank xavfsizlik xizmatiga",
            extraLabel: "Karta oxirgi 4 raqami, sana va vaqt",
            amountLabel: "Yechib olingan summa (so‘m)",
            bodyTemplate: "Men, {from}, {extra} da mening roziligimsiz bank kartamdan {amount} so‘m mablag‘ yechib olinganligini ma'lum qilaman.\n\nMazkur tranzaksiyani zudlik bilan tekshirib, kartani bloklashingizni va mablag‘ni qaytarish (Chargeback) tartibini boshlashingizni so‘rayman."
        },
        {
            id: "t9", cat: "Iste'molchi",
            title: "Tovarni 10 kun ichida qaytarish / almashtirish arizasi",
            basis: "«Iste'molchilarning huquqlarini himoya qilish to‘g‘risida»gi Qonun, 13, 18-moddalar",
            toLabel: "Do‘kon / MChJ ma'muriyatiga",
            extraLabel: "Tovar nomi, xarid sanasi va chek raqami",
            amountLabel: "Tovar narxi (so‘m)",
            bodyTemplate: "Men, {from}, {extra} bo‘yicha {amount} so‘mlik tovar xarid qilganman.\n\n«Iste'molchilarning huquqlarini himoya qilish to‘g‘risida»gi Qonunning 13 va 18-moddalariga asoslanib, ushbu tovarni qabul qilib olishingizni va to‘langan {amount} so‘m mablag‘imni qaytarishingizni talab qilaman."
        },
        {
            id: "t10", cat: "Iste'molchi",
            title: "Sifatsiz xizmat yuzasidan Raqobat qo‘mitasiga shikoyat",
            basis: "Iste'molchilar huquqlari qonuni, 19–21-moddalar",
            toLabel: "Raqobatni rivojlantirish va iste'molchilar huquqlarini himoya qilish qo‘mitasiga",
            extraLabel: "Xizmat ko‘rsatuvchi tashkilot nomi va buzilish holati",
            amountLabel: "Yetkazilgan zarar (so‘m)",
            bodyTemplate: "Men, {from}, {extra} tomonidan shartnoma shartlari qo‘pol ravishda buzilganligi va sifatsiz xizmat ko‘rsatilganligi yuzasidan murojaat qilmoqdaman.\n\nQonuniy chora ko‘rishingizni va {amount} so‘m zararni qoplashda amaliy yordam berishingizni so‘rayman."
        },
        {
            id: "t11", cat: "Uy-joy",
            title: "Qo‘shni suv toshirganda zararni qoplash talabnomasi",
            basis: "O‘zR Konstitutsiyasi 31, 41-moddalar, Fuqarolik kodeksi 985-modda",
            toLabel: "Qo‘shnining F.I.O va xonadoni",
            extraLabel: "Suv toshgan sana va MFY/shirkat dalolatnomasi",
            amountLabel: "Yetgan zarar miqdori (so‘m)",
            bodyTemplate: "Sizning xonadoningizdan ({to}) {extra} kuni suv toshishi oqibatida mening xonadonimga jiddiy moddiy zarar yetdi.\n\nFuqarolik kodeksining 985-moddasiga asosan {amount} so‘m miqdoridagi zararni ixtiyoriy ravishda 7 kun ichida qoplab berishingizni so‘rayman."
        },
        {
            id: "t12", cat: "Uy-joy",
            title: "Kommunal xizmatlar qayta hisob-kitobi arizasi",
            basis: "Uy-joy kodeksi, Vazirlar Mahkamasi qarorlari",
            toLabel: "Hududiy gaz / elektr / suv ta'minoti boshlig‘iga",
            extraLabel: "Abonent raqami, manzil va hisoblagich ko‘rsatkichi",
            amountLabel: "Asossiz qarzdorlik summasi (so‘m)",
            bodyTemplate: "Mening xonadonim ({extra}) bo‘yicha hisoblagich ko‘rsatkichlari to‘g‘ri bo‘lishiga qaramay, {amount} so‘m asossiz qarzdorlik hisoblangan.\n\nHisoblagich ko‘rsatkichlarini joyida tekshirib, qayta hisob-kitob qilishingizni so‘rayman."
        },
        {
            id: "t13", cat: "Uy-joy",
            title: "Moddiy yordam ajratish to‘g‘risida MFYga ariza",
            basis: "O‘zR Konstitutsiyasi 46-modda, «Ijtimoiy himoya yagona reyestri» tartibi",
            toLabel: "MFY raisi nomiga",
            extraLabel: "Oila tarkibi va moddiy yordam zarurati sababi",
            amountLabel: "So‘ralayotgan yordam (ixtiyoriy)",
            bodyTemplate: "Men, {from}, {extra} sababli oilamizga «Ijtimoiy himoya yagona reyestri» yoki mahalla jamg‘armasi orqali moddiy yordam tayinlashda amaliy yordam berishingizni so‘rayman."
        },
        {
            id: "t14", cat: "Avto",
            title: "Noto‘g‘ri GAI (kamera) jarimasini bekor qilish shikoyati",
            basis: "O‘zR Konstitutsiyasi 55-modda, MJtK 315-modda",
            toLabel: "YHXX boshqarmasi boshlig‘iga / Sudga",
            extraLabel: "Avtomobil davlat raqami, qaror raqami va sanasi",
            amountLabel: "Jarima summasi (so‘m)",
            bodyTemplate: "Mening nomimdagi avtomobilga ({extra}) nisbatan chiqarilgan {amount} so‘mlik ma'muriy jarima qarori haqiqiy holatga mos emas.\n\nMJtKning 315-moddasiga asosan mazkur qarorni qayta ko‘rib chiqib, bekor qilishingizni so‘rayman."
        },
        {
            id: "t15", cat: "Oila",
            title: "Voyaga yetmagan farzand uchun aliment undirish arizasi",
            basis: "O‘zR Konstitutsiyasi 76-modda, Oila kodeksi 96, 99-moddalar",
            toLabel: "Fuqarolik ishlari bo‘yicha sudga",
            extraLabel: "Javobgar F.I.O, farzand(lar) ismi va tug‘ilgan sanasi",
            amountLabel: "Qo‘shimcha xarajatlar (ixtiyoriy, so‘m)",
            bodyTemplate: "Javobgar ({extra}) bilan nikohimizdan bo‘lgan voyaga yetmagan farzandim ta'minoti uchun Oila kodeksining 96 va 99-moddalariga asosan javobgarning barcha turdagi daromadlaridan qonunda belgilangan ulushda aliment undirib berishingizni so‘rayman."
        },
        {
            id: "t16", cat: "Oila",
            title: "Nikohdan ajratish to‘g‘risida da'vo arizasi",
            basis: "O‘zR Oila kodeksi 38–42-moddalar",
            toLabel: "Fuqarolik ishlari bo‘yicha sudga",
            extraLabel: "Javobgar F.I.O, nikoh tuzilgan sana va ajrashish sababi",
            amountLabel: "Boj / xarajat (ixtiyoriy, so‘m)",
            bodyTemplate: "Men, {from}, javobgar bilan ({extra}) tuzilgan nikohimizni oilaviy munosabatlar amalda tugaganligi va tiklash imkoni yo‘qligi sababli Oila kodeksiga muvofiq bekor qilishingizni so‘rayman."
        },
        {
            id: "t17", cat: "Huquq-tartibot",
            title: "Yo‘qolgan pasport / ID-karta haqida ariza",
            basis: "Pasport tizimi to‘g‘risidagi Nizom",
            toLabel: "Tuman/shahar IIB Migratsiya va fuqarolikni rasmiylashtirish bo‘limiga",
            extraLabel: "Yo‘qolgan hujjat seriyasi, raqami va yo‘qolish holati",
            amountLabel: "Davlat boji (ixtiyoriy)",
            bodyTemplate: "Mening, {from}, nomimga rasmiylashtirilgan {extra} ehtiyotsizlik oqibatida yo‘qolgan.\n\nUshbu hujjatni bekor qilib, o‘rniga yangi biometrik ID-karta rasmiylashtirib berishingizni so‘rayman."
        },
        {
            id: "t18", cat: "Huquq-tartibot",
            title: "Firibgarlik holati yuzasidan IIBga ariza",
            basis: "O‘zR Jinoyat kodeksi 168-modda",
            toLabel: "Tuman/shahar IIB boshlig‘iga",
            extraLabel: "Gumonlanuvchi ma'lumotlari, sana va hodisa tafsiloti",
            amountLabel: "O‘zlashtirilgan summa (so‘m)",
            bodyTemplate: "Men, {from}, {extra} holati bo‘yicha ishonchimga kirib {amount} so‘m mablag‘imni firibgarlik yo‘li bilan o‘zlashtirgan shaxsga nisbatan Jinoyat kodeksining 168-moddasi asosida qonuniy chora ko‘rishingizni so‘rayman."
        },
        {
            id: "t19", cat: "Ta'lim",
            title: "Akademik ta'til olish to‘g‘risida ariza",
            basis: "Oliy ta'lim to‘g‘risidagi Nizom",
            toLabel: "OTM rektori nomiga",
            extraLabel: "Fakultet, kurs, guruh va akademik ta'til sababi",
            amountLabel: "Kontrakt summasi (ixtiyoriy)",
            bodyTemplate: "Men, {from}, {extra} sababli 1 (bir) yil muddatga akademik ta'til berishingizni so‘rayman.\n\nIlova: Tasdiqlovchi tibbiy/oilaviy ma'lumotnoma."
        },
        {
            id: "t20", cat: "Davlat xizmatlari",
            title: "Prokuraturaga qonun buzilishi yuzasidan murojaat",
            basis: "O‘zR «Prokuratura to‘g‘risida»gi Qonun, Konstitutsiya 55-modda",
            toLabel: "Tuman/shahar prokurori nomiga",
            extraLabel: "Qonun buzilishiga yo‘l qo‘ygan tashkilot/mansabdor va tafsilotlar",
            amountLabel: "Zarar miqdori (ixtiyoriy, so‘m)",
            bodyTemplate: "Men, {from}, {extra} tomonidan qonunchilik talablari qo‘pol ravishda buzilayotganligi holati yuzasidan prokuror nazorati o‘rnatib, aybdor shaxslarga nisbatan qonuniy chora ko‘rishingizni so‘rayman."
        }
    ]
};
