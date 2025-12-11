import React, { useState, useMemo } from 'react';
import { createRoot } from 'react-dom/client';
import { GoogleGenAI } from "@google/genai";

// --- Types & Interfaces ---

interface Receivable {
  id: string;
  patientName: string;
  amount: number;
  ageMonths: number;
}

interface Patient {
  id: string;
  name: string;
  dob: string;
  gender: 'Laki-laki' | 'Perempuan';
  mrn: string; // Medical Record Number
  lastEncounter: string;
}

// --- Mock Data (Simulating Cloud Healthcare API / Firestore) ---

const MOCK_RECEIVABLES: Receivable[] = [
  { id: 'INV001', patientName: 'Budi Santoso', amount: 5000000, ageMonths: 2 },
  { id: 'INV002', patientName: 'Siti Aminah', amount: 12000000, ageMonths: 7 }, // 50% provision
  { id: 'INV003', patientName: 'John Doe', amount: 8500000, ageMonths: 14 },   // 100% provision
  { id: 'INV004', patientName: 'Asuransi XYZ', amount: 45000000, ageMonths: 4 },
  { id: 'INV005', patientName: 'Yayasan ABC', amount: 25000000, ageMonths: 11 }, // 50% provision
];

const MOCK_PATIENTS: Patient[] = [
  { id: 'P001', name: 'Rahmawati Putri', dob: '1985-04-12', gender: 'Perempuan', mrn: 'MR-2023-889', lastEncounter: '2023-10-25' },
  { id: 'P002', name: 'Ahmad Hidayat', dob: '1972-08-30', gender: 'Laki-laki', mrn: 'MR-2023-901', lastEncounter: '2023-10-26' },
  { id: 'P003', name: 'Clara Wijaya', dob: '1999-12-10', gender: 'Perempuan', mrn: 'MR-2023-915', lastEncounter: '2023-10-27' },
];

const FINANCIAL_DATA = {
  assets: {
    cashEquivalents: 1500000000, // < 3 months
    shortTermInvestments: 3000000000, // 3-12 months
    fixedAssets: 12000000000,
  },
  liabilities: {
    shortTerm: 800000000,
    longTerm: 2500000000,
  },
  activity: {
    revenue: {
      services: 5000000000,
      grants: 1000000000,
      other: 200000000,
    },
    expenses: {
      personnel: 2500000000,
      supplies: 1200000000,
      depreciation: 500000000,
      other: 300000000,
    }
  }
};

// --- Utilities ---

const formatIDR = (num: number) => {
  return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(num);
};

// --- Components ---

function Header() {
  return (
    <header className="bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between sticky top-0 z-10">
      <div className="flex items-center gap-2">
        <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center text-white font-bold">R</div>
        <h1 className="text-xl font-bold text-slate-800 tracking-tight">REGU-AI <span className="text-slate-400 font-normal text-sm ml-2">BLU Compliance & Clinical Intelligence</span></h1>
      </div>
      <div className="text-xs text-slate-500 bg-slate-100 px-3 py-1 rounded-full border border-slate-200">
        Environment: <strong>Prototype</strong>
      </div>
    </header>
  );
}

// ----------------------------------------------------------------------
// MODULE 1: BLU FINANCIAL COMPLIANCE
// ----------------------------------------------------------------------

function FinancialModule() {
  const [activeTab, setActiveTab] = useState<'neraca' | 'aktivitas' | 'piutang'>('neraca');

  // Logic: Calculate Provisioning based on KMK 1981 Rules
  const provisioningData = useMemo(() => {
    let totalProvision = 0;
    const details = MOCK_RECEIVABLES.map(inv => {
      let rate = 0;
      let status = "Lancar";
      
      if (inv.ageMonths > 12) {
        rate = 1.0; // 100%
        status = "Macet (>12 bln)";
      } else if (inv.ageMonths >= 6) {
        rate = 0.5; // 50%
        status = "Kurang Lancar (6-12 bln)";
      }

      const provisionAmount = inv.amount * rate;
      totalProvision += provisionAmount;

      return { ...inv, rate, status, provisionAmount };
    });

    return { details, totalProvision };
  }, []);

  const totalAssets = FINANCIAL_DATA.assets.cashEquivalents + FINANCIAL_DATA.assets.shortTermInvestments + FINANCIAL_DATA.assets.fixedAssets + (MOCK_RECEIVABLES.reduce((a, b) => a + b.amount, 0) - provisioningData.totalProvision);
  const totalLiabilities = FINANCIAL_DATA.liabilities.shortTerm + FINANCIAL_DATA.liabilities.longTerm;
  const equity = totalAssets - totalLiabilities;

  const totalRevenue = Object.values(FINANCIAL_DATA.activity.revenue).reduce((a, b) => a + b, 0);
  const totalExpenses = Object.values(FINANCIAL_DATA.activity.expenses).reduce((a, b) => a + b, 0);
  const surplusDeficit = totalRevenue - totalExpenses;

  return (
    <div className="p-6 max-w-7xl mx-auto">
      <div className="mb-6 flex space-x-4 border-b border-slate-200">
        <button 
          onClick={() => setActiveTab('neraca')}
          className={`pb-2 px-1 font-medium text-sm ${activeTab === 'neraca' ? 'text-blue-600 border-b-2 border-blue-600' : 'text-slate-500 hover:text-slate-700'}`}
        >
          Laporan Posisi Keuangan (Neraca)
        </button>
        <button 
          onClick={() => setActiveTab('aktivitas')}
          className={`pb-2 px-1 font-medium text-sm ${activeTab === 'aktivitas' ? 'text-blue-600 border-b-2 border-blue-600' : 'text-slate-500 hover:text-slate-700'}`}
        >
          Laporan Aktivitas (Operasional)
        </button>
        <button 
          onClick={() => setActiveTab('piutang')}
          className={`pb-2 px-1 font-medium text-sm ${activeTab === 'piutang' ? 'text-blue-600 border-b-2 border-blue-600' : 'text-slate-500 hover:text-slate-700'}`}
        >
          Manajemen Piutang & Penyisihan
        </button>
      </div>

      {activeTab === 'neraca' && (
        <div className="grid md:grid-cols-2 gap-6 animate-in fade-in duration-300">
          <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
            <h3 className="text-lg font-semibold text-slate-800 mb-4 border-b pb-2">Aset</h3>
            <div className="space-y-3 text-sm">
              <div className="flex justify-between">
                <span className="text-slate-600">Kas & Setara Kas (&lt; 3 bulan)</span>
                <span className="font-mono">{formatIDR(FINANCIAL_DATA.assets.cashEquivalents)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600">Investasi Jangka Pendek (3-12 bulan)</span>
                <span className="font-mono">{formatIDR(FINANCIAL_DATA.assets.shortTermInvestments)}</span>
              </div>
               <div className="flex justify-between">
                <span className="text-slate-600">Piutang Pelayanan (Netto)</span>
                <span className="font-mono">{formatIDR(MOCK_RECEIVABLES.reduce((a, b) => a + b.amount, 0) - provisioningData.totalProvision)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600">Aset Tetap</span>
                <span className="font-mono">{formatIDR(FINANCIAL_DATA.assets.fixedAssets)}</span>
              </div>
              <div className="flex justify-between pt-3 border-t font-bold text-slate-900 bg-slate-50 p-2 rounded">
                <span>Total Aset</span>
                <span>{formatIDR(totalAssets)}</span>
              </div>
            </div>
            <p className="mt-4 text-xs text-slate-500 italic">* Klasifikasi Kas sesuai Pedoman Akuntansi BLU</p>
          </div>

          <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
            <h3 className="text-lg font-semibold text-slate-800 mb-4 border-b pb-2">Kewajiban & Ekuitas</h3>
            <div className="space-y-3 text-sm">
              <div className="flex justify-between">
                <span className="text-slate-600">Kewajiban Jangka Pendek</span>
                <span className="font-mono">{formatIDR(FINANCIAL_DATA.liabilities.shortTerm)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600">Kewajiban Jangka Panjang</span>
                <span className="font-mono">{formatIDR(FINANCIAL_DATA.liabilities.longTerm)}</span>
              </div>
              <div className="flex justify-between pt-2 font-medium">
                <span className="text-slate-700">Total Kewajiban</span>
                <span className="font-mono">{formatIDR(totalLiabilities)}</span>
              </div>
              
              <div className="mt-6 pt-4 border-t border-slate-100">
                 <div className="flex justify-between font-bold text-emerald-700">
                  <span>Ekuitas Dana</span>
                  <span>{formatIDR(equity)}</span>
                </div>
              </div>

              <div className="flex justify-between pt-3 border-t font-bold text-slate-900 bg-slate-50 p-2 rounded">
                <span>Total Kewajiban & Ekuitas</span>
                <span>{formatIDR(totalLiabilities + equity)}</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'aktivitas' && (
        <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200 animate-in fade-in duration-300 max-w-3xl">
          <div className="flex justify-between items-center mb-6">
            <h3 className="text-lg font-semibold text-slate-800">Laporan Aktivitas (Metode Single Step)</h3>
            <span className="text-xs bg-blue-100 text-blue-800 px-2 py-1 rounded">Periode: Oktober 2023</span>
          </div>

          <div className="space-y-6">
            <div>
              <h4 className="text-sm font-bold text-slate-400 uppercase tracking-wider mb-2">Pendapatan Operasional</h4>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between p-2 hover:bg-slate-50 rounded">
                  <span>Pendapatan Jasa Layanan</span>
                  <span className="font-mono">{formatIDR(FINANCIAL_DATA.activity.revenue.services)}</span>
                </div>
                <div className="flex justify-between p-2 hover:bg-slate-50 rounded">
                  <span>Pendapatan Hibah</span>
                  <span className="font-mono">{formatIDR(FINANCIAL_DATA.activity.revenue.grants)}</span>
                </div>
                <div className="flex justify-between p-2 hover:bg-slate-50 rounded">
                  <span>Pendapatan Lain-lain</span>
                  <span className="font-mono">{formatIDR(FINANCIAL_DATA.activity.revenue.other)}</span>
                </div>
                <div className="flex justify-between pt-2 border-t font-semibold text-blue-700 px-2">
                  <span>Total Pendapatan</span>
                  <span>{formatIDR(totalRevenue)}</span>
                </div>
              </div>
            </div>

            <div>
              <h4 className="text-sm font-bold text-slate-400 uppercase tracking-wider mb-2">Beban Operasional</h4>
              <div className="space-y-2 text-sm">
                 <div className="flex justify-between p-2 hover:bg-slate-50 rounded">
                  <span>Beban Pegawai</span>
                  <span className="font-mono">{formatIDR(FINANCIAL_DATA.activity.expenses.personnel)}</span>
                </div>
                <div className="flex justify-between p-2 hover:bg-slate-50 rounded">
                  <span>Beban Persediaan (Obat/Alkes)</span>
                  <span className="font-mono">{formatIDR(FINANCIAL_DATA.activity.expenses.supplies)}</span>
                </div>
                <div className="flex justify-between p-2 hover:bg-slate-50 rounded">
                  <span>Penyusutan & Amortisasi</span>
                  <span className="font-mono">{formatIDR(FINANCIAL_DATA.activity.expenses.depreciation)}</span>
                </div>
                <div className="flex justify-between p-2 hover:bg-slate-50 rounded">
                  <span>Beban Lain-lain</span>
                  <span className="font-mono">{formatIDR(FINANCIAL_DATA.activity.expenses.other)}</span>
                </div>
                 <div className="flex justify-between pt-2 border-t font-semibold text-red-700 px-2">
                  <span>Total Beban</span>
                  <span>({formatIDR(totalExpenses)})</span>
                </div>
              </div>
            </div>

            <div className="pt-4 border-t-2 border-slate-200">
               <div className="flex justify-between text-lg font-bold">
                  <span>Surplus / (Defisit) Bersih</span>
                  <span className={surplusDeficit >= 0 ? 'text-emerald-600' : 'text-red-600'}>{formatIDR(surplusDeficit)}</span>
                </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'piutang' && (
        <div className="animate-in fade-in duration-300">
          <div className="bg-amber-50 border border-amber-200 p-4 rounded-lg mb-6 text-sm text-amber-800">
            <strong>Aturan Penyisihan Piutang BLU:</strong> Umur 6-12 bulan disisihkan 50%. Umur &gt;1 tahun disisihkan 100%.
          </div>
          
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 text-slate-500 font-medium">
                <tr>
                  <th className="px-6 py-4">No. Invoice</th>
                  <th className="px-6 py-4">Debitur</th>
                  <th className="px-6 py-4">Umur (Bulan)</th>
                  <th className="px-6 py-4 text-right">Nilai Piutang</th>
                  <th className="px-6 py-4 text-center">Status</th>
                  <th className="px-6 py-4 text-center">% Cadangan</th>
                  <th className="px-6 py-4 text-right">Nilai Penyisihan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {provisioningData.details.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50">
                    <td className="px-6 py-3 font-mono text-slate-500">{item.id}</td>
                    <td className="px-6 py-3 font-medium text-slate-800">{item.patientName}</td>
                    <td className="px-6 py-3 text-slate-600">{item.ageMonths}</td>
                    <td className="px-6 py-3 text-right font-mono">{formatIDR(item.amount)}</td>
                    <td className="px-6 py-3 text-center">
                       <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${
                         item.rate === 0 ? 'bg-green-100 text-green-800' :
                         item.rate === 0.5 ? 'bg-yellow-100 text-yellow-800' :
                         'bg-red-100 text-red-800'
                       }`}>
                         {item.status}
                       </span>
                    </td>
                    <td className="px-6 py-3 text-center font-bold text-slate-600">{(item.rate * 100)}%</td>
                    <td className="px-6 py-3 text-right font-mono text-red-600 font-medium">{formatIDR(item.provisionAmount)}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot className="bg-slate-50 font-bold text-slate-800">
                <tr>
                  <td colSpan={6} className="px-6 py-4 text-right">Total Penyisihan Kerugian Piutang</td>
                  <td className="px-6 py-4 text-right text-red-600">{formatIDR(provisioningData.totalProvision)}</td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

// ----------------------------------------------------------------------
// MODULE 2: CLINICAL INTELLIGENCE (EMR + AI)
// ----------------------------------------------------------------------

function ClinicalModule() {
  const [selectedPatient, setSelectedPatient] = useState<Patient | null>(null);
  const [notes, setNotes] = useState('');
  const [aiSummary, setAiSummary] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleGenerateSummary = async () => {
    if (!notes.trim()) return;
    if (!process.env.API_KEY) {
        setError("API Key tidak ditemukan. Pastikan process.env.API_KEY dikonfigurasi.");
        return;
    }

    setLoading(true);
    setError('');
    setAiSummary('');

    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      // Using basic flash model for text summarization
      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: `Patient: ${selectedPatient?.name} (${selectedPatient?.gender}, Age: ${new Date().getFullYear() - new Date(selectedPatient?.dob || '').getFullYear()}).\n\nClinical Notes:\n${notes}`,
        config: {
          systemInstruction: `Anda adalah Asisten Administrasi Medis profesional untuk platform REGU-AI.
            Tugas Anda:
            1. Ringkas catatan dokter yang tidak terstruktur menjadi format "SOAP Note" (Subjective, Objective, Assessment, Plan) atau "Discharge Summary" yang rapi.
            2. Gunakan Bahasa Indonesia yang formal dan medis.
            3. JANGAN memberikan diagnosa baru atau rekomendasi pengobatan yang tidak ada dalam catatan asli.
            4. Jika informasi kurang, tulislah "Tidak disebutkan dalam catatan".
            5. Tandai output ini dengan jelas sebagai "DRAF OTOMATIS".`,
          temperature: 0.3, // Low temperature for factual accuracy
        }
      });
      
      setAiSummary(response.text || "Gagal menghasilkan ringkasan.");
    } catch (err: any) {
      setError("Terjadi kesalahan saat menghubungi AI Service: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex h-[calc(100vh-80px)]">
      {/* Patient List Sidebar */}
      <div className="w-1/3 border-r border-slate-200 bg-white overflow-y-auto">
        <div className="p-4 border-b border-slate-100 bg-slate-50">
          <h2 className="font-semibold text-slate-800">Daftar Pasien (FHIR Store)</h2>
          <input type="text" placeholder="Cari MRN atau Nama..." className="mt-2 w-full text-sm border border-slate-300 rounded-md px-3 py-2 focus:ring-2 focus:ring-blue-500 outline-none" />
        </div>
        <div className="divide-y divide-slate-100">
          {MOCK_PATIENTS.map(p => (
            <div 
              key={p.id} 
              onClick={() => { setSelectedPatient(p); setNotes(''); setAiSummary(''); setError(''); }}
              className={`p-4 cursor-pointer hover:bg-blue-50 transition-colors ${selectedPatient?.id === p.id ? 'bg-blue-50 border-l-4 border-blue-600' : ''}`}
            >
              <div className="font-medium text-slate-800">{p.name}</div>
              <div className="text-xs text-slate-500 mt-1 flex justify-between">
                <span>{p.mrn}</span>
                <span>{p.gender}</span>
              </div>
              <div className="text-xs text-slate-400 mt-1">Last Enc: {p.lastEncounter}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Workspace */}
      <div className="w-2/3 bg-slate-50 overflow-y-auto p-6">
        {selectedPatient ? (
          <div className="max-w-3xl mx-auto space-y-6">
            
            {/* Patient Header */}
            <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
              <div className="flex justify-between items-start">
                <div>
                   <h2 className="text-2xl font-bold text-slate-800">{selectedPatient.name}</h2>
                   <div className="text-sm text-slate-500 mt-1 space-x-4">
                     <span><strong>MRN:</strong> {selectedPatient.mrn}</span>
                     <span><strong>DOB:</strong> {selectedPatient.dob}</span>
                     <span><strong>Gender:</strong> {selectedPatient.gender}</span>
                   </div>
                </div>
                <span className="bg-green-100 text-green-800 text-xs px-2 py-1 rounded-full font-medium">Active Encounter</span>
              </div>
            </div>

            {/* Warning Banner */}
            <div className="bg-orange-50 border-l-4 border-orange-500 p-4 rounded-r-md">
              <div className="flex">
                <div className="flex-shrink-0">
                  <svg className="h-5 w-5 text-orange-400" viewBox="0 0 20 20" fill="currentColor">
                    <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                  </svg>
                </div>
                <div className="ml-3">
                  <p className="text-sm text-orange-700">
                    <strong>Peringatan Keamanan AI:</strong> Fitur ini hanya untuk bantuan dokumentasi administratif. <br/>
                    Dilarang menggunakan output AI untuk keputusan diagnosis atau perawatan klinis langsung. Selalu verifikasi hasil draft.
                  </p>
                </div>
              </div>
            </div>

            {/* Input Area */}
            <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
              <label className="block text-sm font-medium text-slate-700 mb-2">Catatan Mentah Dokter (Transkrip/Notes)</label>
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Ketik catatan pemeriksaan fisik, keluhan utama, atau tempel transkrip percakapan di sini..."
                className="w-full h-40 p-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none text-sm font-mono"
              />
              <div className="mt-4 flex justify-end">
                <button
                  onClick={handleGenerateSummary}
                  disabled={loading || !notes}
                  className={`flex items-center space-x-2 px-4 py-2 rounded-lg font-medium text-white transition-all ${loading || !notes ? 'bg-slate-300 cursor-not-allowed' : 'bg-indigo-600 hover:bg-indigo-700 shadow-md hover:shadow-lg'}`}
                >
                  {loading ? (
                    <>
                      <svg className="animate-spin -ml-1 mr-3 h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                      </svg>
                      Processing with Gemini...
                    </>
                  ) : (
                    <>
                      <span>✨ Generate Clinical Summary (AI)</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* AI Output */}
            {(aiSummary || error) && (
              <div className={`p-6 rounded-xl shadow-sm border ${error ? 'bg-red-50 border-red-200' : 'bg-indigo-50 border-indigo-200'}`}>
                 {error ? (
                   <p className="text-red-600 text-sm">{error}</p>
                 ) : (
                   <div>
                     <div className="flex justify-between items-center mb-4">
                        <h3 className="text-indigo-900 font-bold flex items-center">
                          <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"></path></svg>
                          AI Generated Draft
                        </h3>
                        <span className="text-xs uppercase tracking-wide font-bold text-indigo-400 border border-indigo-200 px-2 py-1 rounded">Read-Only Preview</span>
                     </div>
                     <div className="prose prose-sm prose-indigo max-w-none bg-white p-4 rounded-lg border border-indigo-100">
                       <pre className="whitespace-pre-wrap font-sans text-slate-700">{aiSummary}</pre>
                     </div>
                     <div className="mt-4 flex gap-3">
                       <button className="flex-1 bg-white border border-slate-300 text-slate-700 py-2 rounded-lg text-sm font-medium hover:bg-slate-50">Edit Draft</button>
                       <button className="flex-1 bg-indigo-600 text-white py-2 rounded-lg text-sm font-medium hover:bg-indigo-700">Approve to EMR</button>
                     </div>
                   </div>
                 )}
              </div>
            )}

          </div>
        ) : (
          <div className="h-full flex flex-col items-center justify-center text-slate-400">
            <svg className="w-16 h-16 mb-4 opacity-50" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0z"></path></svg>
            <p>Pilih Pasien dari menu sebelah kiri untuk memulai.</p>
          </div>
        )}
      </div>
    </div>
  );
}

// ----------------------------------------------------------------------
// MAIN APP SHELL
// ----------------------------------------------------------------------

function App() {
  const [view, setView] = useState<'finance' | 'clinical'>('finance');

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <Header />
      
      <div className="flex flex-1 overflow-hidden">
        {/* Main Sidebar */}
        <aside className="w-64 bg-slate-900 text-slate-300 flex flex-col">
          <div className="p-4">
            <div className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Modules</div>
            <nav className="space-y-1">
              <button 
                onClick={() => setView('finance')}
                className={`w-full flex items-center px-3 py-2 text-sm font-medium rounded-md transition-colors ${view === 'finance' ? 'bg-blue-600 text-white shadow-lg shadow-blue-900/50' : 'hover:bg-slate-800'}`}
              >
                <svg className="mr-3 h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 7h6m0 3.666V19a2 2 0 01-2 2H5a2 2 0 01-2-2V4a2 2 0 012-2h4.535a2 2 0 011.745 1.332l1.352 4.969H15z"></path></svg>
                BLU Finance
              </button>
              <button 
                onClick={() => setView('clinical')}
                className={`w-full flex items-center px-3 py-2 text-sm font-medium rounded-md transition-colors ${view === 'clinical' ? 'bg-blue-600 text-white shadow-lg shadow-blue-900/50' : 'hover:bg-slate-800'}`}
              >
                <svg className="mr-3 h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19.428 15.428a2 2 0 00-1.022-.547l-2.384-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z"></path></svg>
                Clinical Intelligence
              </button>
            </nav>
          </div>
          
          <div className="mt-auto p-4 border-t border-slate-800">
            <div className="flex items-center">
              <div className="h-8 w-8 rounded-full bg-slate-700 flex items-center justify-center text-xs font-bold">AD</div>
              <div className="ml-3">
                <p className="text-sm font-medium text-white">Admin User</p>
                <p className="text-xs text-slate-500">Unit Akuntansi</p>
              </div>
            </div>
          </div>
        </aside>

        {/* Main Content Area */}
        <main className="flex-1 overflow-y-auto">
          {view === 'finance' ? <FinancialModule /> : <ClinicalModule />}
        </main>
      </div>
    </div>
  );
}

const root = createRoot(document.getElementById('root')!);
root.render(<App />);
