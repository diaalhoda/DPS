// === وظيفة النطق العامة ===
function speakText(text) {
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'ar-SA';
    utterance.rate = 0.9;
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(utterance);
}

// === بيانات الأدوية الوهمية (احتياطية للبحث الصوتي) ===
function mockDrugInfo(drugName) {
    const db = {
        'باراسيتامول': 'باراسيتامول: مسكن وخافض حرارة. الجرعة للبالغين 500-1000 ملغ كل 6 ساعات. يحذر في حالات أمراض الكبد.',
        'ليبريد': 'ليبريد (أتورفاستاتين): لخفض الكوليسترول. يؤخذ مساءاً. تجنب الجريب فروت. تحذير: آلام عضلية.',
        'بروفين': 'إيبوبروفين: مضاد التهاب، يفضل مع الطعام. لا يستخدم مع قرحة المعدة.',
        'اسبرين': 'أسبرين: مميع للدم، يزيد خطر النزيف. لا يعطى للأطفال دون 12 سنة.'
    };
    for(let key in db) {
        if(drugName.includes(key)) return db[key];
    }
    return `تم البحث عن: ${drugName}. استشر الصيدلي للحصول على معلومات دقيقة.`;
}

// === 1. البحث الصوتي ===
let voiceRecognition = null;
if('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    voiceRecognition = new SpeechRecognition();
    voiceRecognition.lang = 'ar-SA';
    voiceRecognition.continuous = false;
    voiceRecognition.interimResults = false;
}

const voiceBtn = document.getElementById('voiceSearchBtn');
const voiceResultDiv = document.getElementById('voiceResult');
const speakVoiceBtn = document.getElementById('speakVoiceResultBtn');
let lastVoiceText = "";

function initVoiceSearch() {
    if(!voiceBtn || !voiceRecognition) return;
    voiceBtn.replaceWith(voiceBtn.cloneNode(true));
    const newVoiceBtn = document.getElementById('voiceSearchBtn');
    if(newVoiceBtn) {
        newVoiceBtn.addEventListener('click', () => {
            voiceRecognition.start();
            voiceResultDiv.innerHTML = '<i class="fas fa-spinner fa-pulse"></i> استمع الآن...';
        });
    }
    voiceRecognition.onresult = (event) => {
        const transcript = event.results[0][0].transcript;
        lastVoiceText = transcript;
        const info = mockDrugInfo(transcript);
        voiceResultDiv.innerHTML = `<strong>🔊 نطقت: ${transcript}</strong><br>📄 ${info}`;
    };
    voiceRecognition.onerror = () => {
        voiceResultDiv.innerHTML = '❌ حدث خطأ في الميكروفون، تأكد من الأذونات.';
    };
}

if(speakVoiceBtn) {
    speakVoiceBtn.addEventListener('click', () => {
        if(lastVoiceText) {
            const textToRead = voiceResultDiv.innerText;
            speakText(textToRead);
        } else {
            speakText("لا توجد نتيجة صوتية سابقة.");
        }
    });
}

// === 2. الباركود ===
let html5QrCode;
const startBarcodeBtn = document.getElementById('startBarcodeBtn');
const barcodeResultDiv = document.getElementById('barcode-result');

function initBarcodeScanner() {
    if(!startBarcodeBtn) return;
    startBarcodeBtn.replaceWith(startBarcodeBtn.cloneNode(true));
    const newBtn = document.getElementById('startBarcodeBtn');
    if(newBtn) {
        newBtn.addEventListener('click', () => {
            if(html5QrCode) {
                html5QrCode.stop().then(() => {}).catch(() => {});
            }
            html5QrCode = new Html5Qrcode("barcode-result");
            const config = { fps: 10, qrbox: { width: 250, height: 250 } };
            html5QrCode.start({ facingMode: "environment" }, config, (decodedText) => {
                html5QrCode.stop();
                const mockMedInfo = `📦 الباركود: ${decodedText} | دواء محاكي: "أموكسيسيلين 500mg" | طريقة الاستعمال: كل 8 ساعات لمدة 7 أيام | تحذيرات: يمنع مع حساسية البنسيلين. السعر التقريبي: 12.50 دينار.`;
                barcodeResultDiv.innerHTML = `<strong>✅ نتيجة المسح:</strong><br> ${mockMedInfo}<br><button id="speakBarcodeBtn" class="secondary-btn" style="margin-top:8px;"><i class="fas fa-volume-up"></i> استماع</button>`;
                const speakBtn = document.getElementById('speakBarcodeBtn');
                if(speakBtn) speakBtn.onclick = () => speakText(mockMedInfo);
                speakText(mockMedInfo);
            }, (err) => {
                console.warn(err);
                barcodeResultDiv.innerHTML = "⚠️ لم يتم التعرف على الباركود، حاول مرة أخرى.";
            });
        });
    }
}

// === 3. Chatbot (محدث للاتصال بالخادم المحلي وقاعدة البيانات) ===
const chatBox = document.getElementById('chatBox');
const chatInput = document.getElementById('chatInput');
const sendChatBtn = document.getElementById('sendChatBtn');
const readLastBtn = document.getElementById('readLastResponseBtn');
let lastBotResponse = "";
let drugsDatabaseForChat = [];

// تحميل قاعدة البيانات المحلية (للحصول على معلومات الأدوية)
async function loadDrugsForChat() {
    try {
        const response = await fetch('js/drugsDatabase%20copy.json');
        const data = await response.json();
        drugsDatabaseForChat = data;
        console.log(`✅ تم تحميل ${drugsDatabaseForChat.length} دواء للشات بوت`);
    } catch (error) {
        console.error('⚠️ فشل تحميل قاعدة بيانات الأدوية:', error);
    }
}

// البحث المحلي في قاعدة البيانات (اختياري، يستخدم كسياق)
function searchDrugInDatabase(query) {
    const lowerQuery = query.toLowerCase();
    return drugsDatabaseForChat.filter(drug => {
        const name = (drug.drug_name || "").toLowerCase();
        const use = (drug.primary_use || "").toLowerCase();
        const atc = (drug.atc_code || "").toLowerCase();
        return name.includes(lowerQuery) || use.includes(lowerQuery) || atc.includes(lowerQuery);
    }).slice(0, 3);
}

// الاتصال بالخادم المحلي (Node.js + Gemini API)
async function askLocalServer(userMessage) {
    try {
        const response = await fetch('http://localhost:3000/api/chat', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ message: userMessage })
        });
        const data = await response.json();
        if (data.error) throw new Error(data.error);
        return data.reply;
    } catch (error) {
        console.error('❌ خطأ في الاتصال بالخادم المحلي:', error);
        return "عذراً، خدمة المساعد غير متاحة حالياً. تأكد من تشغيل الخادم (node server.js)";
    }
}

// دالة إضافة رسالة (نفس السابقة)
function addMessage(sender, text, isBot = false) {
    const msgDiv = document.createElement('div');
    msgDiv.style.margin = "10px 0";
    msgDiv.style.padding = "8px 12px";
    msgDiv.style.borderRadius = "24px";
    if(isBot) {
        msgDiv.style.background = "#e1f0ea";
        msgDiv.style.textAlign = "right";
        msgDiv.innerHTML = `<i class="fas fa-robot"></i> ${text}`;
    } else {
        msgDiv.style.background = "#d2e3fc";
        msgDiv.style.textAlign = "left";
        msgDiv.innerHTML = `<i class="fas fa-user"></i> ${text}`;
    }
    chatBox.appendChild(msgDiv);
    chatBox.scrollTop = chatBox.scrollHeight;
}

// تهيئة الشات بوت (تستدعي من main.js)
function initChatbot() {
    if(!sendChatBtn) return;
    sendChatBtn.replaceWith(sendChatBtn.cloneNode(true));
    const newSendBtn = document.getElementById('sendChatBtn');
    if(newSendBtn) {
        newSendBtn.addEventListener('click', async () => {
            const userMsg = chatInput.value.trim();
            if(!userMsg) return;
            addMessage("أنت", userMsg, false);
            
            // تحميل قاعدة البيانات (مرة واحدة)
            if (drugsDatabaseForChat.length === 0) {
                await loadDrugsForChat();
            }
            
            const response = await askLocalServer(userMsg);
            lastBotResponse = response;
            addMessage("DPS Assist (AI)", response, true);
            chatInput.value = "";
        });
    }
    if(readLastBtn) {
        readLastBtn.addEventListener('click', () => {
            if(lastBotResponse) speakText(lastBotResponse);
            else speakText("لا توجد ردود بعد، اكتب سؤالك أولاً.");
        });
    }
}

// === 4. خدمة أقرب صيدلية (نفسها بدون تغيير) ===
const findPharmaciesBtn = document.getElementById('findNearbyPharmaciesBtn');
const pharmacyMapDiv = document.getElementById('pharmacyMap');
const pharmacyListDiv = document.getElementById('pharmacyList');
let map = null;

async function fetchNearbyPharmacies(lat, lng, radiusMeters = 10000) {
    const overpassUrl = `https://overpass-api.de/api/interpreter?data=[out:json];(node["amenity"="pharmacy"](around:${radiusMeters},${lat},${lng}););out body;`;
    try {
        const response = await fetch(overpassUrl);
        const data = await response.json();
        return data.elements;
    } catch (error) {
        console.error('خطأ في جلب بيانات الصيدليات:', error);
        return [];
    }
}

function initPharmacyMap(lat, lng, pharmacies) {
    if (map) {
        map.remove();
        map = null;
    }
    pharmacyMapDiv.style.display = 'block';
    map = L.map('pharmacyMap').setView([lat, lng], 13);
    L.tileLayer('https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png', {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OSM</a> &copy; CARTO',
        subdomains: 'abcd',
        maxZoom: 20
    }).addTo(map);

    const userIcon = L.divIcon({ html: '<i class="fas fa-user-circle" style="font-size:28px; color:#2a9d8f;"></i>', iconSize: [28, 28], className: 'user-marker' });
    L.marker([lat, lng], { icon: userIcon }).addTo(map).bindPopup('📍 موقعك الحالي').openPopup();

    pharmacies.forEach(pharmacy => {
        const pharmacyIcon = L.divIcon({ html: '<i class="fas fa-store" style="font-size:22px; color:#e63946;"></i>', iconSize: [22, 22], className: 'pharmacy-marker' });
        const marker = L.marker([pharmacy.lat, pharmacy.lon], { icon: pharmacyIcon }).addTo(map);
        const distance = turf.distance([lng, lat], [pharmacy.lon, pharmacy.lat], { units: 'kilometers' }).toFixed(2);
        const name = pharmacy.tags.name || 'صيدلية';
        const address = pharmacy.tags['addr:street'] || pharmacy.tags['addr:full'] || pharmacy.tags['addr:city'] || 'عنوان غير متوفر';
        const phone = pharmacy.tags.phone ? `📞 ${pharmacy.tags.phone}<br>` : '';
        marker.bindPopup(`
            <div dir="rtl" style="font-family: Cairo, sans-serif;">
                <b>${name}</b><br>
                📍 المسافة: ${distance} كم<br>
                🏠 ${address}<br>
                ${phone}
                <button onclick="window.open('https://www.openstreetmap.org/directions?engine=graphhopper_foot&route=${lat},${lng}&to=${pharmacy.lat},${pharmacy.lon}', '_blank')" 
                    style="background:#2a9d8f; color:white; border:none; padding:5px 12px; border-radius:20px; margin-top:8px; cursor:pointer;">
                    🧭 اتجاهات
                </button>
            </div>
        `);
    });
}

function displayPharmaciesList(pharmacies, userLat, userLng, radiusKm, originalRadiusMeters) {
    if (!pharmacies.length) {
        pharmacyListDiv.innerHTML = `
            <p>❌ لم يتم العثور على صيدليات ضمن نطاق ${radiusKm} كم من موقعك.</p>
            <button id="increaseRadiusBtn" class="secondary-btn" style="margin-top:10px;">🔍 زيادة نطاق البحث إلى ${radiusKm * 2} كم</button>
        `;
        const incBtn = document.getElementById('increaseRadiusBtn');
        if (incBtn) {
            incBtn.onclick = () => handleFindPharmacies(originalRadiusMeters * 2);
        }
        return;
    }

    const withDist = pharmacies.map(p => ({
        ...p,
        distance: turf.distance([userLng, userLat], [p.lon, p.lat], { units: 'kilometers' })
    })).sort((a, b) => a.distance - b.distance);

    let html = `<h4>📋 أقرب الصيدليات (ضمن ${radiusKm} كم):</h4><ul style="list-style: none; padding: 0;">`;
    withDist.forEach(p => {
        const name = p.tags.name || 'صيدلية';
        const address = p.tags['addr:street'] || p.tags['addr:full'] || p.tags['addr:city'] || 'عنوان غير متوفر';
        const phone = p.tags.phone ? `📞 ${p.tags.phone}<br>` : '';
        html += `
            <li style="background: #f8f9fa; margin: 8px 0; padding: 12px; border-radius: 16px;">
                <strong>${name}</strong><br>
                📍 المسافة: ${p.distance.toFixed(2)} كم<br>
                🏠 ${address}<br>
                ${phone}
                <button onclick="window.open('https://www.openstreetmap.org/directions?engine=graphhopper_foot&route=${userLat},${userLng}&to=${p.lat},${p.lon}', '_blank')" 
                    style="background:#2a9d8f; color:white; border:none; padding:5px 12px; border-radius:20px; margin-top:8px; cursor:pointer;">
                    🧭 اتجاهات
                </button>
            </li>
        `;
    });
    html += '</ul>';
    pharmacyListDiv.innerHTML = html;
}

async function handleFindPharmacies(radiusMeters = 10000) {
    pharmacyListDiv.innerHTML = '<p>⏳ جاري تحديد موقعك...</p>';
    pharmacyMapDiv.style.display = 'none';

    if (!navigator.geolocation) {
        pharmacyListDiv.innerHTML = '<p>❌ متصفحك لا يدعم خاصية تحديد الموقع الجغرافي.</p>';
        return;
    }

    navigator.geolocation.getCurrentPosition(async (position) => {
        const { latitude, longitude } = position.coords;
        const radiusKm = (radiusMeters / 1000).toFixed(0);
        pharmacyListDiv.innerHTML = `<p>⏳ جاري البحث عن صيدليات ضمن نطاق ${radiusKm} كم...</p>`;
        
        const pharmacies = await fetchNearbyPharmacies(latitude, longitude, radiusMeters);
        
        if (pharmacies.length === 0) {
            displayPharmaciesList([], latitude, longitude, radiusKm, radiusMeters);
            return;
        }
        
        initPharmacyMap(latitude, longitude, pharmacies);
        displayPharmaciesList(pharmacies, latitude, longitude, radiusKm, radiusMeters);
    }, (error) => {
        let errorMessage = '❌ حدث خطأ في تحديد موقعك: ';
        switch(error.code) {
            case error.PERMISSION_DENIED: errorMessage += 'الرجاء السماح للتطبيق بالوصول إلى موقعك.'; break;
            case error.POSITION_UNAVAILABLE: errorMessage += 'معلومات الموقع غير متاحة حالياً.'; break;
            case error.TIMEOUT: errorMessage += 'انتهى وقت محاولة تحديد موقعك.'; break;
            default: errorMessage += 'خطأ غير معروف.';
        }
        pharmacyListDiv.innerHTML = `<p>${errorMessage}</p>`;
    });
}

function initPharmacyService() {
    const btn = document.getElementById('findNearbyPharmaciesBtn');
    if (!btn) return;
    const newBtn = btn.cloneNode(true);
    btn.parentNode.replaceChild(newBtn, btn);
    newBtn.addEventListener('click', () => handleFindPharmacies(10000));
}

window.initPharmacyService = initPharmacyService;

// تصدير دوال التهيئة للاستخدام من main.js
window.initVoiceSearch = initVoiceSearch;
window.initBarcodeScanner = initBarcodeScanner;
window.initChatbot = initChatbot;