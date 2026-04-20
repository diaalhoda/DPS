// إضافة الخلفية المتحركة
function addAnimatedBackground() {
    const homeBg = document.createElement('div');
    homeBg.className = 'home-bg';
    const waves = document.createElement('div');
    waves.className = 'waves-bg';
    waves.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1440 320" preserveAspectRatio="none">
        <path fill="#a2d9ff" fill-opacity="0.6" d="M0,192L48,197.3C96,203,192,213,288,208C384,203,480,181,576,176C672,171,768,181,864,197.3C960,213,1056,235,1152,234.7C1248,235,1344,213,1392,202.7L1440,192L1440,320L1392,320C1344,320,1248,320,1152,320C1056,320,960,320,864,320C768,320,672,320,576,320C480,320,384,320,288,320C192,320,96,320,48,320L0,320Z"></path>
        <path fill="#7ac4ff" fill-opacity="0.4" d="M0,224L48,213.3C96,203,192,181,288,176C384,171,480,181,576,208C672,235,768,277,864,272C960,267,1056,213,1152,192C1248,171,1344,181,1392,186.7L1440,192L1440,320L1392,320C1344,320,1248,320,1152,320C1056,320,960,320,864,320C768,320,672,320,576,320C480,320,384,320,288,320C192,320,96,320,48,320L0,320Z"></path>
    </svg>`;
    document.body.insertBefore(homeBg, document.body.firstChild);
    document.body.insertBefore(waves, document.body.firstChild);
}

// التنقل الرئيسي
const homePanel = document.getElementById('homePanel');
const pharmacistPanel = document.getElementById('pharmacistPanel');
const citizenPanel = document.getElementById('citizenPanel');
const citizenVoicePanel = document.getElementById('citizenVoicePanel');
const citizenBarcodePanel = document.getElementById('citizenBarcodePanel');
const citizenChatPanel = document.getElementById('citizenChatPanel');
const citizenPharmacyPanel = document.getElementById('citizenPharmacyPanel');

// لوحات الصيدلاني الفرعية
const pharmacistVirtualPanel = document.getElementById('pharmacistVirtualPanel');
const pharmacistSimulationPanel = document.getElementById('pharmacistSimulationPanel');
const pharmacistQuizPanel = document.getElementById('pharmacistQuizPanel');
const pharmacistMenuPanel = document.getElementById('pharmacistPanel');

function showPanel(panelToShow) {
    // تنظيف صفحة الصيدليات إذا كنا نغادرها
    const activePanel = document.querySelector('.panel.active');
    if (activePanel && activePanel.id === 'citizenPharmacyPanel' && window.cleanupPharmacyService) {
        window.cleanupPharmacyService();
    }
    
    // إخفاء جميع اللوحات الرئيسية والفرعية
    homePanel.classList.remove('active');
    pharmacistPanel.classList.remove('active');
    citizenPanel.classList.remove('active');
    citizenVoicePanel.classList.remove('active');
    citizenBarcodePanel.classList.remove('active');
    citizenChatPanel.classList.remove('active');
    if (citizenPharmacyPanel) citizenPharmacyPanel.classList.remove('active');
    if (pharmacistVirtualPanel) pharmacistVirtualPanel.classList.remove('active');
    if (pharmacistSimulationPanel) pharmacistSimulationPanel.classList.remove('active');
    if (pharmacistQuizPanel) pharmacistQuizPanel.classList.remove('active');
    
    panelToShow.classList.add('active');
}

// ========================
// أحداث المواطن
// ========================
document.getElementById('goToVoiceService')?.addEventListener('click', () => {
    showPanel(citizenVoicePanel);
    if(window.initVoiceSearch) window.initVoiceSearch();
});
document.getElementById('goToBarcodeService')?.addEventListener('click', () => {
    showPanel(citizenBarcodePanel);
    if(window.initBarcodeScanner) window.initBarcodeScanner();
});
document.getElementById('goToChatService')?.addEventListener('click', () => {
    showPanel(citizenChatPanel);
    if(window.initChatbot) window.initChatbot();
});
document.getElementById('goToPharmacyService')?.addEventListener('click', () => {
    showPanel(citizenPharmacyPanel);
    if(window.initPharmacyService) window.initPharmacyService();
});

document.querySelectorAll('.back-to-citizen-menu').forEach(btn => {
    btn.addEventListener('click', () => {
        const activePanel = document.querySelector('.panel.active');
        if (activePanel && activePanel.id === 'citizenPharmacyPanel' && window.cleanupPharmacyService) {
            window.cleanupPharmacyService();
        }
        showPanel(citizenPanel);
    });
});

// ========================
// أحداث الصيدلاني
// ========================
document.getElementById('pharmacistGateBtn')?.addEventListener('click', () => {
    showPanel(pharmacistMenuPanel);
});

// الصيدلية الافتراضية
document.getElementById('goToVirtualPharmacy')?.addEventListener('click', () => {
    showPanel(pharmacistVirtualPanel);
    if (window.initVirtualPharmacy) window.initVirtualPharmacy();
});

// محاكاة الأنظمة السريرية (تم إضافة initSimulation)
document.getElementById('goToSimulation')?.addEventListener('click', () => {
    showPanel(pharmacistSimulationPanel);
    if (typeof renderSystems === 'function') renderSystems();
    if (typeof updateSkillTracking === 'function') updateSkillTracking();
    if (typeof initSimulation === 'function') initSimulation();   // ⬅️ هذا هو التعديل
});

// اختبار المعرفة الدوائية
document.getElementById('goToQuiz')?.addEventListener('click', () => {
    showPanel(pharmacistQuizPanel);
    if (window.initQuiz) window.initQuiz();
});

// أزرار العودة للقائمة الرئيسية للصيدلاني
document.querySelectorAll('.back-to-pharmacist-menu').forEach(btn => {
    btn.addEventListener('click', () => showPanel(pharmacistMenuPanel));
});

document.getElementById('backHomeFromPharmacistMenu')?.addEventListener('click', () => showPanel(homePanel));

// ========================
// أحداث عامة
// ========================
document.getElementById('citizenGateBtn')?.addEventListener('click', () => showPanel(citizenPanel));
document.getElementById('backHomeFromPharma')?.addEventListener('click', () => showPanel(homePanel));
document.getElementById('backHomeFromCitizen')?.addEventListener('click', () => showPanel(homePanel));

// إزالة splash
setTimeout(() => {
    const splash = document.getElementById('splashScreen');
    if(splash) {
        splash.style.opacity = '0';
        setTimeout(() => { splash.style.display = 'none'; }, 600);
    }
}, 2000);

addAnimatedBackground();

// في حال تحميل الصفحة (لن يحدث لأن اللوحة غير نشطة)
if(document.getElementById('systemsGrid')) {
    renderSystems();
    updateSkillTracking();
}