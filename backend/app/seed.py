import json
from datetime import date, datetime, timedelta

from . import models, security
from .database import SessionLocal


def run():
    db = SessionLocal()
    try:
        if db.query(models.User).first():
            if not db.query(models.User).filter_by(email="patient@carelink.tn").first():
                db.add(models.User(
                    email="patient@carelink.tn", full_name="Nour Ben Salem",
                    role="patient", hashed_password=security.hash_password("patient123")))
                db.commit()
            return  # already seeded

        # ─── Users ────────────────────────────────────────────────────────
        admin = models.User(
            email="admin@carelink.tn", full_name="Mariem Khalil",
            role="admin", hashed_password=security.hash_password("admin123"))
        patient_demo = models.User(
            email="patient@carelink.tn", full_name="Nour Ben Salem",
            role="patient", hashed_password=security.hash_password("patient123"))
        cardio = models.User(
            email="salma@carelink.tn", full_name="Dr. Salma Riahi",
            role="doctor", specialty="Cardiologie",
            phone="+216 71 234 567", address="12 Av. Habib Bourguiba, Tunis",
            hashed_password=security.hash_password("doctor123"))
        neuro = models.User(
            email="anis@carelink.tn", full_name="Dr. Anis Trabelsi",
            role="doctor", specialty="Neurologie",
            phone="+216 73 456 789", address="Rue Ibn Khaldoun, Sfax",
            hashed_password=security.hash_password("doctor123"))
        gp = models.User(
            email="mehdi@carelink.tn", full_name="Dr. Mehdi Gharbi",
            role="doctor", specialty="Médecine générale",
            phone="+216 75 678 901", address="Avenue de Carthage, Sousse",
            hashed_password=security.hash_password("doctor123"))
        radio = models.User(
            email="ines@carelink.tn", full_name="Dr. Inès Boukadida",
            role="doctor", specialty="Radiologie",
            phone="+216 74 321 098", address="Clinique Pasteur, Tunis",
            hashed_password=security.hash_password("doctor123"))
        db.add_all([admin, patient_demo, cardio, neuro, gp, radio])
        db.commit()

        # ─── Specialties & exam types ──────────────────────────────────────
        for s in ["Cardiologie", "Neurologie", "Radiologie", "Médecine générale",
                  "Dermatologie", "Ophtalmologie", "Pédiatrie", "Gynécologie"]:
            db.add(models.Specialty(name=s))
        db.add_all([
            models.ExamType(name="Examen cardiaque",       specialty="Cardiologie"),
            models.ExamType(name="ECG",                    specialty="Cardiologie"),
            models.ExamType(name="Échocardiographie",      specialty="Cardiologie"),
            models.ExamType(name="Holter ECG 24h",         specialty="Cardiologie"),
            models.ExamType(name="Examen neurologique",    specialty="Neurologie"),
            models.ExamType(name="EEG",                    specialty="Neurologie"),
            models.ExamType(name="IRM cérébrale",          specialty="Neurologie"),
            models.ExamType(name="IRM",                    specialty="Radiologie"),
            models.ExamType(name="Radio thorax",           specialty="Radiologie"),
            models.ExamType(name="Scanner abdominal",      specialty="Radiologie"),
            models.ExamType(name="Bilan sanguin complet",  specialty="Médecine générale"),
            models.ExamType(name="Consultation de suivi",  specialty="Médecine générale"),
        ])
        db.commit()

        # ─── Patients (assigned to Dr. Riahi / cardio) ────────────────────
        patients = [
            models.Patient(first_name="Fatma",    last_name="Belhadj",
                birth_date=date(1971, 4, 12), sex="F",
                condition="HTA · suspicion arythmie", insurance_regime="CNAM",
                status="active", doctor_id=cardio.id),
            models.Patient(first_name="Youssef",  last_name="Mansour",
                birth_date=date(1987, 9, 3), sex="M",
                condition="Migraines chroniques · suivi neuro",
                insurance_regime="STAR", status="exam", doctor_id=cardio.id),
            models.Patient(first_name="Hela",     last_name="Khelifi",
                birth_date=date(1997, 1, 21), sex="F",
                condition="Diabète type 2 — suivi glycémique",
                status="stable", doctor_id=cardio.id),
            models.Patient(first_name="Mohamed",  last_name="Ben Ali",
                birth_date=date(1958, 7, 14), sex="M",
                condition="Insuffisance cardiaque congestive",
                insurance_regime="CNAM", status="active", doctor_id=cardio.id),
            models.Patient(first_name="Amira",    last_name="Chaouachi",
                birth_date=date(1983, 3, 28), sex="F",
                condition="Hypertension artérielle essentielle",
                insurance_regime="Allianz", status="active", doctor_id=cardio.id),
            models.Patient(first_name="Tarek",    last_name="Haddad",
                birth_date=date(1975, 11, 5), sex="M",
                condition="Arythmie — flutter auriculaire",
                insurance_regime="GAT", status="active", doctor_id=cardio.id),
            models.Patient(first_name="Sonia",    last_name="Mrad",
                birth_date=date(1966, 6, 17), sex="F",
                condition="Angine de poitrine stable",
                insurance_regime="CNAM", status="stable", doctor_id=cardio.id),
            models.Patient(first_name="Khaled",   last_name="Bouchriha",
                birth_date=date(1991, 2, 9), sex="M",
                condition="Dyslipidémie — LDL élevé",
                status="exam", doctor_id=cardio.id),
            models.Patient(first_name="Rim",      last_name="Zouari",
                birth_date=date(1979, 8, 30), sex="F",
                condition="Valvulopathie mitrale légère",
                insurance_regime="STAR", status="active", doctor_id=cardio.id),
            models.Patient(first_name="Bilel",    last_name="Jomaa",
                birth_date=date(2001, 12, 3), sex="M",
                condition="Palpitations — investigation en cours",
                status="exam", doctor_id=cardio.id),
        ]
        db.add_all(patients)
        db.commit()
        p1, p2, p3, p4, p5, p6, p7, p8, p9, p10 = patients

        # ─── Clinical series ───────────────────────────────────────────────
        base = datetime.utcnow() - timedelta(days=56)
        for i, (g, w, t) in enumerate([
            (1.30, 74.0, 150), (1.25, 73.5, 148), (1.22, 73.0, 145),
            (1.18, 72.5, 142), (1.15, 72.0, 140), (1.12, 71.5, 138),
            (1.10, 71.0, 135), (1.08, 70.5, 132),
        ]):
            d = base + timedelta(days=i * 7)
            db.add(models.ClinicalRecord(patient_id=p1.id, metric="glycemia",       value=g, unit="g/L",  recorded_at=d))
            db.add(models.ClinicalRecord(patient_id=p1.id, metric="weight",         value=w, unit="kg",   recorded_at=d))
            db.add(models.ClinicalRecord(patient_id=p1.id, metric="blood_pressure", value=t, unit="mmHg", recorded_at=d))

        for i, (g, w) in enumerate([(1.95, 92), (1.88, 91), (1.80, 90), (1.75, 89.5)]):
            d = base + timedelta(days=i * 14)
            db.add(models.ClinicalRecord(patient_id=p3.id, metric="glycemia", value=g, unit="g/L",  recorded_at=d))
            db.add(models.ClinicalRecord(patient_id=p3.id, metric="weight",   value=w, unit="kg",   recorded_at=d))

        for i, bp in enumerate([165, 160, 158, 155, 150, 148]):
            d = base + timedelta(days=i * 10)
            db.add(models.ClinicalRecord(patient_id=p4.id, metric="blood_pressure", value=bp, unit="mmHg", recorded_at=d))

        db.commit()

        # ─── History entries ───────────────────────────────────────────────
        db.add_all([
            models.HistoryEntry(patient_id=p1.id, author_id=gp.id,
                title="Création du dossier patient",
                detail="Patient enregistrée par Dr. Mehdi Gharbi suite à une consultation au cabinet."),
            models.HistoryEntry(patient_id=p1.id, author_id=cardio.id,
                title="Consultation initiale — Cardiologie",
                detail="Patient référée pour suspicion d'arythmie. ECG et Holter prescrit. Tension 150/92 mmHg."),
            models.HistoryEntry(patient_id=p1.id, author_id=cardio.id,
                title="Résultats ECG reçus",
                detail="Légère arythmie sinusale. Pas de bloc de branche. Amlodipine maintenue.",
                is_draft=False),
            models.HistoryEntry(patient_id=p1.id, author_id=cardio.id,
                title="Observation de suivi — à valider", is_draft=True,
                detail="Patiente signale vertiges matinaux. Tension à surveiller de près."),

            models.HistoryEntry(patient_id=p2.id, author_id=neuro.id,
                title="Bilan migraineux complet",
                detail="3 crises/mois, durée 12–24h. IRM prescrite pour éliminer cause organique."),

            models.HistoryEntry(patient_id=p4.id, author_id=cardio.id,
                title="Admission pour décompensation cardiaque",
                detail="Œdèmes des membres inférieurs. BNP élevé (850 pg/mL). Furosémide IV, surveillance rapprochée."),
            models.HistoryEntry(patient_id=p4.id, author_id=cardio.id,
                title="Amélioration clinique — sortie prévue",
                detail="BNP normalisé (230 pg/mL). Marche 200m sans dyspnée. Adapté traitement oral."),
        ])

        # ─── Exams ────────────────────────────────────────────────────────
        db.add_all([
            models.Exam(patient_id=p1.id, exam_type="Examen cardiaque",  specialty="Cardiologie",
                assigned_doctor_id=cardio.id, status="done"),
            models.Exam(patient_id=p1.id, exam_type="Holter ECG 24h",    specialty="Cardiologie",
                assigned_doctor_id=cardio.id, status="in_progress"),
            models.Exam(patient_id=p2.id, exam_type="Examen neurologique", specialty="Neurologie",
                status="to_do"),
            models.Exam(patient_id=p2.id, exam_type="IRM cérébrale",     specialty="Radiologie",
                assigned_doctor_id=radio.id, status="in_progress"),
            models.Exam(patient_id=p4.id, exam_type="Échocardiographie", specialty="Cardiologie",
                assigned_doctor_id=cardio.id, status="done"),
            models.Exam(patient_id=p6.id, exam_type="ECG",               specialty="Cardiologie",
                status="to_do"),
            models.Exam(patient_id=p8.id, exam_type="Bilan sanguin complet", specialty="Médecine générale",
                assigned_doctor_id=gp.id, status="in_progress"),
            models.Exam(patient_id=p10.id, exam_type="Holter ECG 24h",   specialty="Cardiologie",
                status="to_do"),
        ])

        # ─── Prescription templates ────────────────────────────────────────
        tpl_hta = models.PrescriptionTemplate(
            doctor_id=cardio.id, name="HTA — Suivi standard",
            lines=json.dumps([
                "Amlodipine 5 mg · 1 cp/j · 90 jours",
                "Bisoprolol 5 mg · 1 cp/j (matin) · 90 jours",
                "Régime hyposodé strict (< 5 g NaCl/j)",
                "Contrôle tension artérielle 2×/semaine",
                "Bilan rénal + ionogramme dans 4 semaines",
            ]))
        tpl_diabete = models.PrescriptionTemplate(
            doctor_id=cardio.id, name="Diabète T2 — Contrôle glycémique",
            lines=json.dumps([
                "Metformine 500 mg · 2 cp/j (matin et soir) · 90 jours",
                "Contrôle glycémie à jeun 3×/semaine",
                "Régime diabétique — < 200 g glucides/j",
                "HbA1c dans 3 mois",
                "Consultation nutritionniste recommandée",
            ]))
        tpl_cardio = models.PrescriptionTemplate(
            doctor_id=cardio.id, name="Insuffisance cardiaque",
            lines=json.dumps([
                "Furosémide 40 mg · 1 cp/j (matin) · 30 jours",
                "Ramipril 5 mg · 1 cp/j · 30 jours",
                "Spironolactone 25 mg · 1 cp/j · 30 jours",
                "Restriction hydrique : 1,5 L/j",
                "Pesée quotidienne — alerter si +2 kg en 48h",
                "ECG de contrôle dans 2 semaines",
            ]))
        db.add_all([tpl_hta, tpl_diabete, tpl_cardio])
        db.commit()

        # ─── Prescriptions ────────────────────────────────────────────────
        db.add_all([
            models.Prescription(
                patient_id=p1.id, doctor_id=cardio.id,
                template_name="HTA — Suivi standard",
                lines=json.dumps(["Amlodipine 5 mg · 1 cp/j · 90 jours",
                                   "Régime hyposodé strict (< 5 g NaCl/j)",
                                   "Contrôle tension artérielle 2×/semaine"]),
                is_draft=False,
                created_at=datetime.utcnow() - timedelta(days=30)),
            models.Prescription(
                patient_id=p3.id, doctor_id=cardio.id,
                template_name="Diabète T2 — Contrôle glycémique",
                lines=json.dumps(["Metformine 500 mg · 2 cp/j · 90 jours",
                                   "Contrôle glycémie à jeun 3×/semaine",
                                   "HbA1c dans 3 mois"]),
                is_draft=False,
                created_at=datetime.utcnow() - timedelta(days=20)),
            models.Prescription(
                patient_id=p4.id, doctor_id=cardio.id,
                template_name="Insuffisance cardiaque",
                lines=json.dumps(["Furosémide 40 mg · 1 cp/j",
                                   "Ramipril 5 mg · 1 cp/j",
                                   "Restriction hydrique : 1,5 L/j",
                                   "Pesée quotidienne"]),
                is_draft=False,
                created_at=datetime.utcnow() - timedelta(days=7)),
        ])

        # ─── Medical documents (certifs, arrêts, etc.) ────────────────────
        db.add_all([
            models.MedicalDocument(
                doctor_id=cardio.id, patient_id=p1.id,
                doc_type="certificat_medical", is_draft=False,
                title="Certificat médical — Fatma Belhadj",
                content=json.dumps({
                    "patient_name": "Fatma Belhadj",
                    "dob": "12/04/1971",
                    "reason": "inaptitude temporaire au travail physique",
                    "duration": "15 jours",
                    "start_date": (date.today() - timedelta(days=5)).strftime("%d/%m/%Y"),
                    "end_date": (date.today() + timedelta(days=10)).strftime("%d/%m/%Y"),
                    "notes": "Patiente sous traitement antihypertenseur. Repos et évitement du stress recommandés.",
                })),
            models.MedicalDocument(
                doctor_id=cardio.id, patient_id=p4.id,
                doc_type="arret_travail", is_draft=False,
                title="Arrêt de travail — Mohamed Ben Ali",
                content=json.dumps({
                    "patient_name": "Mohamed Ben Ali",
                    "dob": "14/07/1958",
                    "diagnosis": "Décompensation cardiaque aiguë",
                    "duration_days": 21,
                    "start_date": (date.today() - timedelta(days=10)).strftime("%d/%m/%Y"),
                    "end_date": (date.today() + timedelta(days=11)).strftime("%d/%m/%Y"),
                    "notes": "Repos strict. Retour progressif autorisé après contrôle cardiologique.",
                })),
            models.MedicalDocument(
                doctor_id=cardio.id, patient_id=p7.id,
                doc_type="attestation_soins", is_draft=False,
                title="Attestation de soins — Sonia Mrad",
                content=json.dumps({
                    "patient_name": "Sonia Mrad",
                    "dob": "17/06/1966",
                    "act": "Consultation cardiologique + ECG",
                    "date": date.today().strftime("%d/%m/%Y"),
                    "amount": "85 TND",
                    "insurance": "CNAM",
                })),
        ])

        # ─── Insurance companies ──────────────────────────────────────────
        cnam = models.InsuranceCompany(name="CNAM", regime="public")
        star = models.InsuranceCompany(name="Assurances STAR", regime="private")
        gat  = models.InsuranceCompany(name="GAT Assurances", regime="private")
        db.add_all([cnam, star, gat])

        # ─── Legacy subscriptions (admin view) ───────────────────────────
        db.add_all([
            models.Subscription(name="Cabinet Dr. Riahi", plan="Pro · annuel", seats=3,
                status="active", renews_on=date(2027, 3, 14)),
            models.Subscription(name="Dr. Anis Trabelsi", plan="Starter · mensuel", seats=1,
                status="expiring", renews_on=date(2026, 6, 30)),
            models.Subscription(name="Polyclinique Nord", plan="Entreprise", seats=21,
                status="active", renews_on=date(2027, 1, 1)),
            models.Subscription(name="Dr. Emna Bouzid", plan="Essai · 14 j", seats=1,
                status="trial", renews_on=date(2026, 6, 22)),
            models.Subscription(name="Cabinet Médical Al Amal", plan="Pro · mensuel", seats=5,
                status="active", renews_on=date(2026, 8, 15)),
            models.Subscription(name="Dr. Mehdi Gharbi", plan="Starter · mensuel", seats=1,
                status="active", renews_on=date(2026, 7, 10)),
        ])

        # ─── Subscription plans ───────────────────────────────────────────
        plan_starter = models.SubscriptionPlan(
            slug="starter", name="Starter",
            price_monthly=29.0, price_yearly=290.0,
            max_patients=50, max_templates=5,
            features=json.dumps([
                "Jusqu'à 50 patients",
                "5 modèles d'ordonnance",
                "Dossier médical numérique",
                "Documents médicaux de base",
                "Support par email",
            ]))
        plan_pro = models.SubscriptionPlan(
            slug="pro", name="Pro",
            price_monthly=69.0, price_yearly=690.0,
            max_patients=-1, max_templates=-1,
            features=json.dumps([
                "Patients illimités",
                "Modèles illimités",
                "Affectation IA prioritaire",
                "OCR automatique des documents",
                "Messagerie temps réel",
                "Certificats & arrêts de travail",
                "Support prioritaire",
            ]))
        plan_enterprise = models.SubscriptionPlan(
            slug="enterprise", name="Entreprise",
            price_monthly=149.0, price_yearly=1490.0,
            max_patients=-1, max_templates=-1,
            features=json.dumps([
                "Tout Pro inclus",
                "Multi-médecins (jusqu'à 20 sièges)",
                "Tableau de bord administrateur",
                "Statistiques avancées",
                "Intégration CNAM / assurances",
                "API & webhooks",
                "Compte dédié & SLA 99.9%",
            ]))
        db.add_all([plan_starter, plan_pro, plan_enterprise])
        db.commit()

        # ─── Doctor subscriptions ─────────────────────────────────────────
        db.add_all([
            models.DoctorSubscription(
                doctor_id=cardio.id, plan_id=plan_pro.id,
                billing="yearly", status="active",
                started_at=datetime(2026, 3, 14),
                expires_at=date(2027, 3, 14), auto_renew=True),
            models.DoctorSubscription(
                doctor_id=neuro.id, plan_id=plan_starter.id,
                billing="monthly", status="active",
                started_at=datetime(2026, 5, 30),
                expires_at=date(2026, 6, 30), auto_renew=True),
            models.DoctorSubscription(
                doctor_id=gp.id, plan_id=plan_starter.id,
                billing="monthly", status="trial",
                started_at=datetime(2026, 6, 15),
                expires_at=date(2026, 6, 29), auto_renew=False),
        ])

        # ─── Payments (history) ───────────────────────────────────────────
        payment_methods = ["konnect", "d17", "konnect", "orange_money", "konnect", "konnect", "d17"]
        payment_data = [
            (cardio.id, plan_pro.id,    690.0,  "Abonnement Pro — annuel 2026–2027",   -370),
            (neuro.id,  plan_starter.id, 29.0,  "Abonnement Starter — juin 2026",       -30),
            (gp.id,     plan_starter.id, 29.0,  "Abonnement Starter — essai 14j",       -14),
            (cardio.id, plan_pro.id,    690.0,  "Abonnement Pro — annuel 2025–2026",   -735),
            (neuro.id,  plan_starter.id, 29.0,  "Abonnement Starter — mai 2026",        -60),
            (neuro.id,  plan_starter.id, 29.0,  "Abonnement Starter — avril 2026",      -90),
            (radio.id,  plan_starter.id, 29.0,  "Abonnement Starter — mars 2026",      -120),
        ]
        for i, (did, pid, amt, desc, days) in enumerate(payment_data):
            db.add(models.Payment(
                doctor_id=did, plan_id=pid, amount=amt,
                method=payment_methods[i], status="paid",
                ref=f"KNT-2026-{1000 + i}",
                description=desc,
                created_at=datetime.utcnow() + timedelta(days=days),
            ))

        # ─── Messages ────────────────────────────────────────────────────
        db.add_all([
            models.Message(sender_id=neuro.id, recipient_id=cardio.id, patient_id=p1.id,
                body="Bonjour Dr. Riahi, j'ai reçu les résultats de l'IRM. La fraction d'éjection est à 45%. Cause neuro possible ?"),
            models.Message(sender_id=cardio.id, recipient_id=neuro.id, patient_id=p1.id,
                body="Merci Dr. Trabelsi. Selon moi c'est plutôt d'origine cardiaque. Les migraines m'interrogent toutefois."),
            models.Message(sender_id=neuro.id, recipient_id=cardio.id, patient_id=p1.id,
                body="D'accord. Je prescris un EEG. Pouvez-vous coordonner avec Dr. Boukadida pour le scanner ?"),
            models.Message(sender_id=cardio.id, recipient_id=neuro.id, patient_id=p2.id,
                body="Bonjour, patient Mansour Youssef — migraines résistantes. Je l'ai référé en neuro. Avez-vous reçu le dossier ?"),
            models.Message(sender_id=neuro.id, recipient_id=cardio.id, patient_id=p2.id,
                body="Oui, reçu. Je programme une consultation la semaine prochaine. Merci pour le transfert."),
        ])

        db.commit()
        print("✅ Seed complete — 10 patients, 4 doctors, plans, subscriptions, payments.")
        print("   Logins: admin@carelink.tn/admin123 · salma@carelink.tn/doctor123 · "
              "patient@carelink.tn/patient123")
    finally:
        db.close()
