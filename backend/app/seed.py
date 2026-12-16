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
                    email="patient@carelink.tn", avatar_gender="M", full_name="Nour Ben Salem",
                    role="patient", hashed_password=security.hash_password("patient123")))
                db.commit()
            return  # already seeded

        # ─── Users ────────────────────────────────────────────────────────
        admin = models.User(
            email="admin@carelink.tn", avatar_gender="F", full_name="Mariem Khalil",
            role="admin", hashed_password=security.hash_password("admin123"))
        patient_demo = models.User(
            email="patient@carelink.tn", avatar_gender="M", full_name="Nour Ben Salem",
            role="patient", hashed_password=security.hash_password("patient123"))
        cardio = models.User(
            email="salma@carelink.tn", avatar_gender="F", full_name="Dr. Salma Riahi",
            role="doctor", specialty="Cardiologie",
            phone="+216 71 234 567", address="12 Av. Habib Bourguiba, Tunis",
            hashed_password=security.hash_password("doctor123"))
        neuro = models.User(
            email="anis@carelink.tn", avatar_gender="M", full_name="Dr. Anis Trabelsi",
            role="doctor", specialty="Neurologie",
            phone="+216 73 456 789", address="Rue Ibn Khaldoun, Sfax",
            hashed_password=security.hash_password("doctor123"))
        gp = models.User(
            email="mehdi@carelink.tn", avatar_gender="M", full_name="Dr. Mehdi Gharbi",
            role="doctor", specialty="Médecine générale",
            phone="+216 75 678 901", address="Avenue de Carthage, Sousse",
            hashed_password=security.hash_password("doctor123"))
        radio = models.User(
            email="ines@carelink.tn", avatar_gender="F", full_name="Dr. Inès Boukadida",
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
                condition="HTA · suspicion arythmie",
                status="active", doctor_id=cardio.id),
            models.Patient(first_name="Youssef",  last_name="Mansour",
                birth_date=date(1987, 9, 3), sex="M",
                condition="Migraines chroniques · suivi neuro", status="exam", doctor_id=cardio.id),
            models.Patient(first_name="Hela",     last_name="Khelifi",
                birth_date=date(1997, 1, 21), sex="F",
                condition="Diabète type 2 — suivi glycémique",
                status="stable", doctor_id=cardio.id),
            models.Patient(first_name="Mohamed",  last_name="Ben Ali",
                birth_date=date(1958, 7, 14), sex="M",
                condition="Insuffisance cardiaque congestive", status="active", doctor_id=cardio.id),
            models.Patient(first_name="Amira",    last_name="Chaouachi",
                birth_date=date(1983, 3, 28), sex="F",
                condition="Hypertension artérielle essentielle", status="active", doctor_id=cardio.id),
            models.Patient(first_name="Tarek",    last_name="Haddad",
                birth_date=date(1975, 11, 5), sex="M",
                condition="Arythmie — flutter auriculaire", status="active", doctor_id=cardio.id),
            models.Patient(first_name="Sonia",    last_name="Mrad",
                birth_date=date(1966, 6, 17), sex="F",
                condition="Angine de poitrine stable", status="stable", doctor_id=cardio.id),
            models.Patient(first_name="Khaled",   last_name="Bouchriha",
                birth_date=date(1991, 2, 9), sex="M",
                condition="Dyslipidémie — LDL élevé",
                status="exam", doctor_id=cardio.id),
            models.Patient(first_name="Rim",      last_name="Zouari",
                birth_date=date(1979, 8, 30), sex="F",
                condition="Valvulopathie mitrale légère", status="active", doctor_id=cardio.id),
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
                })),
        ])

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
        print("✅ Seed complete — 10 patients, 4 doctors.")
        print("   Logins: admin@carelink.tn/admin123 · salma@carelink.tn/doctor123 · "
              "patient@carelink.tn/patient123")
    finally:
        db.close()
