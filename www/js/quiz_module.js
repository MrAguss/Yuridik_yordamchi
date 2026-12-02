const QuizModule = {
  state: { questions: [], currentIndex: 0, userAnswers: {}, timerSeconds: 0, timerInterval: null, isFinished: false, selectedCategory: "all" },
  questionBank: [
  {
    "id": "q-01",
    "category": "constitution",
    "bookTitle": "O'zR Konstitutsiyasi",
    "reference": "I bo'lim, I bob, 1-modda",
    "question": "Konstitutsiyaning 1-moddasiga ko'ra O'zbekiston qanday davlat?",
    "options": [
      "Suveren, demokratik, huquqiy, ijtimoiy va dunyoviy davlat",
      "Federativ va parlamentar davlat",
      "Konstitutsiyaviy monarxiya",
      "Faqat demokratik davlat"
    ],
    "correctIndex": 0,
    "explanation": "1-moddaga ko'ra O'zbekiston — suveren, demokratik, huquqiy, ijtimoiy va dunyoviy davlatdir."
  },
  {
    "id": "q-02",
    "category": "constitution",
    "bookTitle": "O'zR Konstitutsiyasi",
    "reference": "II bo'lim, VII bob, 29-modda (Miranda qoidasi)",
    "question": "Ushlangan shaxs qaysi paytdan advokat yordamidan foydalanish huquqiga ega?",
    "options": [
      "Sud boshlangandan keyin",
      "Harakatlanish erkinligi amalda cheklangan paytdan",
      "48 soat o'tgach",
      "Tergovchi ruxsat berganda"
    ],
    "correctIndex": 1,
    "explanation": "29-moddaga ko'ra, harakatlanish erkinligi amalda cheklangan paytdan boshlab advokat olish huquqiga ega."
  },
  {
    "id": "q-03",
    "category": "constitution",
    "bookTitle": "O'zR Konstitutsiyasi",
    "reference": "II bo'lim, VII bob, 28-modda",
    "question": "Aybsizlik prezumpsiyasiga ko'ra shaxs qachon aybdor deb topiladi?",
    "options": [
      "Ushlangan paytda",
      "Tergov xulosasi tuzilganda",
      "Sudning qonuniy kuchga kirgan hukmi bilan",
      "OAVda e'lon qilinganda"
    ],
    "correctIndex": 2,
    "explanation": "28-moddaga asosan ayb sudning qonuniy kuchga kirgan hukmi bilan aniqlanmaguncha shaxs aybsiz hisoblanadi."
  },
  {
    "id": "q-04",
    "category": "codes",
    "bookTitle": "Mehnat kodeksi",
    "reference": "Mehnat kodeksi, 104-modda",
    "question": "Ota-ona roziligisiz necha yoshdan ishga qabul qilishga yo'l qo'yiladi?",
    "options": [
      "14 yoshdan",
      "15 yoshdan",
      "16 yoshdan",
      "18 yoshdan"
    ],
    "correctIndex": 2,
    "explanation": "MK 104-moddasiga ko'ra umumiy qoida bo'yicha 16 yoshdan ishga qabul qilishga yo'l qo'yiladi."
  },
  {
    "id": "q-05",
    "category": "codes",
    "bookTitle": "Jinoyat kodeksi",
    "reference": "Jinoyat kodeksi, 17-modda",
    "question": "O'g'rilik va talonchilik kabi og'ir jinoyatlar uchun jinoiy javobgarlik necha yoshdan boshlanadi?",
    "options": [
      "14 yoshdan",
      "15 yoshdan",
      "16 yoshdan",
      "18 yoshdan"
    ],
    "correctIndex": 0,
    "explanation": "JK 17-moddasiga ko'ra og'ir jinoyatlar uchun 14 yoshdan javobgarlik belgilanadi."
  },
  {
    "id": "q-06",
    "category": "grade-8",
    "bookTitle": "Davlat va huquq asoslari (8-sinf)",
    "reference": "8-sinf darsligi, I bob",
    "question": "Quyidagilardan qaysi biri davlatning asosiy belgilariga kirmaydi?",
    "options": [
      "Suverenitet va hudud",
      "Ommaviy hokimiyat va soliqlar",
      "Yagona siyosiy partiyaga a'zolik",
      "Huquq tizimi va aholi"
    ],
    "correctIndex": 2,
    "explanation": "8-sinf I bobiga ko'ra partiyaga a'zolik davlat belgisi emas."
  },
  {
    "id": "q-07",
    "category": "grade-9",
    "bookTitle": "Davlat va huquq asoslari (9-sinf)",
    "reference": "9-sinf darsligi, I bob",
    "question": "O'zbekistonda davlat hokimiyati qaysi uch tarmoqqa bo'linadi?",
    "options": [
      "Prezident, Hokimiyat, Prokuratura",
      "Qonun chiqaruvchi, Ijro etuvchi, Sud",
      "Oliy Majlis, Senat, Mahalla",
      "Bank, Vazirlik, Sud"
    ],
    "correctIndex": 1,
    "explanation": "9-sinf I bobiga ko'ra hokimiyat Qonun chiqaruvchi, Ijro etuvchi va Sudga bo'linadi."
  },
  {
    "id": "q-08",
    "category": "grade-10",
    "bookTitle": "Davlat va huquq asoslari (10-sinf)",
    "reference": "10-sinf darsligi, II bob",
    "question": "Mehnat shartnomasida dastlabki sinov muddati odatda necha oydan oshmasligi kerak?",
    "options": [
      "1 oydan",
      "2 oydan",
      "3 oydan",
      "6 oydan"
    ],
    "correctIndex": 2,
    "explanation": "10-sinf II bobida sinov muddati odatda 3 oydan oshmasligi ko'rsatilgan."
  },
  {
    "id": "q-09",
    "category": "grade-11",
    "bookTitle": "Davlat va huquq asoslari (11-sinf)",
    "reference": "11-sinf darsligi, I bob",
    "question": "Jinoyat tarkibi nechta majburiy elementdan iborat?",
    "options": [
      "2 ta",
      "3 ta",
      "4 ta (obyekt, obyektiv tomon, subyekt, subyektiv tomon)",
      "5 ta"
    ],
    "correctIndex": 2,
    "explanation": "11-sinf I bobiga ko'ra jinoyat tarkibi 4 elementdan iborat."
  },
  {
    "id": "q-10",
    "category": "grade-11",
    "bookTitle": "Davlat va huquq asoslari (11-sinf)",
    "reference": "11-sinf darsligi, III bob",
    "question": "O'zbekiston qachon BMTga teng huquqli a'zo bo'lgan?",
    "options": [
      "1991-yil 31-avgust",
      "1991-yil 29-dekabr",
      "1992-yil 2-mart",
      "1992-yil 8-dekabr"
    ],
    "correctIndex": 2,
    "explanation": "11-sinf III bobiga ko'ra O'zbekiston 1992-yil 2-martda BMTga a'zo bo'lgan."
  },
  {
    "id": "q-imp-01",
    "category": "grade-8",
    "bookTitle": "Davlat va huquq asoslari (8-sinf)",
    "reference": "8-sinf darsligi, Davlat shakllari mavzusi",
    "question": "Boshqaruv shakliga ko'ra davlatlar qaysi ikki asosiy turga bo'linadi?",
    "options": [
      "Unitar va federativ",
      "Monarxiya va respublika",
      "Demokratik va avtoritar",
      "Huquqiy va ijtimoiy"
    ],
    "correctIndex": 1,
    "explanation": "8-sinf darsligiga ko'ra boshqaruv shakliga ko'ra davlatlar monarxiya va respublikaga bo'linadi."
  }
],
  startQuiz(category = "all", durationMinutes = 10) {
    this.stopTimer();
    this.state.selectedCategory = category;
    const list = category === "all" ? [...this.questionBank] : this.questionBank.filter(q => q.category === category);
    this.state.questions = list.length ? list : [...this.questionBank];
    this.state.currentIndex = 0;
    this.state.userAnswers = {};
    this.state.timerSeconds = durationMinutes * 60;
    this.state.isFinished = false;
    this.startTimer();
    return this.getCurrentState();
  },
  selectAnswer(questionId, optionIndex) {
    if (!this.state.isFinished) this.state.userAnswers[questionId] = optionIndex;
  },
  nextQuestion() {
    if (this.state.currentIndex < this.state.questions.length - 1) this.state.currentIndex++;
    return this.getCurrentState();
  },
  prevQuestion() {
    if (this.state.currentIndex > 0) this.state.currentIndex--;
    return this.getCurrentState();
  },
  startTimer(onTick) {
    this.state.timerInterval = setInterval(() => {
      if (this.state.timerSeconds > 0) {
        this.state.timerSeconds--;
        if (typeof onTick === "function") onTick(this.formatTime(this.state.timerSeconds));
      } else {
        this.finishQuiz();
      }
    }, 1000);
  },
  stopTimer() {
    if (this.state.timerInterval) {
      clearInterval(this.state.timerInterval);
      this.state.timerInterval = null;
    }
  },
  formatTime(sec) {
    return String(Math.floor(sec / 60)).padStart(2, "0") + ":" + String(sec % 60).padStart(2, "0");
  },
  finishQuiz() {
    this.stopTimer();
    this.state.isFinished = true;
    let correctCount = 0;
    const reviewList = this.state.questions.map((q, idx) => {
      const choice = this.state.userAnswers[q.id];
      const isCorrect = choice === q.correctIndex;
      if (isCorrect) correctCount++;
      return {
        number: idx + 1,
        question: q.question,
        userAnswer: choice !== undefined ? q.options[choice] : "Belgilanmagan",
        correctAnswer: q.options[q.correctIndex],
        isCorrect,
        sourceBook: q.bookTitle,
        sourceReference: q.reference,
        explanation: q.explanation
      };
    });
    const total = this.state.questions.length;
    return {
      totalQuestions: total,
      correctCount,
      wrongCount: total - correctCount,
      scorePercent: total ? Math.round((correctCount / total) * 100) : 0,
      reviewList
    };
  },
  getCurrentState() {
    const q = this.state.questions[this.state.currentIndex];
    return {
      currentIndex: this.state.currentIndex,
      total: this.state.questions.length,
      currentQuestion: q,
      selectedAnswer: q ? this.state.userAnswers[q.id] : undefined,
      timeLeft: this.formatTime(this.state.timerSeconds),
      isFinished: this.state.isFinished
    };
  },
  async fetchFromBackend(bookId, chapterId, apiUrl) {
    const base = (typeof AIAudioManager !== "undefined" ? AIAudioManager.getApiBase() : (localStorage.getItem("lexpro_api_url") || "http://127.0.0.1:5000")).replace(/\/$/, "");
    const targetUrl = apiUrl || `${base}/api/quiz`;
    try {
      const res = await fetch(targetUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ book_id: bookId, chapter: chapterId, chapter_id: chapterId })
      });
      if (!res.ok) throw new Error("Fallback");
      const data = await res.json();
      if (Array.isArray(data.questions) && data.questions.length) {
        this.state.questions = data.questions;
        return this.getCurrentState();
      }
    } catch (e) {}
    return this.startQuiz(bookId || "all");
  }
};

if (typeof module !== "undefined" && module.exports) module.exports = QuizModule;
else if (typeof window !== "undefined") window.QuizModule = QuizModule;
