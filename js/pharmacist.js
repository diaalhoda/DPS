// pharmacist.js - نظام المحاكاة السريرية المفتوح (بدون أقسام)

let currentScenario = null;
let currentXP = 0;
let totalXP = 100; // يمكن تعديلها
let completedScenarios = 0;

// تحميل التقدم من localStorage
function loadProgress() {
    const savedXP = localStorage.getItem('simulatorXP');
    if (savedXP) currentXP = parseInt(savedXP);
    const savedCompleted = localStorage.getItem('simulatorCompleted');
    if (savedCompleted) completedScenarios = parseInt(savedCompleted);
    updateUI();
}

function saveProgress() {
    localStorage.setItem('simulatorXP', currentXP);
    localStorage.setItem('simulatorCompleted', completedScenarios);
}

function updateUI() {
    const xpSpan = document.getElementById('xpPoints');
    if (xpSpan) xpSpan.innerText = currentXP;
    const fill = document.getElementById('skillProgressFill');
    if (fill) {
        let percent = (currentXP / totalXP) * 100;
        fill.style.width = Math.min(100, percent) + '%';
    }
}

// عرض واجهة المحاكاة الرئيسية
function showSimulationUI() {
    const container = document.getElementById('scenarioContainer');
    const scenarioTextDiv = document.getElementById('scenarioText');
    
    // زر لبدء سيناريو جديد
    container.innerHTML = `
        <div style="text-align: center; margin: 20px 0;">
            <button id="newScenarioBtn" class="primary-btn" style="background: #2a9d8f;"><i class="fas fa-random"></i> سيناريو جديد</button>
        </div>
        <div id="answerArea" style="display: none; margin-top: 30px;">
            <h3><i class="fas fa-pen-alt"></i> تحليلك السريري</h3>
            <textarea id="traineeAnswer" rows="6" style="width:100%; padding:12px; border-radius:24px; border:1px solid #ccc;" placeholder="اكتب هنا: التشخيص، التدخل الدوائي، خطة المتابعة، التوعية للمريض..."></textarea>
            <button id="submitEvalBtn" class="primary-btn" style="margin-top:15px;"><i class="fas fa-check-circle"></i> تقديم الإجابة والتقييم</button>
            <div id="evalResult" style="margin-top:20px;"></div>
        </div>
    `;
    
    document.getElementById('newScenarioBtn').onclick = () => generateNewScenario();
    
    // إذا كان هناك سيناريو سابق معروض، نظهر منطقة الإجابة
    if (currentScenario) {
        document.getElementById('answerArea').style.display = 'block';
        document.getElementById('submitEvalBtn').onclick = () => evaluateAnswer();
    } else {
        // نولد سيناريو أول مرة تلقائياً
        generateNewScenario();
    }
}

async function generateNewScenario() {
    const scenarioTextDiv = document.getElementById('scenarioText');
    const answerArea = document.getElementById('answerArea');
    if (answerArea) answerArea.style.display = 'none';
    
    scenarioTextDiv.innerHTML = '<i class="fas fa-spinner fa-spin"></i> جاري توليد سيناريو سريري جديد...';
    
    try {
        const response = await fetch('http://localhost:3000/api/generate-scenario', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ difficulty: 'medium' })
        });
        const data = await response.json();
        currentScenario = data.scenario;
        
        // عرض السيناريو
        scenarioTextDiv.innerHTML = `
            <div style="background:#eef2f7; border-radius:28px; padding:20px;">
                <h3>📋 ${currentScenario.title}</h3>
                <p><strong>👤 المريض:</strong> ${currentScenario.patient_profile.age} سنة / ${currentScenario.patient_profile.gender}</p>
                <p><strong>🩺 التشخيصات:</strong> ${currentScenario.patient_profile.diagnoses.join(', ')}</p>
                <p><strong>💊 الأدوية:</strong> ${currentScenario.patient_profile.medications.join(', ')}</p>
                <p><strong>⚠️ الشكوى الحالية:</strong> ${currentScenario.presenting_complaint}</p>
                <p><strong>📊 التحاليل:</strong> ${JSON.stringify(currentScenario.patient_profile.lab_results)}</p>
                <hr>
                <p><i class="fas fa-lightbulb"></i> <strong>المطلوب منك:</strong> قدم تحليلاً سريرياً يشمل: التشخيص المبدئي، التدخل الدوائي المناسب، خطة المتابعة، والتوعية للمريض.</p>
            </div>
        `;
        
        // إظهار منطقة الإجابة
        if (answerArea) answerArea.style.display = 'block';
        const evalBtn = document.getElementById('submitEvalBtn');
        if (evalBtn) evalBtn.onclick = () => evaluateAnswer();
        
        // مسح نتيجة التقييم السابقة
        const evalResultDiv = document.getElementById('evalResult');
        if (evalResultDiv) evalResultDiv.innerHTML = '';
        
    } catch (error) {
        console.error(error);
        scenarioTextDiv.innerHTML = '❌ فشل في توليد السيناريو. تأكد من تشغيل الخادم (node server.js)';
    }
}

async function evaluateAnswer() {
    const answer = document.getElementById('traineeAnswer').value;
    if (!answer.trim()) {
        alert('الرجاء كتابة تحليلك قبل التقييم');
        return;
    }
    const evalDiv = document.getElementById('evalResult');
    evalDiv.innerHTML = '<i class="fas fa-spinner fa-spin"></i> جاري التقييم الذكي...';
    
    try {
        const response = await fetch('http://localhost:3000/api/evaluate-scenario', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ scenario: currentScenario, traineeAnswer: answer })
        });
        const evalData = await response.json();
        
        // عرض النتيجة
        let resultHtml = `
            <div style="background:#e8f5e9; border-radius:28px; padding:20px; margin-top:20px;">
                <h4>📊 نتيجة التقييم</h4>
                <p><strong>الدرجة الإجمالية:</strong> ${evalData.total_score} / 100</p>
                <ul>
                    <li>دقة التحليل: ${evalData.scores.correct_diagnosis}</li>
                    <li>السلامة الدوائية: ${evalData.scores.safety_check}</li>
                    <li>خطة العلاج: ${evalData.scores.treatment_plan}</li>
                    <li>تثقيف المريض: ${evalData.scores.patient_education}</li>
                </ul>
                <p><strong>📝 ملاحظات:</strong> ${evalData.feedback}</p>
                <p><strong>🔧 الإجراءات التصحيحية:</strong> ${evalData.corrective_actions.join(' - ')}</p>
                <p><strong>📚 مراجع مقترحة:</strong> ${evalData.references.join(' | ')}</p>
            </div>
        `;
        evalDiv.innerHTML = resultHtml;
        
        // منح نقاط XP (كل 10 درجات = 1 XP)
        let earnedXP = Math.floor(evalData.total_score / 10);
        if (earnedXP > 0) {
            currentXP += earnedXP;
            if (currentXP > totalXP) currentXP = totalXP;
            completedScenarios++;
            saveProgress();
            updateUI();
            
            // إشعار إضافي
            const msg = document.createElement('div');
            msg.style.background = '#c8e6df';
            msg.style.padding = '8px';
            msg.style.borderRadius = '20px';
            msg.style.marginTop = '8px';
            msg.innerText = `🎉 +${earnedXP} نقطة تدريب! مجموع نقاطك الآن ${currentXP}`;
            document.getElementById('scenarioDisplay').appendChild(msg);
            setTimeout(() => msg.remove(), 3000);
        }
        
    } catch (error) {
        console.error(error);
        evalDiv.innerHTML = '❌ حدث خطأ أثناء التقييم. تأكد من اتصال الخادم.';
    }
}

// تهيئة الصفحة: عند فتح panel المحاكاة، نعرض واجهتنا
// نفترض أن هناك حدث عند النقر على "محاكاة الأنظمة السريرية" في القائمة
// يمكننا استدعاء showSimulationUI عند ظهور panel المحاكاة.
// أفضل طريقة: مراقبة ظهور panel معين باستخدام MutationObserver أو ببساطة تعديل حدث النقر على الرابط.

document.addEventListener('DOMContentLoaded', () => {
    loadProgress();
    
    // زر الذهاب إلى المحاكاة في قائمة الصيدلاني
    const goToSimulationBtn = document.getElementById('goToSimulation');
    if (goToSimulationBtn) {
        goToSimulationBtn.addEventListener('click', () => {
            // ننتظر قليلاً حتى يظهر panel المحاكاة
            setTimeout(() => {
                if (document.getElementById('pharmacistSimulationPanel').classList.contains('active')) {
                    showSimulationUI();
                }
            }, 100);
        });
    }
    
    // أيضاً عند الضغط على زر العودة إلى القائمة، قد نحتاج لإعادة تهيئة عند العودة
    // لكن سنكتفي بالحدث أعلاه.
});