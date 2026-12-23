export function demoPhoto(id) {
  return `${import.meta.env.BASE_URL}images/demo/${id}.jpg`;
}

export const MODULES = [
  {
    key: 'overview',
    shortLabel: '',
    icon: 'asterisk',
    title: 'Executive Overview',
    subtitle: 'Ringkasan Seluruh Biomarker & Kesehatan Vitalix',
    chartType: 'line',
    defaultUnit: 'pts',
  },
  {
    key: 'spo2',
    shortLabel: 'SpO2',
    icon: null,
    title: 'Health Records',
    subtitle: 'Dashboard',
    chartType: 'dashboard',
    defaultUnit: '%',
  },
  {
    key: 'bmd',
    shortLabel: 'BMD',
    icon: null,
    title: 'Bone Mineral Density',
    subtitle: 'Analisis Kepadatan Tulang & Skor-T DEXA',
    chartType: 'bar',
    defaultUnit: 'g/cm²',
  },
  {
    key: 'pulse',
    shortLabel: 'Pulse',
    icon: null,
    title: 'Cardio & Pulse Monitor',
    subtitle: 'Pemantauan Detak Jantung, HRV & Zona Kardio',
    chartType: 'line',
    defaultUnit: 'bpm',
  },
  {
    key: 'rx',
    shortLabel: 'RX',
    icon: null,
    title: 'Prescriptions & RX',
    subtitle: 'Manajemen Resep, Dosis & Kepatuhan Obat',
    chartType: 'doughnut',
    defaultUnit: 'mg',
  },
  {
    key: 'neuro',
    shortLabel: '',
    icon: 'brain',
    title: 'Neuro & Cognitive Care',
    subtitle: 'Kualitas Tidur REM, Fokus & Tingkat Stres',
    chartType: 'bar',
    defaultUnit: 'idx',
  },
  {
    key: 'schedule',
    shortLabel: '13:34',
    icon: null,
    title: 'Time & Checkup Log',
    subtitle: 'Jadwal Konsultasi, Sesi Latihan & Pengingat',
    chartType: 'line',
    defaultUnit: 'mnt',
  }
];

export const ANALYTICS_TABS = [
  'Tracker',
  'MedicalAnalytics',
  'FitnessMetrics',
  'PatientInsights',
  'AI Healthcare',
  'VitalTrends'
];

// Rich Seed Data for Every Module
export function getDefaultData() {
  return {
    wellness: {
      kcalTotal: 19365.29,
      kcalTrend: 16,
      caloriesBurned: 265,
      workoutsCompleted: 8,
      runningScore: 139,
      timeTrackedHours: 139,
      timeGoalHours: 160,
      oxygenPct: 97.5,
      bpmCurrent: 89,
      dbIndex: 10.57,
      breathScore: 12,
    },
    checklist: [
      { id: 'chk-1', value: '0.5h45s', label: 'Workout', done: false, kcal: 145 },
      { id: 'chk-2', value: 'Apple', label: 'Fruit Juice', done: false, kcal: 95 },
      { id: 'chk-3', value: '4.596m', label: 'Running', done: true, kcal: 320 },
      { id: 'chk-4', value: '3,000ml', label: 'Water', done: false, kcal: 40 },
    ],
    notifications: [
      { id: 'n1', title: 'Saturasi Oksigen Stabil (97.5%)', desc: 'Sensor Vitalix S9 mencatat SpO2 optimal selama tidur.', time: '5 mnt lalu', read: false, type: 'success' },
      { id: 'n2', title: 'Target Lari 4.596m Tercapai', desc: 'Progres mingguan Anda naik 16% dibanding pekan lalu.', time: '28 mnt lalu', read: false, type: 'brand' },
      { id: 'n3', title: 'Pengingat Resep Vitamin D3', desc: 'Jadwal konsumsi 1000 IU setelah makan siang.', time: '1 jam lalu', read: false, type: 'accent' },
      { id: 'n4', title: 'Laporan DEXA BMD Siap', desc: 'dr. Hendra Pratama mengunggah hasil pindai terbaru.', time: '3 jam lalu', read: false, type: 'brand' },
      { id: 'n5', title: 'Sesi Pernapasan Direkomendasikan', desc: 'Tingkat kebisingan sekitar 10.57 dB—waktu tepat relaksasi.', time: '5 jam lalu', read: false, type: 'info' },
    ],
    weeklyLollipop: [
      { day: 'S', value: 42 },
      { day: 'M', value: 58 },
      { day: 'T', value: 74 },
      { day: 'W', value: 92 },
      { day: 'T', value: 78 },
      { day: 'F', value: 64 },
      { day: 'S', value: 48 },
    ],
    records: {
      spo2: [
        { id: 'sp-1', title: 'Oksimetri Pagi (SpO2)', category: 'Tracker', value: 98.5, unit: '%', status: 'Optimal', date: '2026-12-13', doctor: 'Vitalix Watch S9', avatar: demoPhoto('photo-1579586337278-3befd40fd17a'), notes: 'Saturasi oksigen sangat baik pasca bangun tidur.' },
        { id: 'sp-2', title: 'Lari Interval 4.6 KM', category: 'FitnessMetrics', value: 320, unit: 'kcal', status: 'Selesai', date: '2026-12-13', doctor: 'GPS Sport Tracker', avatar: demoPhoto('photo-1517836357463-d25dfeac3438'), notes: 'Pace rata-rata 5:12/km dengan pemulihan detak cepat.' },
        { id: 'sp-3', title: 'Analisis Pernapasan AI', category: 'AI Healthcare', value: 97.5, unit: '%', status: 'Normal', date: '2026-12-12', doctor: 'Vitalix AI Engine', avatar: demoPhoto('photo-1559757148-5c350d0d3c56'), notes: 'Laju respirasi 12 napas/menit, sangat stabil.' },
        { id: 'sp-4', title: 'Pemeriksaan Suhu Basal', category: 'MedicalAnalytics', value: 98.57, unit: '°F', status: 'Optimal', date: '2026-12-12', doctor: 'dr. Rina Kusuma', avatar: demoPhoto('photo-1584982751601-97dcc096659c'), notes: 'Fluktuasi -0.7% masih dalam batas normal fisiologis.' },
        { id: 'sp-5', title: 'Evaluasi Kardiometabolik', category: 'PatientInsights', value: 89, unit: 'bpm', status: 'Normal', date: '2026-12-11', doctor: 'dr. Hendra Pratama', avatar: demoPhoto('photo-1530026405186-ed1f139313f8'), notes: 'Tekanan darah 118/76 mmHg, tidak ada aritmia.' },
        { id: 'sp-6', title: 'Latihan Kekuatan Atas', category: 'FitnessMetrics', value: 265, unit: 'kcal', status: 'Selesai', date: '2026-12-10', doctor: 'Coach Dimas', avatar: demoPhoto('photo-1583454110551-21f2fa2afe61'), notes: '4 set dumbbell press & core conditioning.' },
        { id: 'sp-7', title: 'Tren Oksigen Nokturnal', category: 'VitalTrends', value: 96.2, unit: '%', status: 'Perlu Pantau', date: '2026-12-09', doctor: 'Sleep Ring V2', avatar: demoPhoto('photo-1511295742362-92c96b1cf484'), notes: 'Sedikit penurunan SpO2 saat fase deep sleep.' },
      ],
      overview: [
        { id: 'ov-1', title: 'Indeks Vitalitas Harian', category: 'AI Healthcare', value: 94.2, unit: 'pts', status: 'Optimal', date: '2026-12-13', doctor: 'Vitalix Core AI', avatar: demoPhoto('photo-1576091160550-2173dba999ef'), notes: 'Skor gabungan dari tidur, oksigen, dan aktivitas.' },
        { id: 'ov-2', title: 'Skor Pemulihan Otot', category: 'FitnessMetrics', value: 88.5, unit: 'pts', status: 'Optimal', date: '2026-12-12', doctor: 'Vitalix Watch S9', avatar: demoPhoto('photo-1517836357463-d25dfeac3438'), notes: 'Siap untuk sesi intensitas sedang hingga tinggi.' },
        { id: 'ov-3', title: 'Profil Lipid & Glukosa', category: 'MedicalAnalytics', value: 91.0, unit: 'mg/dL', status: 'Normal', date: '2026-12-11', doctor: 'Lab Prodia Digital', avatar: demoPhoto('photo-1579154204601-01588f351e67'), notes: 'Gula darah puasa ideal, HDL meningkat.' },
        { id: 'ov-4', title: 'Keseimbangan Hidrasi', category: 'Tracker', value: 86.0, unit: '%', status: 'Normal', date: '2026-12-10', doctor: 'Smart Bottle Sync', avatar: demoPhoto('photo-1548839140-29a749e1cf4d'), notes: 'Asupan 2.6L dari target harian 3.0L.' },
      ],
      bmd: [
        { id: 'bmd-1', title: 'Pindai Tulang Belakang L1-L4', category: 'MedicalAnalytics', value: 1.18, unit: 'g/cm²', status: 'Optimal', date: '2026-12-12', doctor: 'dr. Hendra Pratama', avatar: demoPhoto('photo-1559757175-5700dde675bc'), notes: 'T-Score +0.8, densitas mineral tulang sangat kuat.' },
        { id: 'bmd-2', title: 'Leher Femur Kiri (DEXA)', category: 'MedicalAnalytics', value: 1.04, unit: 'g/cm²', status: 'Normal', date: '2026-12-10', doctor: 'dr. Hendra Pratama', avatar: demoPhoto('photo-1579684385127-1ef15d508118'), notes: 'T-Score +0.2, disarankan latihan beban rutin.' },
        { id: 'bmd-3', title: 'Kadar Kalsium Serum', category: 'PatientInsights', value: 9.6, unit: 'mg/dL', status: 'Optimal', date: '2026-12-08', doctor: 'Lab Klinik Vitalix', avatar: demoPhoto('photo-1582719471384-894fbb16e074'), notes: 'Penyerapan kalsium sangat baik dengan Vitamin D3.' },
        { id: 'bmd-4', title: 'Radius Distal Pergelangan', category: 'VitalTrends', value: 0.92, unit: 'g/cm²', status: 'Perlu Pantau', date: '2026-12-04', doctor: 'dr. Rina Kusuma', avatar: demoPhoto('photo-1532938911079-1b06ac7ceec7'), notes: 'Pantau ulang 6 bulan ke depan.' },
      ],
      pulse: [
        { id: 'pl-1', title: 'Detak Jantung Istirahat', category: 'Tracker', value: 64, unit: 'bpm', status: 'Optimal', date: '2026-12-13', doctor: 'Vitalix ECG Band', avatar: demoPhoto('photo-1505751172876-fa1923c5c528'), notes: 'Efisiensi kardiovaskular atletik.' },
        { id: 'pl-2', title: 'Puncak Latihan Kardio', category: 'FitnessMetrics', value: 152, unit: 'bpm', status: 'Normal', date: '2026-12-13', doctor: 'Vitalix Watch S9', avatar: demoPhoto('photo-1538805060514-97d9cc17730c'), notes: 'Zona aerobik 4 selama 18 menit.' },
        { id: 'pl-3', title: 'Heart Rate Variability (HRV)', category: 'AI Healthcare', value: 78, unit: 'ms', status: 'Optimal', date: '2026-12-12', doctor: 'Vitalix AI Engine', avatar: demoPhoto('photo-1559757148-5c350d0d3c56'), notes: 'Sistem saraf parasimpatis pulih sangat baik.' },
        { id: 'pl-4', title: 'Pemeriksaan EKG 1-Lead', category: 'MedicalAnalytics', value: 89, unit: 'bpm', status: 'Normal', date: '2026-12-11', doctor: 'dr. Andi Wijaya, Sp.JP', avatar: demoPhoto('photo-1622253692010-333f2da6031d'), notes: 'Irama sinus normal, tanpa tanda fibrilasi atrium.' },
      ],
      rx: [
        { id: 'rx-1', title: 'Vitamin D3 + K2 Complex', category: 'PatientInsights', value: 1000, unit: 'IU', status: 'Optimal', date: '2026-12-13', doctor: 'dr. Hendra Pratama', avatar: demoPhoto('photo-1584308666744-24d5c474f2ae'), notes: '1 kapsul setiap pagi sesudah sarapan.' },
        { id: 'rx-2', title: 'Omega-3 EPA/DHA Pure', category: 'MedicalAnalytics', value: 1200, unit: 'mg', status: 'Selesai', date: '2026-12-13', doctor: 'dr. Andi Wijaya, Sp.JP', avatar: demoPhoto('photo-1471864190281-a93a3070b6de'), notes: 'Mendukung kesehatan pembuluh darah & lipid.' },
        { id: 'rx-3', title: 'Magnesium Glycinate', category: 'AI Healthcare', value: 400, unit: 'mg', status: 'Normal', date: '2026-12-12', doctor: 'dr. Rina Kusuma', avatar: demoPhoto('photo-1587854692152-cbe660dbde88'), notes: 'Konsumsi 45 menit sebelum tidur.' },
        { id: 'rx-4', title: 'Elektrolit Pemulihan', category: 'FitnessMetrics', value: 500, unit: 'ml', status: 'Perlu Pantau', date: '2026-12-11', doctor: 'Nutrisionis Vitalix', avatar: demoPhoto('photo-1548839140-29a749e1cf4d'), notes: 'Stok tersisa 4 sachet, jadwalkan isi ulang.' },
      ],
      neuro: [
        { id: 'nr-1', title: 'Indeks Kualitas Tidur REM', category: 'AI Healthcare', value: 91, unit: 'idx', status: 'Optimal', date: '2026-12-13', doctor: 'Sleep Ring V2', avatar: demoPhoto('photo-1541781774459-bb2af2f05b55'), notes: 'Durasi REM 2 jam 15 menit tanpa interupsi.' },
        { id: 'nr-2', title: 'Skor Fokus Kognitif', category: 'PatientInsights', value: 87, unit: 'idx', status: 'Optimal', date: '2026-12-12', doctor: 'Vitalix Neuro Lab', avatar: demoPhoto('photo-1559757175-0eb30cd8c063'), notes: 'Waktu reaksi 218 ms, konsentrasi puncak pagi hari.' },
        { id: 'nr-3', title: 'Indeks Stres Kortisol', category: 'VitalTrends', value: 24, unit: 'idx', status: 'Normal', date: '2026-12-11', doctor: 'dr. Maya Lestari', avatar: demoPhoto('photo-1506126613408-eca07ce68773'), notes: 'Skala stres rendah, meditasi napas sangat efektif.' },
        { id: 'nr-4', title: 'Kelelahan Layar Digital', category: 'Tracker', value: 42, unit: 'idx', status: 'Perlu Pantau', date: '2026-12-10', doctor: 'Vitalix EyeGuard', avatar: demoPhoto('photo-1516549655169-df83a0774514'), notes: 'Aktifkan aturan 20-20-20 di sore hari.' },
      ],
      schedule: [
        { id: 'sc-1', title: 'Konsultasi Kardiologi Rutin', category: 'MedicalAnalytics', value: 45, unit: 'mnt', status: 'Normal', date: '2026-12-14', doctor: 'dr. Andi Wijaya, Sp.JP', avatar: demoPhoto('photo-1612349317150-e413f6a5b16d'), notes: 'Klinik Vitalix Sudirman · Pukul 13:34 WITA.' },
        { id: 'sc-2', title: 'Sesi Lari Pagi & VO2Max', category: 'FitnessMetrics', value: 60, unit: 'mnt', status: 'Selesai', date: '2026-12-13', doctor: 'Coach Dimas', avatar: demoPhoto('photo-1476480862126-209bfaa8edc8'), notes: 'Target zona 2-3 selesai tepat waktu.' },
        { id: 'sc-3', title: 'Latihan Pernapasan 4-7-8', category: 'Tracker', value: 15, unit: 'mnt', status: 'Optimal', date: '2026-12-13', doctor: 'Vitalix Breath AI', avatar: demoPhoto('photo-1545205597-3d9d02c29597'), notes: 'Menurunkan BPM dari 94 ke 82 dalam 5 menit.' },
        { id: 'sc-4', title: 'Pengambilan Sampel Lab Darah', category: 'PatientInsights', value: 30, unit: 'mnt', status: 'Perlu Pantau', date: '2026-12-16', doctor: 'Lab Prodia Digital', avatar: demoPhoto('photo-1579154204601-01588f351e67'), notes: 'Puasa minimal 10 jam sebelum jadwal.' },
      ],
    }
  };
}
