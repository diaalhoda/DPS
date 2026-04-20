// server.js - كامل (شات بوت + محاكاة سريرية)
import express from 'express';
import cors from 'cors';
import Groq from 'groq-sdk';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(cors());
app.use(express.json());

const PORT = process.env.PORT || 3000;

// 🔑 مفتاح API مضمن مباشرة
const GROQ_API_KEY = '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';
const groq = new Groq({ apiKey: GROQ_API_KEY });

// ------------------- قاعدة بيانات الأدوية -------------------
let drugsDB = [];
const dbPath = path.join(__dirname, 'drugsDatabase copy.json');
try {
    const data = fs.readFileSync(dbPath, 'utf8');
    drugsDB = JSON.parse(data);
    console.log(`✅ تم تحميل ${drugsDB.length} دواء من قاعدة البيانات`);
} catch (err) {
    console.warn(`⚠️ لم يتم العثور على "drugsDatabase copy.json"، سيتم استخدام بيانات تجريبية`);
    drugsDB = [
        { drug_name: "Paracetamol", primary_use: "مسكن وخافض حرارة", warnings_ar: "لا تتجاوز الجرعة الموصى بها" },
        { drug_name: "Ibuprofen", primary_use: "مضاد التهاب ومسكن", warnings_ar: "يجب تناوله مع الطعام" }
    ];
}

// ------------------- دوال مساعدة -------------------
function searchRelevantDrugs(query, limit = 3) {
    const lowerQuery = query.toLowerCase();
    return drugsDB.filter(drug => {
        const name = (drug.drug_name || '').toLowerCase();
        const use = (drug.primary_use || '').toLowerCase();
        return name.includes(lowerQuery) || use.includes(lowerQuery);
    }).slice(0, limit);
}

function extractJSON(text) {
    let cleaned = text.replace(/```json\s*/g, '').replace(/```\s*/g, '').trim();
    const firstBrace = cleaned.indexOf('{');
    const lastBrace = cleaned.lastIndexOf('}');
    if (firstBrace !== -1 && lastBrace !== -1) {
        cleaned = cleaned.substring(firstBrace, lastBrace + 1);
    }
    try {
        return JSON.parse(cleaned);
    } catch (e) {
        console.error('فشل تحليل JSON. النص المستقبل:', text);
        throw new Error('Invalid JSON from Groq');
    }
}

function getRandomDrug() {
    if (!drugsDB.length) return null;
    const randomIndex = Math.floor(Math.random() * drugsDB.length);
    return drugsDB[randomIndex];
}

// ===================== 1. مسار الشات بوت (للمواطنين) =====================
app.post('/api/chat', async (req, res) => {
    const { message } = req.body;
    if (!message) {
        return res.status(400).json({ error: 'الرسالة مطلوبة' });
    }

    try {
        const relevantDrugs = searchRelevantDrugs(message);
        let contextText = '';
        if (relevantDrugs.length > 0) {
            contextText = 'معلومات من قاعدة البيانات:\n';
            relevantDrugs.forEach(drug => {
                contextText += `- دواء: ${drug.drug_name}\n`;
                if (drug.primary_use) contextText += `  الاستخدام: ${drug.primary_use}\n`;
                if (drug.warnings_ar) contextText += `  تحذير: ${drug.warnings_ar}\n`;
            });
        }

        const prompt = `أنت صيدلي خبير. أجب بالعربية. ${contextText ? 'استخدم المعلومات التالية: ' + contextText : ''} سؤال المستخدم: ${message}`;

        const chatCompletion = await groq.chat.completions.create({
            messages: [{ role: 'user', content: prompt }],
            model: 'llama-3.3-70b-versatile',
            temperature: 0.7,
            max_tokens: 1024,
        });

        const reply = chatCompletion.choices[0]?.message?.content || "عذرًا، لم أستطع الإجابة.";
        res.json({ reply });
    } catch (error) {
        console.error('خطأ في Groq API (شات بوت):', error);
        res.status(500).json({ reply: 'حدث خطأ في الاتصال بالمساعد الذكي. حاول مرة أخرى لاحقًا.' });
    }
});

// ===================== 2. مسار توليد سيناريو المحاكاة =====================
app.post('/api/generate-scenario', async (req, res) => {
    const { difficulty = 'medium' } = req.body;
    
    const randomDrug = getRandomDrug();
    let drugInfo = '';
    if (randomDrug) {
        drugInfo = `
        دواء مرجعي: ${randomDrug.drug_name}
        الاستخدام الرئيسي: ${randomDrug.primary_use || 'غير محدد'}
        التحذيرات: ${randomDrug.warnings_ar || 'لا توجد'}
        الآثار الجانبية الخطيرة: ${randomDrug.serious_side_effects_ar || 'لا توجد'}
        `;
    }

    const prompt = `
    أنت مصمم محاكاة سريرية للصيادلة.
    قم بإنشاء سيناريو سريري واقعي (حالة مريض) بناءً على المعلومات التالية (يمكنك الاقتباس منها أو الإلهام):
    ${drugInfo}
    
    المتطلبات:
    - اكتب السيناريو بالعربية الفصحى أو العامية المفهومة.
    - اجعل الحالة تنطوي على مشكلة دوائية (تفاعل، جرعة خاطئة، أثر جانبي، التزام، إلخ).
    - حدد عمر المريض، جنسه، تشخيصه، الأدوية التي يتناولها، والأعراض الحالية.
    - الصعوبة: ${difficulty}.
    
    أخرج النتيجة بصيغة JSON فقط (بدون أي نص إضافي) بالشكل التالي:
    {
      "title": "عنوان مختصر للحالة",
      "patient_profile": {
        "age": رقم,
        "gender": "ذكر/أنثى",
        "diagnoses": ["تشخيص1", "تشخيص2"],
        "medications": ["دواء1", "دواء2"],
        "allergies": ["لا شيء" أو "دواء معين"],
        "lab_results": {"test": "value"}
      },
      "presenting_complaint": "شكوى المريض بالتفصيل",
      "expected_actions": ["إجراء متوقع 1", "إجراء متوقع 2"],
      "common_mistakes": ["خطأ شائع 1", "خطأ شائع 2"],
      "grading_rubric": {
        "correct_diagnosis": 30,
        "safety_check": 30,
        "treatment_plan": 20,
        "patient_education": 20
      }
    }
    `;

    try {
        const chatCompletion = await groq.chat.completions.create({
            messages: [{ role: 'user', content: prompt }],
            model: 'llama-3.3-70b-versatile',
            temperature: 0.8,
            max_tokens: 1500,
        });
        let content = chatCompletion.choices[0]?.message?.content || '';
        const scenario = extractJSON(content);
        res.json({ scenario });
    } catch (error) {
        console.error('خطأ في توليد السيناريو:', error);
        // سيناريو احتياطي
        res.json({
            scenario: {
                title: "مريض يعاني من ارتفاع ضغط الدم غير المسيطر عليه",
                patient_profile: {
                    age: 60,
                    gender: "ذكر",
                    diagnoses: ["ارتفاع ضغط الدم", "السكري النوع 2"],
                    medications: ["Enalapril 20mg", "Metformin 1000mg"],
                    allergies: ["لا شيء"],
                    lab_results: { "BP": "160/95", "HbA1c": "8.2" }
                },
                presenting_complaint: "يشكو من صداع ودوخة منذ أسبوع، وقياسات الضغط مرتفعة رغم تناول الدواء بانتظام.",
                expected_actions: ["مراجعة الالتزام بالعلاج", "التأكد من عدم وجود تفاعل مع طعام", "اقتراح تعديل الجرعة بعد استشارة الطبيب"],
                common_mistakes: ["إضافة دواء آخر دون تقييم", "تجاهل تأثير الملح في الطعام"],
                grading_rubric: { correct_diagnosis: 30, safety_check: 30, treatment_plan: 20, patient_education: 20 }
            }
        });
    }
});

// ===================== 3. مسار تقييم إجابة المتدرب =====================
app.post('/api/evaluate-scenario', async (req, res) => {
    const { scenario, traineeAnswer } = req.body;
    if (!scenario || !traineeAnswer) {
        return res.status(400).json({ error: 'السيناريو والإجابة مطلوبان' });
    }

    const rubric = scenario.grading_rubric || {
        correct_diagnosis: 30,
        safety_check: 30,
        treatment_plan: 20,
        patient_education: 20
    };

    let drugContext = '';
    if (scenario.patient_profile && scenario.patient_profile.medications) {
        const mentionedDrugs = scenario.patient_profile.medications.filter(med => med !== 'لا شيء');
        if (mentionedDrugs.length) {
            drugContext = '\nمعلومات إضافية عن الأدوية من قاعدة البيانات:\n';
            for (let med of mentionedDrugs) {
                const found = drugsDB.find(d => d.drug_name.toLowerCase().includes(med.toLowerCase().split(' ')[0]));
                if (found) {
                    drugContext += `- ${found.drug_name}: ${found.warnings_ar || ''} ${found.serious_side_effects_ar || ''}\n`;
                }
            }
        }
    }

    const prompt = `
    أنت أستاذ صيدلة سريرية. قم بتقييم إجابة المتدرب بدقة وفق المعايير التالية.

    السيناريو:
    العنوان: ${scenario.title}
    شكوى المريض: ${scenario.presenting_complaint}
    الملف الشخصي: ${JSON.stringify(scenario.patient_profile)}
    
    الإجراءات المتوقعة (نموذجية): ${scenario.expected_actions.join(', ')}
    الأخطاء الشائعة: ${scenario.common_mistakes.join(', ')}
    ${drugContext}
    
    إجابة المتدرب:
    "${traineeAnswer}"
    
    معايير التقييم (درجة كل معيار من 0 إلى الحد المذكور):
    - دقة التحليل (التشخيص الصحيح): ${rubric.correct_diagnosis} درجة
    - مراعاة السلامة الدوائية والتفاعلات: ${rubric.safety_check} درجة
    - خطة التدخل الدوائي: ${rubric.treatment_plan} درجة
    - تثقيف المريض: ${rubric.patient_education} درجة
    
    أخرج النتيجة بصيغة JSON فقط (بدون أي نص إضافي) بالشكل التالي:
    {
      "total_score": مجموع الدرجات,
      "scores": {
        "correct_diagnosis": رقم,
        "safety_check": رقم,
        "treatment_plan": رقم,
        "patient_education": رقم
      },
      "feedback": "ملاحظات تفصيلية بالعربية عن نقاط القوة والضعف",
      "corrective_actions": ["نصيحة 1", "نصيحة 2"],
      "references": ["مرجع 1", "مرجع 2"]
    }
    `;

    try {
        const chatCompletion = await groq.chat.completions.create({
            messages: [{ role: 'user', content: prompt }],
            model: 'llama-3.3-70b-versatile',
            temperature: 0.3,
            max_tokens: 1200,
        });
        let content = chatCompletion.choices[0]?.message?.content || '';
        const evaluation = extractJSON(content);
        res.json(evaluation);
    } catch (error) {
        console.error('خطأ في التقييم:', error);
        res.json({
            total_score: 50,
            scores: {
                correct_diagnosis: 15,
                safety_check: 15,
                treatment_plan: 10,
                patient_education: 10
            },
            feedback: "حدث خطأ تقني في تحليل الإجابة. حاول مرة أخرى أو راجع صيغة إجابتك.",
            corrective_actions: ["تأكد من كتابة تحليل مفصل (تشخيص، تدخل دوائي، متابعة، توعية)"],
            references: ["استشر الطبيب أو الصيدلي"]
        });
    }
});

// تشغيل الخادم
app.listen(PORT, () => {
    console.log(`🚀 خادم متكامل (شات بوت + محاكاة) يعمل على http://localhost:${PORT}`);
});