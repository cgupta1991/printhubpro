export interface GovtExamPreset {
  id: string;
  examName: string;
  examNameHi: string;
  organizer: string;
  lastDate: string;
  admitCardStatus: 'RELEASED' | 'EXPECTED_SOON' | 'CLOSED';
  photoSpecs: {
    widthPx: number;
    heightPx: number;
    minKb: number;
    maxKb: number;
    bgRequired: string; // e.g. "White" or "Light"
    dateOnPhoto: boolean;
  };
  signatureSpecs: {
    widthPx: number;
    heightPx: number;
    minKb: number;
    maxKb: number;
    inkColor: 'BLACK' | 'BLUE';
  };
}

export class SarkariHubService {
  static getActiveExams(): GovtExamPreset[] {
    return [
      {
        id: 'SSC_CGL',
        examName: 'SSC Combined Graduate Level (CGL 2026)',
        examNameHi: 'एसएससी सीजीएल (CGL 2026)',
        organizer: 'Staff Selection Commission (SSC)',
        lastDate: '2026-12-15',
        admitCardStatus: 'RELEASED',
        photoSpecs: {
          widthPx: 200,
          heightPx: 230,
          minKb: 20,
          maxKb: 50,
          bgRequired: 'Light / Plain White',
          dateOnPhoto: false,
        },
        signatureSpecs: {
          widthPx: 140,
          heightPx: 60,
          minKb: 10,
          maxKb: 20,
          inkColor: 'BLACK',
        },
      },
      {
        id: 'UPSC_CSE',
        examName: 'UPSC Civil Services (IAS / IPS Prelims 2026)',
        examNameHi: 'यूपीएससी सिविल सेवा (IAS / IPS 2026)',
        organizer: 'Union Public Service Commission (UPSC)',
        lastDate: '2026-11-30',
        admitCardStatus: 'EXPECTED_SOON',
        photoSpecs: {
          widthPx: 350,
          heightPx: 450,
          minKb: 20,
          maxKb: 300,
          bgRequired: 'Pure White Background',
          dateOnPhoto: true, // UPSC requires candidate name and photo capture date!
        },
        signatureSpecs: {
          widthPx: 350,
          heightPx: 150,
          minKb: 20,
          maxKb: 300,
          inkColor: 'BLACK',
        },
      },
      {
        id: 'RAILWAY_RRB_NTPC',
        examName: 'Railway Recruitment Board NTPC & Group D',
        examNameHi: 'रेलवे आरआरबी एनटीपीसी व ग्रुप डी',
        organizer: 'Ministry of Railways (RRB)',
        lastDate: '2026-12-28',
        admitCardStatus: 'RELEASED',
        photoSpecs: {
          widthPx: 240,
          heightPx: 320,
          minKb: 15,
          maxKb: 40,
          bgRequired: 'White or Off-White',
          dateOnPhoto: false,
        },
        signatureSpecs: {
          widthPx: 150,
          heightPx: 60,
          minKb: 10,
          maxKb: 20,
          inkColor: 'BLUE',
        },
      },
      {
        id: 'STATE_POLICE_CONSTABLE',
        examName: 'State Police Constable & Sub-Inspector',
        examNameHi: 'राज्य पुलिस कांस्टेबल व दरोगा भर्ती',
        organizer: 'Police Recruitment & Promotion Board',
        lastDate: '2026-12-05',
        admitCardStatus: 'RELEASED',
        photoSpecs: {
          widthPx: 200,
          heightPx: 250,
          minKb: 20,
          maxKb: 50,
          bgRequired: 'Plain Light Background',
          dateOnPhoto: false,
        },
        signatureSpecs: {
          widthPx: 160,
          heightPx: 70,
          minKb: 5,
          maxKb: 20,
          inkColor: 'BLACK',
        },
      },
      {
        id: 'IBPS_BANK_PO',
        examName: 'IBPS & SBI Probationary Officer (PO / Clerk)',
        examNameHi: 'आईबीपीएस व एसबीआई बैंक पीओ / क्लर्क',
        organizer: 'Institute of Banking Personnel Selection',
        lastDate: '2026-12-20',
        admitCardStatus: 'EXPECTED_SOON',
        photoSpecs: {
          widthPx: 200,
          heightPx: 230,
          minKb: 20,
          maxKb: 50,
          bgRequired: 'Light Colour / White',
          dateOnPhoto: false,
        },
        signatureSpecs: {
          widthPx: 140,
          heightPx: 60,
          minKb: 10,
          maxKb: 20,
          inkColor: 'BLACK',
        },
      },
    ];
  }
}
