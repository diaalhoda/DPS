// virtualPharmacy.js - نسخة مرنة مع دعم كامل للأعمدة المطلوبة
// تم التعديل لمعالجة المسافات الزائدة في أسماء الحقول مثل "Active Ingredients "

let allDrugs = [];
let currentFilters = { search: '', class: '', company: '' };
let sortBy = 'name';

// دالة ذكية لاستخراج الحقل من الدواء بغض النظر عن المسافات أو اختلاف الحروف
function getDrugField(drug, fieldName) {
    if (!drug) return '';
    
    // إنشاء نسخة من الدواء بمفاتيح cleaned (إزالة المسافات من بداية ونهاية المفتاح)
    const cleanedDrug = {};
    for (let key in drug) {
        if (drug.hasOwnProperty(key)) {
            const cleanKey = key.trim(); // إزالة المسافات من البداية والنهاية
            cleanedDrug[cleanKey] = drug[key];
        }
    }
    
    // قائمة بالأسماء البديلة لكل حقل
    const aliases = {
        'tradeName': ['Trade Name', 'TradeName', 'trade name', 'Trade_Name', 'Trade-Name'],
        'store': ['Store', 'store', 'STOR', 'Store Name', 'StoreName'],
        'company': ['Company', 'company', 'Manufacturer', 'Manufacturer Name', 'COMPANY'],
        'activeIng': ['Active Ingredients', 'ActiveIngredients', 'Active Ingredient', 'active ingredients', 'Active_Ingredients', 'Active-Ingredients'],
        'atcCode': ['ATCCODE', 'ATC Code', 'AtcCode', 'atc', 'ATC', 'ATC_Code'],
        'class': ['Class', 'class', 'Category', 'category', 'Drug Class', 'Therapeutic Class'],
        'column1': ['Column1', 'column1', 'COL1', 'Extra', 'Notes']
    };
    
    const possibleNames = aliases[fieldName] || [fieldName];
    for (let name of possibleNames) {
        if (cleanedDrug[name] !== undefined && cleanedDrug[name] !== null && cleanedDrug[name] !== '') {
            return String(cleanedDrug[name]).trim();
        }
    }
    return '';
}

// دالة مساعدة لتشفير النص
function escapeHtml(str) {
    if (!str) return '';
    return str.replace(/[&<>]/g, function(m) {
        if (m === '&') return '&amp;';
        if (m === '<') return '&lt;';
        if (m === '>') return '&gt;';
        return m;
    });
}

// استخراج القيم الفريدة لحقل معين
function getUniqueValues(field) {
    const values = new Set();
    allDrugs.forEach(drug => {
        let val = getDrugField(drug, field);
        if (val) values.add(val);
    });
    return Array.from(values).sort();
}

// بناء واجهة التصفية
function buildFilterUI() {
    const container = document.getElementById('filterContainer');
    if (!container) return;
    
    const classes = getUniqueValues('class');
    const companies = getUniqueValues('company');
    
    let html = `
        <div style="display: flex; flex-wrap: wrap; gap: 15px; align-items: flex-end; background: #fff; padding: 15px; border-radius: 28px; margin-bottom: 20px; box-shadow: 0 2px 8px rgba(0,0,0,0.05);">
            <div style="flex: 2; min-width: 200px;">
                <label style="font-size: 0.8rem; color: #2c3e50;">🔍 بحث عام</label>
                <input type="text" id="filterSearch" placeholder="اسم الدواء، المادة الفعالة، ATC..." style="width: 100%; padding: 8px 12px; border-radius: 40px; border: 1px solid #ccc;">
            </div>
            <div style="flex: 1; min-width: 180px;">
                <label style="font-size: 0.8rem; color: #2c3e50;">📂 الفئة العلاجية (Class)</label>
                <select id="filterClass" style="width: 100%; padding: 8px 12px; border-radius: 40px; border: 1px solid #ccc;">
                    <option value="">الكل</option>
                    ${classes.map(c => `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`).join('')}
                </select>
            </div>
            <div style="flex: 1; min-width: 180px;">
                <label style="font-size: 0.8rem; color: #2c3e50;">🏭 الشركة المصنعة</label>
                <select id="filterCompany" style="width: 100%; padding: 8px 12px; border-radius: 40px; border: 1px solid #ccc;">
                    <option value="">الكل</option>
                    ${companies.map(c => `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`).join('')}
                </select>
            </div>
            <div style="flex: 0.5;">
                <label style="font-size: 0.8rem; color: #2c3e50;">📊 ترتيب حسب</label>
                <select id="sortBy" style="width: 100%; padding: 8px 12px; border-radius: 40px; border: 1px solid #ccc;">
                    <option value="name">الاسم التجاري</option>
                    <option value="atc">رمز ATC</option>
                </select>
            </div>
            <div>
                <button id="resetFiltersBtn" style="background: #e67e22; color: white; border: none; padding: 8px 20px; border-radius: 40px; cursor: pointer;">🗑️ إعادة تعيين</button>
            </div>
        </div>
    `;
    container.innerHTML = html;
    
    document.getElementById('filterSearch').addEventListener('input', (e) => { currentFilters.search = e.target.value; applyFilters(); });
    document.getElementById('filterClass').addEventListener('change', (e) => { currentFilters.class = e.target.value; applyFilters(); });
    document.getElementById('filterCompany').addEventListener('change', (e) => { currentFilters.company = e.target.value; applyFilters(); });
    document.getElementById('sortBy').addEventListener('change', (e) => { sortBy = e.target.value; applyFilters(); });
    document.getElementById('resetFiltersBtn').addEventListener('click', () => {
        document.getElementById('filterSearch').value = '';
        document.getElementById('filterClass').value = '';
        document.getElementById('filterCompany').value = '';
        currentFilters = { search: '', class: '', company: '' };
        applyFilters();
    });
}

// تصفية وترتيب الأدوية
function filterAndSortDrugs() {
    let filtered = [...allDrugs];
    if (currentFilters.search.trim()) {
        const term = currentFilters.search.toLowerCase();
        filtered = filtered.filter(drug => {
            return getDrugField(drug, 'tradeName').toLowerCase().includes(term) ||
                   getDrugField(drug, 'activeIng').toLowerCase().includes(term) ||
                   getDrugField(drug, 'atcCode').toLowerCase().includes(term) ||
                   getDrugField(drug, 'company').toLowerCase().includes(term) ||
                   getDrugField(drug, 'store').toLowerCase().includes(term);
        });
    }
    if (currentFilters.class) {
        filtered = filtered.filter(drug => getDrugField(drug, 'class') === currentFilters.class);
    }
    if (currentFilters.company) {
        filtered = filtered.filter(drug => getDrugField(drug, 'company') === currentFilters.company);
    }
    if (sortBy === 'name') {
        filtered.sort((a,b) => getDrugField(a, 'tradeName').localeCompare(getDrugField(b, 'tradeName')));
    } else if (sortBy === 'atc') {
        filtered.sort((a,b) => getDrugField(a, 'atcCode').localeCompare(getDrugField(b, 'atcCode')));
    }
    return filtered;
}

// عرض الأدوية على شكل بطاقات
function displayDrugs(drugs) {
    const container = document.getElementById('virtualPharmacyContainer');
    if (!container) return;
    if (!drugs || drugs.length === 0) {
        container.innerHTML = '<div style="text-align: center; color: #7f8c8d;">⚠️ لا توجد أدوية تطابق المعايير.</div>';
        document.getElementById('drugsCountStatus').innerHTML = `(0)`;
        return;
    }
    document.getElementById('drugsCountStatus').innerHTML = `(${drugs.length})`;
    
    let html = '<div style="display: flex; flex-wrap: wrap; gap: 16px; justify-content: flex-start;">';
    drugs.forEach((drug, idx) => {
        const tradeName = getDrugField(drug, 'tradeName') || "غير معروف";
        const activeIng = getDrugField(drug, 'activeIng');
        const company = getDrugField(drug, 'company');
        const store = getDrugField(drug, 'store');
        const atcCode = getDrugField(drug, 'atcCode');
        const drugClass = getDrugField(drug, 'class');
        
        html += `
            <div class="drug-card" data-idx="${idx}" style="background: #f8f9fa; border-radius: 20px; padding: 12px 15px; width: calc(25% - 16px); min-width: 220px; box-shadow: 0 2px 8px rgba(0,0,0,0.08); cursor: pointer; transition: transform 0.2s;">
                <strong style="font-size: 1.05rem;">${escapeHtml(tradeName)}</strong><br>
                ${activeIng ? `<small style="color: #4a6a7a;">💊 المادة الفعالة: ${escapeHtml(activeIng)}</small><br>` : '<small style="color: #999;">💊 المادة الفعالة: غير متوفر</small><br>'}
                <small>🏭 ${escapeHtml(company)}</small><br>
                <small>📦 الوكيل: ${escapeHtml(store)}</small>
                ${atcCode ? `<small><br>🔖 ATC: ${escapeHtml(atcCode)}</small>` : ''}
                ${drugClass ? `<small><br>📚 الفئة: ${escapeHtml(drugClass)}</small>` : ''}
                <div style="margin-top: 8px;"><span style="background: #2a9d8f20; color: #1a6b5e; padding: 2px 8px; border-radius: 20px; font-size: 0.7rem;">🔍 اضغط للتفاصيل</span></div>
            </div>
        `;
    });
    html += '</div>';
    container.innerHTML = html;
    
    // ربط حدث النقر على البطاقات
    document.querySelectorAll('.drug-card').forEach(card => {
        card.addEventListener('click', () => {
            const idx = parseInt(card.getAttribute('data-idx'));
            const filtered = filterAndSortDrugs();
            const drug = filtered[idx];
            if (drug) showDrugInfoModal(drug);
        });
    });
}

// نافذة معلومات تعليمية
function showDrugInfoModal(drug) {
    const tradeName = getDrugField(drug, 'tradeName');
    const activeIng = getDrugField(drug, 'activeIng');
    const atcCode = getDrugField(drug, 'atcCode');
    const drugClass = getDrugField(drug, 'class');
    const company = getDrugField(drug, 'company');
    const store = getDrugField(drug, 'store');
    
    let educationalText = "";
    const lowerClass = drugClass.toLowerCase();
    if (lowerClass.includes("antiinfective") || lowerClass.includes("مضاد")) {
        educationalText = "🧫 مضاد للعدوى: يستخدم لعلاج الالتهابات البكتيرية أو الفطرية. يجب استخدامه حسب توجيهات الطبيب.";
    } else if (lowerClass.includes("antiacid") || lowerClass.includes("حموضة")) {
        educationalText = "🍽️ مضاد للحموضة: يعمل على معادلة حمض المعدة، يخفف من حرقة المعدة وعسر الهضم.";
    } else if (lowerClass.includes("analgesic") || lowerClass.includes("مسكن")) {
        educationalText = "💊 مسكن للألم: يستخدم لتخفيف الآلام المختلفة. اتبع الجرعة الموصى بها.";
    } else {
        educationalText = "ℹ️ هذا الدواء يستخدم لعلاج الحالات المرتبطة بفئته العلاجية. استشر الصيدلي أو الطبيب قبل الاستخدام.";
    }
    
    const modal = document.createElement('div');
    modal.style.position = 'fixed';
    modal.style.top = '0';
    modal.style.left = '0';
    modal.style.width = '100%';
    modal.style.height = '100%';
    modal.style.backgroundColor = 'rgba(0,0,0,0.5)';
    modal.style.display = 'flex';
    modal.style.alignItems = 'center';
    modal.style.justifyContent = 'center';
    modal.style.zIndex = '10000';
    modal.innerHTML = `
        <div style="background: white; border-radius: 32px; max-width: 500px; width: 90%; padding: 24px; position: relative; direction: rtl;">
            <button class="closeModalBtn" style="position: absolute; left: 16px; top: 16px; background: none; border: none; font-size: 1.5rem; cursor: pointer;">&times;</button>
            <h3 style="color: #2a9d8f;">📘 معلومات تعليمية عن الدواء</h3>
            <p><strong>${escapeHtml(tradeName)}</strong></p>
            <p>💊 المادة الفعالة: ${escapeHtml(activeIng) || "غير متوفر"}</p>
            <p>🔖 رمز ATC: ${escapeHtml(atcCode) || "غير متوفر"}</p>
            <p>📂 الفئة العلاجية: ${escapeHtml(drugClass) || "غير متوفر"}</p>
            <p>🏭 الشركة المصنعة: ${escapeHtml(company)}</p>
            <p>📦 الوكيل: ${escapeHtml(store)}</p>
            <hr>
            <div style="background: #eef5ff; padding: 12px; border-radius: 20px;">
                <i class="fas fa-graduation-cap"></i> <strong>معلومة تعليمية:</strong><br>
                ${educationalText}
            </div>
            <button class="closeModalAction" style="background: #2a9d8f; color: white; border: none; padding: 8px 20px; border-radius: 40px; margin-top: 20px; width: 100%; cursor: pointer;">إغلاق</button>
        </div>
    `;
    document.body.appendChild(modal);
    const close = () => modal.remove();
    modal.querySelectorAll('.closeModalBtn, .closeModalAction').forEach(btn => btn.addEventListener('click', close));
    modal.addEventListener('click', (e) => { if (e.target === modal) close(); });
}

function applyFilters() {
    const filtered = filterAndSortDrugs();
    displayDrugs(filtered);
}

// تحميل قاعدة البيانات من ملف JSON
async function loadDrugsDatabase() {
    const container = document.getElementById('virtualPharmacyContainer');
    if (container) container.innerHTML = '<div style="text-align: center;"><i class="fas fa-spinner fa-pulse"></i> جاري تحميل قاعدة البيانات...</div>';
    try {
        const response = await fetch('js/drugsDatabase.json');
        if (!response.ok) throw new Error(`HTTP ${response.status} - ${response.statusText}`);
        const drugs = await response.json();
        if (!drugs || drugs.length === 0) {
            displayDrugs([]);
            return;
        }
        allDrugs = drugs;
        buildFilterUI();
        applyFilters();
    } catch (error) {
        console.error('خطأ في تحميل قاعدة البيانات:', error);
        if (container) {
            container.innerHTML = `<div style="text-align: center; color: red; padding: 20px;">
                ❌ فشل تحميل قاعدة البيانات.<br>
                تأكد من وجود ملف <strong>js/drugsDatabase.json</strong> وصحة محتواه.<br>
                التفاصيل: ${error.message}
            </div>`;
        }
        document.getElementById('drugsCountStatus').innerHTML = `(خطأ)`;
    }
}

async function initVirtualPharmacy() {
    await loadDrugsDatabase();
}

window.initVirtualPharmacy = initVirtualPharmacy;