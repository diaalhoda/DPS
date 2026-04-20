// js/quiz.js - اختبار المعرفة الدوائية بناءً على drugsDatabase.json

let quizDrugs = [];       // نسخة من جميع الأدوية للاختبار
let currentQuestion = null;
let currentOptions = [];
let currentAnswer = null;
let currentField = '';
let score = 0;
let questionsAnswered = 0;
let totalQuestions = 0;
let quizActive = false;

// الحقول التي سنسأل عنها
const questionFields = [
    { field: 'activeIng', questionTemplate: 'ما هي المادة الفعالة في دواء {drugName}؟', getAnswer: (drug) => getDrugField(drug, 'activeIng') },
    { field: 'class', questionTemplate: 'إلى أي فئة علاجية (Class) ينتمي دواء {drugName}؟', getAnswer: (drug) => getDrugField(drug, 'class') },
    { field: 'company', questionTemplate: 'ما هي الشركة المصنعة لدواء {drugName}؟', getAnswer: (drug) => getDrugField(drug, 'company') },
    { field: 'store', questionTemplate: 'من هو وكيل/موزع دواء {drugName}؟', getAnswer: (drug) => getDrugField(drug, 'store') },
    
];

// دالة مساعدة لاستخراج الحقل (نفسها من virtualPharmacy.js - يمكن توحيدها)
function getDrugField(drug, fieldName) {
    if (!drug) return '';
    const cleanedDrug = {};
    for (let key in drug) {
        if (drug.hasOwnProperty(key)) {
            cleanedDrug[key.trim()] = drug[key];
        }
    }
    const aliases = {
        'tradeName': ['Trade Name', 'TradeName', 'trade name'],
        'store': ['Store', 'store'],
        'company': ['Company', 'company'],
        'activeIng': ['Active Ingredients', 'ActiveIngredients', 'Active Ingredient'],
        'atcCode': ['ATCCODE', 'ATC Code', 'AtcCode'],
        'class': ['Class', 'class', 'Category']
    };
    const possibleNames = aliases[fieldName] || [fieldName];
    for (let name of possibleNames) {
        if (cleanedDrug[name] !== undefined && cleanedDrug[name] !== null && cleanedDrug[name] !== '') {
            return String(cleanedDrug[name]).trim();
        }
    }
    return '';
}

// استخراج اسم الدواء التجاري
function getDrugTradeName(drug) {
    return getDrugField(drug, 'tradeName') || "دواء غير معروف";
}

// إنشاء خيارات خاطئة (اختيار عشوائي من أدوية أخرى)
function generateWrongOptions(correctValue, field, count = 3) {
    const wrongSet = new Set();
    wrongSet.add(correctValue); // لا نريد تكرار الصحيح
    const candidates = [...quizDrugs];
    // خلط عشوائي
    for (let i = candidates.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [candidates[i], candidates[j]] = [candidates[j], candidates[i]];
    }
    for (let drug of candidates) {
        let val = getDrugField(drug, field);
        if (val && !wrongSet.has(val) && val !== correctValue) {
            wrongSet.add(val);
            if (wrongSet.size === count + 1) break;
        }
    }
    // إزالة القيمة الصحيحة من المجموعة للحصول على الخيارات الخاطئة فقط
    const wrongOptions = Array.from(wrongSet).filter(v => v !== correctValue);
    while (wrongOptions.length < count) {
        wrongOptions.push("غير معروف");
    }
    return wrongOptions.slice(0, count);
}

// توليد سؤال عشوائي
function generateRandomQuestion() {
    if (!quizDrugs.length) return null;
    const randomDrug = quizDrugs[Math.floor(Math.random() * quizDrugs.length)];
    const randomFieldObj = questionFields[Math.floor(Math.random() * questionFields.length)];
    const answer = randomFieldObj.getAnswer(randomDrug);
    if (!answer || answer === "") {
        // إذا كان الحقل فارغاً، نعيد المحاولة (تجنب الأسئلة بلا إجابة)
        return generateRandomQuestion();
    }
    const wrongOptions = generateWrongOptions(answer, randomFieldObj.field, 3);
    const allOptions = [answer, ...wrongOptions];
    // خلط الخيارات
    for (let i = allOptions.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [allOptions[i], allOptions[j]] = [allOptions[j], allOptions[i]];
    }
    const questionText = randomFieldObj.questionTemplate.replace('{drugName}', getDrugTradeName(randomDrug));
    return {
        question: questionText,
        options: allOptions,
        correct: answer,
        drugName: getDrugTradeName(randomDrug),
        field: randomFieldObj.field,
        drugData: randomDrug
    };
}

// تحديث واجهة الاختبار
function renderQuiz() {
    const container = document.getElementById('quizContainer');
    if (!container) return;
    if (!quizActive || !currentQuestion) {
        container.innerHTML = '<div style="text-align: center; color: #2c3e50;">⚠️ لم يتم بدء الاختبار بعد. اضغط "بدء الاختبار".</div>';
        return;
    }
    let html = `
        <div style="background: white; border-radius: 32px; padding: 24px; margin-top: 20px; box-shadow: 0 4px 12px rgba(0,0,0,0.1);">
            <div style="display: flex; justify-content: space-between; margin-bottom: 20px;">
                <span>📊 السؤال: ${questionsAnswered + 1} / ${totalQuestions}</span>
                <span>⭐ النقاط: ${score}</span>
            </div>
            <div style="background: #eef5ff; padding: 20px; border-radius: 28px; margin-bottom: 20px;">
                <h3 style="margin: 0;">${escapeHtml(currentQuestion.question)}</h3>
            </div>
            <div id="quizOptions" style="display: flex; flex-direction: column; gap: 12px;">
                ${currentQuestion.options.map((opt, idx) => `
                    <label style="display: flex; align-items: center; gap: 10px; background: #f8f9fa; padding: 12px; border-radius: 28px; cursor: pointer; transition: 0.2s;" class="quiz-option" data-opt="${idx}">
                        <input type="radio" name="quizAnswer" value="${escapeHtml(opt)}" style="width: 18px; height: 18px;">
                        <span>${escapeHtml(opt)}</span>
                    </label>
                `).join('')}
            </div>
            <div style="margin-top: 20px; display: flex; gap: 15px; justify-content: center;">
                <button id="submitAnswerBtn" style="background: #2a9d8f; color: white; border: none; padding: 10px 24px; border-radius: 40px; cursor: pointer;">تأكيد الإجابة</button>
                <button id="nextQuestionBtn" style="background: #e67e22; color: white; border: none; padding: 10px 24px; border-radius: 40px; cursor: pointer; display: none;">السؤال التالي</button>
                <button id="endQuizBtn" style="background: #e74c3c; color: white; border: none; padding: 10px 24px; border-radius: 40px; cursor: pointer;">إنهاء الاختبار</button>
            </div>
            <div id="quizFeedback" style="margin-top: 20px; text-align: center; font-weight: bold;"></div>
        </div>
    `;
    container.innerHTML = html;
    
    // ربط الأحداث بعد التحميل
    document.getElementById('submitAnswerBtn').addEventListener('click', checkAnswer);
    document.getElementById('nextQuestionBtn').addEventListener('click', loadNextQuestion);
    document.getElementById('endQuizBtn').addEventListener('click', endQuiz);
}

// التحقق من الإجابة
function checkAnswer() {
    const selectedRadio = document.querySelector('input[name="quizAnswer"]:checked');
    if (!selectedRadio) {
        document.getElementById('quizFeedback').innerHTML = '<span style="color: #e67e22;">⚠️ الرجاء اختيار إجابة.</span>';
        return;
    }
    const userAnswer = selectedRadio.value;
    const isCorrect = (userAnswer === currentQuestion.correct);
    if (isCorrect) {
        score++;
        document.getElementById('quizFeedback').innerHTML = '<span style="color: #2a9d8f;">✅ إجابة صحيحة! +1 نقطة</span>';
    } else {
        document.getElementById('quizFeedback').innerHTML = `<span style="color: #e74c3c;">❌ إجابة خاطئة. الإجابة الصحيحة هي: ${escapeHtml(currentQuestion.correct)}</span>`;
    }
    questionsAnswered++;
    // تعطيل خيارات الإجابة
    document.querySelectorAll('input[name="quizAnswer"]').forEach(radio => radio.disabled = true);
    document.getElementById('submitAnswerBtn').style.display = 'none';
    document.getElementById('nextQuestionBtn').style.display = 'inline-block';
    if (questionsAnswered >= totalQuestions) {
        document.getElementById('nextQuestionBtn').innerText = 'عرض النتيجة';
    }
}

// تحميل السؤال التالي
function loadNextQuestion() {
    if (questionsAnswered >= totalQuestions) {
        endQuiz();
        return;
    }
    currentQuestion = generateRandomQuestion();
    if (!currentQuestion) {
        alert("حدث خطأ في توليد الأسئلة. تأكد من وجود بيانات كافية.");
        return;
    }
    renderQuiz();
}

// إنهاء الاختبار وعرض النتيجة
function endQuiz() {
    quizActive = false;
    const container = document.getElementById('quizContainer');
    const percentage = (score / totalQuestions) * 100;
    let gradeMsg = '';
    if (percentage >= 80) gradeMsg = 'ممتاز! 🎉';
    else if (percentage >= 60) gradeMsg = 'جيد جداً 👍';
    else if (percentage >= 50) gradeMsg = 'جيد 📚';
    else gradeMsg = 'تحتاج إلى مراجعة 📖';
    container.innerHTML = `
        <div style="background: white; border-radius: 32px; padding: 24px; text-align: center;">
            <h2>🏆 انتهى الاختبار</h2>
            <p>إجاباتك الصحيحة: ${score} من ${totalQuestions}</p>
            <p>النسبة المئوية: ${percentage.toFixed(1)}%</p>
            <p style="font-size: 1.5rem;">${gradeMsg}</p>
            <button id="restartQuizBtn" style="background: #2a9d8f; color: white; border: none; padding: 10px 24px; border-radius: 40px; cursor: pointer; margin-top: 20px;">🔄 بدء اختبار جديد</button>
        </div>
    `;
    document.getElementById('restartQuizBtn').addEventListener('click', () => startQuiz(totalQuestions));
}

// بدء الاختبار
function startQuiz(questionCount = 5) {
    if (!quizDrugs.length) {
        alert("قاعدة البيانات لم يتم تحميلها بعد. يرجى الانتظار أو تحديث الصفحة.");
        return;
    }
    totalQuestions = Math.min(questionCount, quizDrugs.length);
    score = 0;
    questionsAnswered = 0;
    quizActive = true;
    currentQuestion = generateRandomQuestion();
    if (!currentQuestion) {
        alert("لا يمكن بدء الاختبار. البيانات غير كافية.");
        return;
    }
    renderQuiz();
}

// تهيئة الاختبار (تحميل البيانات)
async function initQuiz() {
    const quizSection = document.getElementById('quizSection');
    if (!quizSection) return;
    // عرض واجهة البداية
    quizSection.innerHTML = `
        <div style="text-align: center; padding: 20px;">
            <h3><i class="fas fa-brain"></i> اختبار المعرفة الدوائية</h3>
            <p>سيتم توليد أسئلة عشوائية من قاعدة بيانات الأدوية.</p>
            <label> <input type="number" id="quizCount" min="1" max="20" value="5" style="width: 60px; text-align: center;"></label>
            <button id="startQuizBtn" style="background: #2a9d8f; color: white; border: none; padding: 10px 24px; border-radius: 40px; margin: 15px; cursor: pointer;">ابدأ الاختبار</button>
        </div>
        <div id="quizContainer"></div>
    `;
    document.getElementById('startQuizBtn').addEventListener('click', () => {
        const count = parseInt(document.getElementById('quizCount').value) || 5;
        startQuiz(count);
    });
    // تحميل قاعدة البيانات
    try {
        const response = await fetch('js/drugsDatabase.json');
        if (!response.ok) throw new Error('فشل تحميل قاعدة البيانات');
        const drugs = await response.json();
        if (drugs && drugs.length > 0) {
            quizDrugs = drugs;
        } else {
            quizSection.innerHTML += '<p style="color: red;">⚠️ قاعدة البيانات فارغة. لا يمكن بدء الاختبار.</p>';
        }
    } catch (err) {
        console.error(err);
        quizSection.innerHTML += '<p style="color: red;">❌ فشل تحميل قاعدة البيانات. تأكد من وجود js/drugsDatabase.json</p>';
    }
}

window.initQuiz = initQuiz;