import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  CheckCircle2,
  CreditCard,
  FileCheck,
  FileText,
  Printer,
  QrCode,
  Search,
  Send,
  Upload,
} from 'lucide-react';
import { SpmbApplicantRecord, useSchool } from '../context/SchoolContext';
import { SpmbFormInput, validateSpmbForm } from '../utils/schoolLogic';

export const SpmbPage: React.FC = () => {
  const { cms, spmbList, submitSpmbRegistration, searchPublicSpmbStatus } = useSchool();
  const [activeTab, setActiveTab] = useState<'form' | 'status' | 'proof'>('form');
  const [submitting, setSubmitting] = useState(false);
  const [searchingStatus, setSearchingStatus] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submittedRecord, setSubmittedRecord] = useState<SpmbApplicantRecord | null>(
    spmbList[0] || null
  );

  // Status search state
  const [searchQuery, setSearchQuery] = useState('');
  const [searchedRecord, setSearchedRecord] = useState<SpmbApplicantRecord | null>(
    spmbList[0] || null
  );
  const [searchNotFound, setSearchNotFound] = useState(false);

  // Form state
  const [form, setForm] = useState<SpmbFormInput>({
    fullName: '',
    nisn: '',
    birthPlace: '',
    birthDate: '2014-06-15',
    gender: 'L',
    previousSchool: '',
    parentName: '',
    whatsapp: '',
    address: '',
    waveId: cms.spmbConfig.waves[0]?.id || 'gelombang-1',
    paymentMethod: 'qris',
    docKK: '',
    docAkta: '',
    docFoto: '',
    docIjazah: '',
  });

  const [toastNotice, setToastNotice] = useState<string | null>(null);

  const showSpmbNotice = (msg: string) => {
    setToastNotice(msg);
    setTimeout(() => setToastNotice(null), 4000);
  };

  const handleFileSelect = (
    field: 'docKK' | 'docAkta' | 'docFoto' | 'docIjazah',
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (file) {
      setForm((prev) => ({ ...prev, [field]: file.name }));
      setErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
  };

  const handleQuickFillSampleApplicant = () => {
    setForm({
      fullName: 'Muhammad Raffa Al-Fatih',
      nisn: '0128391088',
      birthPlace: 'Kudus',
      birthDate: '2014-08-17',
      gender: 'L',
      previousSchool: 'MI NU Banat / Gebog Kudus',
      parentName: 'Bpk. H. Abdul Karim',
      whatsapp: '082326110578',
      address: 'Desa Besito, Kec. Gebog, Kab. Kudus, Jawa Tengah',
      waveId: cms.spmbConfig.waves[0]?.id || 'gelombang-1',
      paymentMethod: 'qris',
      docKK: 'kartu_keluarga_raffa.pdf',
      docAkta: 'akta_kelahiran_raffa.pdf',
      docFoto: 'pas_foto_raffa_3x4.jpg',
      docIjazah: 'skl_mi_gebog.pdf',
    });
    setErrors({});
    showSpmbNotice(
      'Contoh data calon peserta didik berhasil dimuat. Klik "Kirim Formulir Pendaftaran" untuk menerbitkan Nomor Pendaftaran & Bukti PDF.'
    );
  };

  const handleResetForm = () => {
    setForm({
      fullName: '',
      nisn: '',
      birthPlace: '',
      birthDate: '2014-06-15',
      gender: 'L',
      previousSchool: '',
      parentName: '',
      whatsapp: '',
      address: '',
      waveId: cms.spmbConfig.waves[0]?.id || 'gelombang-1',
      paymentMethod: 'qris',
      docKK: '',
      docAkta: '',
      docFoto: '',
      docIjazah: '',
    });
    setErrors({});
    showSpmbNotice('Formulir pendaftaran telah dikosongkan.');
  };

  const handleDownloadProofTxt = (record: SpmbApplicantRecord) => {
    const content = [
      '====================================================================',
      `BUKTI PENDAFTARAN RESMI SPMB ${cms.spmbConfig.academicYear}`,
      'MTs NU NURUSSALAM KUDUS (NPSN: 20364157 · Akreditasi A)',
      'JL. RAYA BESITO NO. 47 A RT. 4 RW. V, Kec. Gebog, Kab. Kudus, Prov. Jawa Tengah',
      '====================================================================',
      `Nomor Pendaftaran : ${record.regNumber}`,
      `Tanggal Daftar    : ${record.createdAt}`,
      `Nama Lengkap      : ${record.fullName}`,
      `NISN              : ${record.nisn}`,
      `Tempat, Tgl Lahir : ${record.birthPlace}, ${record.birthDate}`,
      `Jenis Kelamin     : ${record.gender === 'L' ? 'Laki-laki' : 'Perempuan'}`,
      `Asal Sekolah      : ${record.previousSchool}`,
      `Orang Tua / Wali  : ${record.parentName}`,
      `WhatsApp Aktif    : ${record.whatsapp}`,
      `Alamat            : ${record.address}`,
      `Metode Pembayaran : ${record.paymentMethod.toUpperCase()} (${record.paymentStatus.toUpperCase()})`,
      `Status Seleksi    : ${record.selectionStatus.replace(/_/g, ' ').toUpperCase()}`,
      `Dokumen Terunggah : ${record.documentsSummary}`,
      '====================================================================',
      `Kontak Sekretariat: WhatsApp ${cms.topBar.whatsappDisplay}`,
      'Lokasi Maps       : https://www.google.com/maps?q=-6.7542,110.8429',
    ].join('\n');

    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Bukti-${record.regNumber}-MTs-NU-NURUSSALAM-KUDUS.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showSpmbNotice(`File Bukti Pendaftaran (${record.regNumber}) berhasil diunduh.`);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const validation = validateSpmbForm(form);
    if (!validation.valid) {
      setErrors(validation.errors);
      showSpmbNotice('Mohon lengkapi seluruh kolom wajib yang ditandai merah.');
      return;
    }

    setErrors({});
    setSubmitting(true);
    try {
      const record = await submitSpmbRegistration(form);
      setSubmittedRecord(record);
      setSearchedRecord(record);
      setActiveTab('proof');
      showSpmbNotice(
        `Pendaftaran berhasil terkirim & tersimpan di server! Nomor Pendaftaran Unik Anda: ${record.regNumber}.`
      );
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Gagal mengirim pendaftaran ke server madrasah. Silakan coba lagi.';
      setErrors({ submit: msg });
      showSpmbNotice(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleSearchStatus = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = searchQuery.trim();
    if (!clean) {
      if (spmbList[0]) {
        setSearchingStatus(true);
        try {
          const fresh = await searchPublicSpmbStatus(spmbList[0].regNumber);
          const resolved = fresh || spmbList[0];
          setSearchedRecord(resolved);
          setSearchQuery(resolved.regNumber);
          setSearchNotFound(false);
          showSpmbNotice(`Menampilkan status pendaftar terbaru: ${resolved.regNumber}`);
        } finally {
          setSearchingStatus(false);
        }
      }
      return;
    }

    setSearchingStatus(true);
    try {
      const match = await searchPublicSpmbStatus(clean);
      if (match) {
        setSearchedRecord(match);
        setSearchNotFound(false);
        showSpmbNotice(`Data ditemukan untuk pendaftar: ${match.fullName}`);
      } else {
        setSearchedRecord(null);
        setSearchNotFound(true);
      }
    } finally {
      setSearchingStatus(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F5F7F5] py-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        {/* Header Banner */}
        <div className="bg-[#064D32] text-white rounded-2xl p-8 sm:p-10 border border-[#C8A44D]/30 no-print">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="space-y-2 max-w-2xl">
              <p className="text-xs font-bold text-[#C8A44D] tracking-wide">
                PORTAL RESMI PENERIMAAN PESERTA DIDIK BARU · TAHUN AJARAN{' '}
                {cms.spmbConfig.academicYear}
              </p>
              <h1 className="text-2xl sm:text-4xl font-extrabold text-white">
                SPMB Online MTs NU NURUSSALAM KUDUS
              </h1>
              <p className="text-sm text-white/85 leading-relaxed">
                Layanan pendaftaran siswa baru terintegrasi dengan verifikasi dokumen digital, pilihan pembayaran Transfer / QRIS / Tunai, cetak bukti pendaftaran PDF, dan notifikasi WhatsApp otomatis.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setActiveTab('form')}
                className={`px-4 py-2.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                  activeTab === 'form'
                    ? 'bg-[#C8A44D] text-[#102B3F]'
                    : 'bg-white/10 text-white hover:bg-white/20'
                }`}
              >
                1. Formulir Pendaftaran
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('proof')}
                className={`px-4 py-2.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                  activeTab === 'proof'
                    ? 'bg-[#C8A44D] text-[#102B3F]'
                    : 'bg-white/10 text-white hover:bg-white/20'
                }`}
              >
                2. Bukti Pendaftaran PDF
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('status')}
                className={`px-4 py-2.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                  activeTab === 'status'
                    ? 'bg-[#C8A44D] text-[#102B3F]'
                    : 'bg-white/10 text-white hover:bg-white/20'
                }`}
              >
                3. Lacak Status Seleksi
              </button>
            </div>
          </div>

          {/* Multi-Gelombang Summary Strip */}
          <div className="mt-8 pt-6 border-t border-white/15 grid grid-cols-1 md:grid-cols-2 gap-4">
            {cms.spmbConfig.waves.map((wave) => (
              <div
                key={wave.id}
                className="bg-white/10 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
              >
                <div>
                  <div className="text-sm font-bold text-white">{wave.name}</div>
                  <div className="text-xs text-white/80 mt-0.5">
                    Periode: {wave.period} · Kuota: {wave.quota}
                  </div>
                </div>
                <div className="text-right">
                  <span className="text-xs font-bold text-[#C8A44D]">
                    {wave.status}
                  </span>
                  <div className="text-[11px] text-white/75">
                    Biaya: {wave.registrationFee}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {toastNotice && (
          <div
            role="status"
            className="bg-[#087A48] text-white px-4 py-3 rounded-xl text-xs font-bold flex items-center gap-2 shadow-sm no-print"
          >
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{toastNotice}</span>
          </div>
        )}

        {/* TAB 1: FORMULIR PENDAFTARAN ONLINE */}
        {activeTab === 'form' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            <form
              onSubmit={handleSubmit}
              noValidate
              className="lg:col-span-8 bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-8"
            >
              <div className="pb-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-extrabold text-[#102B3F]">
                    Formulir Pendaftaran Calon Peserta Didik Baru
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Isi seluruh data sesuai Kartu Keluarga (KK) dan Akta Kelahiran.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleQuickFillSampleApplicant}
                    className="px-3 py-1.5 text-xs font-bold text-[#087A48] bg-[#F5F7F5] hover:bg-slate-200 border border-[#087A48]/30 rounded-lg cursor-pointer"
                  >
                    Isi Contoh Data Pendaftar
                  </button>
                  <button
                    type="button"
                    onClick={handleResetForm}
                    className="px-3 py-1.5 text-xs font-semibold text-slate-600 bg-white hover:bg-slate-100 border border-slate-300 rounded-lg cursor-pointer"
                  >
                    Reset Form
                  </button>
                </div>
              </div>

              {Object.keys(errors).length > 0 && (
                <div
                  role="alert"
                  className="bg-red-50 border border-red-200 rounded-xl p-4 text-xs text-red-700 space-y-1"
                >
                  <div className="font-bold flex items-center gap-1.5">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>Mohon periksa kembali isian formulir berikut:</span>
                  </div>
                  <ul className="list-disc list-inside space-y-0.5">
                    {Object.values(errors).map((err, i) => (
                      <li key={i}>{err}</li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Bagian A: Identitas Calon Siswa */}
              <div className="space-y-4">
                <h3 className="text-xs font-bold text-[#087A48] uppercase tracking-wider">
                  A. Data Diri Calon Peserta Didik
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="spmb-fullname"
                      className="block text-xs font-bold text-[#102B3F] mb-1.5"
                    >
                      Nama Lengkap Siswa *
                    </label>
                    <input
                      id="spmb-fullname"
                      type="text"
                      required
                      value={form.fullName}
                      onChange={(e) =>
                        setForm((p) => ({ ...p, fullName: e.target.value }))
                      }
                      placeholder="Contoh: Ahmad Fauzi"
                      className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#087A48]"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="spmb-nisn"
                      className="block text-xs font-bold text-[#102B3F] mb-1.5"
                    >
                      NISN (Nomor Induk Siswa Nasional) *
                    </label>
                    <input
                      id="spmb-nisn"
                      type="text"
                      required
                      value={form.nisn}
                      onChange={(e) =>
                        setForm((p) => ({ ...p, nisn: e.target.value }))
                      }
                      placeholder="10 digit angka NISN"
                      className="w-full px-3.5 py-2.5 text-sm font-mono-tabular border border-slate-300 rounded-lg focus:outline-none focus:border-[#087A48]"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="spmb-birthplace"
                      className="block text-xs font-bold text-[#102B3F] mb-1.5"
                    >
                      Tempat Lahir *
                    </label>
                    <input
                      id="spmb-birthplace"
                      type="text"
                      required
                      value={form.birthPlace}
                      onChange={(e) =>
                        setForm((p) => ({ ...p, birthPlace: e.target.value }))
                      }
                      placeholder="Contoh: Kudus"
                      className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#087A48]"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="spmb-birthdate"
                      className="block text-xs font-bold text-[#102B3F] mb-1.5"
                    >
                      Tanggal Lahir *
                    </label>
                    <input
                      id="spmb-birthdate"
                      type="date"
                      required
                      value={form.birthDate}
                      onChange={(e) =>
                        setForm((p) => ({ ...p, birthDate: e.target.value }))
                      }
                      className="w-full px-3.5 py-2.5 text-sm font-mono-tabular border border-slate-300 rounded-lg focus:outline-none focus:border-[#087A48]"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="spmb-gender"
                      className="block text-xs font-bold text-[#102B3F] mb-1.5"
                    >
                      Jenis Kelamin *
                    </label>
                    <select
                      id="spmb-gender"
                      value={form.gender}
                      onChange={(e) =>
                        setForm((p) => ({
                          ...p,
                          gender: e.target.value as 'L' | 'P',
                        }))
                      }
                      className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#087A48] bg-white"
                    >
                      <option value="L">Laki-laki (L)</option>
                      <option value="P">Perempuan (P)</option>
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="spmb-prevschool"
                      className="block text-xs font-bold text-[#102B3F] mb-1.5"
                    >
                      Asal Sekolah (SD / MI) *
                    </label>
                    <input
                      id="spmb-prevschool"
                      type="text"
                      required
                      value={form.previousSchool}
                      onChange={(e) =>
                        setForm((p) => ({
                          ...p,
                          previousSchool: e.target.value,
                        }))
                      }
                      placeholder="Contoh: MI NU Gebog Kudus"
                      className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#087A48]"
                    />
                  </div>
                </div>
              </div>

              {/* Bagian B: Data Orang Tua / Wali & Kontak WhatsApp */}
              <div className="space-y-4 pt-4 border-t border-slate-200">
                <h3 className="text-xs font-bold text-[#087A48] uppercase tracking-wider">
                  B. Data Orang Tua / Wali &amp; Kontak WhatsApp
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="spmb-parent"
                      className="block text-xs font-bold text-[#102B3F] mb-1.5"
                    >
                      Nama Orang Tua / Wali *
                    </label>
                    <input
                      id="spmb-parent"
                      type="text"
                      required
                      value={form.parentName}
                      onChange={(e) =>
                        setForm((p) => ({ ...p, parentName: e.target.value }))
                      }
                      placeholder="Nama Ayah/Ibu/Wali"
                      className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#087A48]"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="spmb-whatsapp"
                      className="block text-xs font-bold text-[#102B3F] mb-1.5"
                    >
                      Nomor WhatsApp Aktif (Notifikasi Fonnte) *
                    </label>
                    <input
                      id="spmb-whatsapp"
                      type="tel"
                      required
                      value={form.whatsapp}
                      onChange={(e) =>
                        setForm((p) => ({ ...p, whatsapp: e.target.value }))
                      }
                      placeholder="Contoh: 082326110578"
                      className="w-full px-3.5 py-2.5 text-sm font-mono-tabular border border-slate-300 rounded-lg focus:outline-none focus:border-[#087A48]"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label
                      htmlFor="spmb-address"
                      className="block text-xs font-bold text-[#102B3F] mb-1.5"
                    >
                      Alamat Lengkap Tempat Tinggal *
                    </label>
                    <textarea
                      id="spmb-address"
                      rows={2}
                      required
                      value={form.address}
                      onChange={(e) =>
                        setForm((p) => ({ ...p, address: e.target.value }))
                      }
                      placeholder="Desa/Kelurahan, RT/RW, Kecamatan, Kabupaten"
                      className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#087A48]"
                    />
                  </div>
                </div>
              </div>

              {/* Bagian C: Unggah Dokumen Persyaratan */}
              <div className="space-y-4 pt-4 border-t border-slate-200">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-bold text-[#087A48] uppercase tracking-wider">
                    C. Unggah Dokumen Persyaratan (PDF / JPG / PNG)
                  </h3>
                  <button
                    type="button"
                    onClick={() => {
                      setForm((p) => ({
                        ...p,
                        docKK: p.docKK || 'kartu_keluarga.pdf',
                        docAkta: p.docAkta || 'akta_kelahiran.pdf',
                        docFoto: p.docFoto || 'pas_foto_3x4.jpg',
                        docIjazah: p.docIjazah || 'skl_madrasah.pdf',
                      }));
                      setErrors((prev) => {
                        const next = { ...prev };
                        delete next.docKK;
                        delete next.docAkta;
                        delete next.docFoto;
                        return next;
                      });
                      showSpmbNotice('Nama berkas dokumen persyaratan contoh berhasil dimuat.');
                    }}
                    className="text-xs font-semibold text-[#087A48] hover:underline cursor-pointer"
                  >
                    Gunakan Nama Berkas Contoh
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* KK */}
                  <div className="p-3.5 rounded-xl border border-slate-200 bg-[#F5F7F5] space-y-2">
                    <label
                      htmlFor="file-kk"
                      className="block text-xs font-bold text-[#102B3F]"
                    >
                      1. Kartu Keluarga (KK) *
                    </label>
                    <input
                      id="file-kk"
                      type="file"
                      accept=".pdf,.jpg,.jpeg,.png"
                      onChange={(e) => handleFileSelect('docKK', e)}
                      className="block w-full text-xs text-slate-600 file:mr-3 file:py-1.5 file:px-3 file:rounded-md file:border-0 file:text-xs file:font-semibold file:bg-[#087A48] file:text-white hover:file:bg-[#064D32]"
                    />
                    <input
                      type="text"
                      aria-label="Nama Berkas Kartu Keluarga"
                      value={form.docKK}
                      onChange={(e) =>
                        setForm((p) => ({ ...p, docKK: e.target.value }))
                      }
                      placeholder="Atau ketik nama file KK (misal: kk_siswa.pdf)"
                      className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-md"
                    />
                  </div>

                  {/* Akta */}
                  <div className="p-3.5 rounded-xl border border-slate-200 bg-[#F5F7F5] space-y-2">
                    <label
                      htmlFor="file-akta"
                      className="block text-xs font-bold text-[#102B3F]"
                    >
                      2. Akta Kelahiran *
                    </label>
                    <input
                      id="file-akta"
                      type="file"
                      accept=".pdf,.jpg,.jpeg,.png"
                      onChange={(e) => handleFileSelect('docAkta', e)}
                      className="block w-full text-xs text-slate-600 file:mr-3 file:py-1.5 file:px-3 file:rounded-md file:border-0 file:text-xs file:font-semibold file:bg-[#087A48] file:text-white hover:file:bg-[#064D32]"
                    />
                    <input
                      type="text"
                      aria-label="Nama Berkas Akta Kelahiran"
                      value={form.docAkta}
                      onChange={(e) =>
                        setForm((p) => ({ ...p, docAkta: e.target.value }))
                      }
                      placeholder="Atau ketik nama file Akta (misal: akta_siswa.pdf)"
                      className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-md"
                    />
                  </div>

                  {/* Pas Foto */}
                  <div className="p-3.5 rounded-xl border border-slate-200 bg-[#F5F7F5] space-y-2">
                    <label
                      htmlFor="file-foto"
                      className="block text-xs font-bold text-[#102B3F]"
                    >
                      3. Pas Foto Resmi (3x4) *
                    </label>
                    <input
                      id="file-foto"
                      type="file"
                      accept=".jpg,.jpeg,.png"
                      onChange={(e) => handleFileSelect('docFoto', e)}
                      className="block w-full text-xs text-slate-600 file:mr-3 file:py-1.5 file:px-3 file:rounded-md file:border-0 file:text-xs file:font-semibold file:bg-[#087A48] file:text-white hover:file:bg-[#064D32]"
                    />
                    <input
                      type="text"
                      aria-label="Nama Berkas Pas Foto"
                      value={form.docFoto}
                      onChange={(e) =>
                        setForm((p) => ({ ...p, docFoto: e.target.value }))
                      }
                      placeholder="Atau ketik nama file Foto (misal: pas_foto.jpg)"
                      className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-md"
                    />
                  </div>

                  {/* Ijazah / SKL */}
                  <div className="p-3.5 rounded-xl border border-slate-200 bg-[#F5F7F5] space-y-2">
                    <label
                      htmlFor="file-ijazah"
                      className="block text-xs font-bold text-[#102B3F]"
                    >
                      4. Ijazah / SKL / Dokumen Tambahan (Opsional)
                    </label>
                    <input
                      id="file-ijazah"
                      type="file"
                      accept=".pdf,.jpg,.jpeg,.png"
                      onChange={(e) => handleFileSelect('docIjazah', e)}
                      className="block w-full text-xs text-slate-600 file:mr-3 file:py-1.5 file:px-3 file:rounded-md file:border-0 file:text-xs file:font-semibold file:bg-[#087A48] file:text-white hover:file:bg-[#064D32]"
                    />
                    <input
                      type="text"
                      aria-label="Nama Berkas Ijazah atau SKL"
                      value={form.docIjazah}
                      onChange={(e) =>
                        setForm((p) => ({ ...p, docIjazah: e.target.value }))
                      }
                      placeholder="Bisa menyusul (misal: skl_sd.pdf)"
                      className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-md"
                    />
                  </div>
                </div>
              </div>

              {/* Bagian D: Gelombang & Metode Pembayaran */}
              <div className="space-y-4 pt-4 border-t border-slate-200">
                <h3 className="text-xs font-bold text-[#087A48] uppercase tracking-wider">
                  D. Pilihan Gelombang &amp; Metode Pembayaran
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="spmb-wave"
                      className="block text-xs font-bold text-[#102B3F] mb-1.5"
                    >
                      Pilih Gelombang Pendaftaran *
                    </label>
                    <select
                      id="spmb-wave"
                      value={form.waveId}
                      onChange={(e) =>
                        setForm((p) => ({ ...p, waveId: e.target.value }))
                      }
                      className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#087A48] bg-white"
                    >
                      {cms.spmbConfig.waves.map((w) => (
                        <option key={w.id} value={w.id}>
                          {w.name} ({w.status})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="spmb-payment"
                      className="block text-xs font-bold text-[#102B3F] mb-1.5"
                    >
                      Metode Pembayaran Administrasi *
                    </label>
                    <select
                      id="spmb-payment"
                      value={form.paymentMethod}
                      onChange={(e) =>
                        setForm((p) => ({
                          ...p,
                          paymentMethod: e.target.value as
                            | 'transfer'
                            | 'qris'
                            | 'tunai',
                        }))
                      }
                      className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#087A48] bg-white"
                    >
                      <option value="qris">QRIS Resmi Madrasah</option>
                      <option value="transfer">Transfer Rekening Bank</option>
                      <option value="tunai">
                        Pembayaran Tunai di Sekretariat SPMB
                      </option>
                    </select>
                  </div>
                </div>
              </div>

              <div className="pt-4 border-t border-slate-200 flex flex-wrap items-center justify-between gap-4">
                <p className="text-xs text-slate-500">
                  Dengan mengirim formulir ini, Anda mendapatkan Nomor Pendaftaran Unik &amp; Bukti Pendaftaran PDF.
                </p>
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center gap-2 px-6 py-3 text-sm font-bold text-white bg-[#087A48] hover:bg-[#064D32] rounded-lg transition-colors cursor-pointer disabled:opacity-50"
                >
                  <Send className="w-4 h-4" />
                  <span>
                    {submitting
                      ? 'Memproses Pendaftaran...'
                      : 'Kirim Formulir Pendaftaran'}
                  </span>
                </button>
              </div>
            </form>

            {/* Right Sidebar: Payment & Verification Guide */}
            <div className="lg:col-span-4 space-y-6">
              <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
                <h3 className="text-sm font-extrabold text-[#102B3F] flex items-center gap-2">
                  <CreditCard className="w-4 h-4 text-[#087A48]" />
                  <span>Informasi Pembayaran Resmi</span>
                </h3>
                <div className="space-y-3 text-xs text-slate-600">
                  <div className="p-3.5 rounded-xl bg-[#F5F7F5] border border-slate-200 space-y-1">
                    <div className="font-bold text-[#102B3F] flex items-center gap-1.5">
                      <QrCode className="w-4 h-4 text-[#087A48]" />
                      <span>1. Pembayaran via QRIS</span>
                    </div>
                    <p>{cms.spmbConfig.qrisMerchantName}</p>
                  </div>
                  <div className="p-3.5 rounded-xl bg-[#F5F7F5] border border-slate-200 space-y-1">
                    <div className="font-bold text-[#102B3F]">
                      2. Transfer Bank Resmi
                    </div>
                    <p>{cms.spmbConfig.bankAccountInfo}</p>
                  </div>
                  <div className="p-3.5 rounded-xl bg-[#F5F7F5] border border-slate-200 space-y-1">
                    <div className="font-bold text-[#102B3F]">
                      3. Pembayaran Tunai
                    </div>
                    <p>
                      Datang langsung ke Sekretariat Panitia SPMB MTs NU NURUSSALAM KUDUS (JL. RAYA BESITO NO. 47 A RT. 4 RW. V, Kec. Gebog, Kab. Kudus) dengan membawa cetak Bukti Pendaftaran.
                    </p>
                  </div>
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-3">
                <h3 className="text-sm font-extrabold text-[#102B3F] flex items-center gap-2">
                  <Upload className="w-4 h-4 text-[#087A48]" />
                  <span>Alur Seleksi &amp; Daftar Ulang</span>
                </h3>
                <ol className="space-y-2 text-xs text-slate-600 list-decimal list-inside">
                  <li>Isi formulir pendaftaran online &amp; unggah dokumen.</li>
                  <li>Dapatkan Nomor Pendaftaran Unik &amp; Bukti PDF.</li>
                  <li>Verifikasi berkas &amp; pembayaran oleh Panitia SPMB.</li>
                  <li>Terima notifikasi WhatsApp Fonnte hasil seleksi.</li>
                  <li>Daftar ulang &amp; konversi otomatis ke Database Siswa Aktif.</li>
                </ol>
                <div className="pt-2">
                  <Link
                    to="/portal"
                    className="text-xs font-bold text-[#087A48] hover:underline"
                  >
                    Login Dashboard Panitia SPMB →
                  </Link>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: BUKTI PENDAFTARAN PDF (Printable Card) */}
        {activeTab === 'proof' && (
          <div className="max-w-3xl mx-auto space-y-6">
            {submittedRecord ? (
              <div className="bg-white border-2 border-[#087A48] rounded-2xl p-8 shadow-sm space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-200">
                  <div>
                    <p className="text-xs font-bold text-[#087A48]">
                      BUKTI PENDAFTARAN RESMI SPMB {cms.spmbConfig.academicYear}
                    </p>
                    <h2 className="text-xl font-extrabold text-[#102B3F] mt-0.5">
                      MTs NU NURUSSALAM KUDUS
                    </h2>
                    <p className="text-xs text-slate-500">
                      JL. RAYA BESITO NO. 47 A RT. 4 RW. V, Kec. Gebog, Kab. Kudus, Prov. Jawa Tengah · NPSN: 20364157 · Akreditasi A · WA:{' '}
                      {cms.topBar.whatsappDisplay}
                    </p>
                  </div>
                  <div className="text-left sm:text-right">
                    <span className="text-[11px] text-slate-500 block">
                      Nomor Pendaftaran Unik
                    </span>
                    <span className="text-lg font-extrabold font-mono-tabular text-[#087A48]">
                      {submittedRecord.regNumber}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                  <div className="space-y-1">
                    <span className="text-slate-500">Nama Calon Peserta Didik</span>
                    <p className="text-sm font-bold text-[#102B3F]">
                      {submittedRecord.fullName}
                    </p>
                  </div>
                  <div className="space-y-1">
                    <span className="text-slate-500">NISN</span>
                    <p className="text-sm font-bold font-mono-tabular text-[#102B3F]">
                      {submittedRecord.nisn}
                    </p>
                  </div>
                  <div className="space-y-1">
                    <span className="text-slate-500">Tempat, Tanggal Lahir</span>
                    <p className="text-sm font-semibold text-[#102B3F]">
                      {submittedRecord.birthPlace}, {submittedRecord.birthDate}
                    </p>
                  </div>
                  <div className="space-y-1">
                    <span className="text-slate-500">Asal Sekolah (SD/MI)</span>
                    <p className="text-sm font-semibold text-[#102B3F]">
                      {submittedRecord.previousSchool}
                    </p>
                  </div>
                  <div className="space-y-1">
                    <span className="text-slate-500">Nama Orang Tua / Wali</span>
                    <p className="text-sm font-semibold text-[#102B3F]">
                      {submittedRecord.parentName}
                    </p>
                  </div>
                  <div className="space-y-1">
                    <span className="text-slate-500">Nomor WhatsApp Terdaftar</span>
                    <p className="text-sm font-mono-tabular font-semibold text-[#102B3F]">
                      {submittedRecord.whatsapp}
                    </p>
                  </div>
                  <div className="space-y-1">
                    <span className="text-slate-500">Metode Pembayaran</span>
                    <p className="text-sm font-semibold uppercase text-[#102B3F]">
                      {submittedRecord.paymentMethod} ({submittedRecord.paymentStatus})
                    </p>
                  </div>
                  <div className="space-y-1">
                    <span className="text-slate-500">Status Verifikasi Panitia</span>
                    <p className="text-sm font-bold text-[#087A48] uppercase">
                      {submittedRecord.selectionStatus.replace(/_/g, ' ')}
                    </p>
                  </div>
                  <div className="sm:col-span-2 space-y-1 pt-2 border-t border-slate-100">
                    <span className="text-slate-500">Ringkasan Dokumen Terunggah</span>
                    <p className="text-xs font-mono-tabular text-slate-700">
                      {submittedRecord.documentsSummary}
                    </p>
                  </div>
                </div>

                <div className="pt-6 border-t border-slate-200 flex flex-wrap items-center justify-between gap-4 no-print">
                  <div className="flex items-center gap-2 text-xs text-[#087A48] font-semibold">
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Notifikasi pendaftaran telah dijadwalkan via Fonnte WhatsApp Gateway</span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleDownloadProofTxt(submittedRecord)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-[#102B3F] bg-[#F5F7F5] hover:bg-slate-200 border border-slate-300 rounded-lg cursor-pointer"
                    >
                      <FileText className="w-4 h-4 text-[#087A48]" />
                      <span>Unduh Bukti (.TXT)</span>
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        setSearchQuery(submittedRecord.regNumber);
                        setActiveTab('status');
                        const fresh = await searchPublicSpmbStatus(submittedRecord.regNumber);
                        setSearchedRecord(fresh || submittedRecord);
                        setSearchNotFound(false);
                      }}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-[#102B3F] bg-[#F5F7F5] hover:bg-slate-200 border border-slate-300 rounded-lg cursor-pointer"
                    >
                      <Search className="w-4 h-4 text-[#087A48]" />
                      <span>Lacak Status Seleksi</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => window.print()}
                      className="inline-flex items-center gap-2 px-4 py-2 text-xs font-bold text-white bg-[#087A48] hover:bg-[#064D32] rounded-lg cursor-pointer"
                    >
                      <Printer className="w-4 h-4" />
                      <span>Cetak / Simpan Bukti PDF</span>
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center space-y-3">
                <FileText className="w-8 h-8 text-[#087A48] mx-auto" />
                <h3 className="text-base font-bold text-[#102B3F]">
                  Belum Ada Bukti Pendaftaran Aktif
                </h3>
                <p className="text-xs text-slate-600">
                  Silakan isi formulir pendaftaran terlebih dahulu untuk menerbitkan Kartu Bukti Pendaftaran PDF.
                </p>
                <button
                  type="button"
                  onClick={() => setActiveTab('form')}
                  className="px-4 py-2 text-xs font-bold text-white bg-[#087A48] hover:bg-[#064D32] rounded-lg cursor-pointer"
                >
                  Isi Formulir Pendaftaran →
                </button>
              </div>
            )}
          </div>
        )}

        {/* TAB 3: SISTEM PELACAKAN STATUS PENDAFTARAN */}
        {activeTab === 'status' && (
          <div className="max-w-4xl mx-auto space-y-6">
            <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-6">
              <div>
                <h2 className="text-lg font-extrabold text-[#102B3F]">
                  Pelacakan Status Verifikasi &amp; Hasil Seleksi SPMB
                </h2>
                <p className="text-xs text-slate-600 mt-1">
                  Masukkan Nomor Pendaftaran Unik (contoh:{' '}
                  <span className="font-mono-tabular font-bold">
                    SPMB-2027-1001-001
                  </span>
                  ), NISN, atau Nama Siswa.
                </p>
              </div>

              <form onSubmit={handleSearchStatus} className="flex gap-3">
                <input
                  type="text"
                  aria-label="Cari Nomor Pendaftaran atau NISN"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Ketik Nomor Pendaftaran (SPMB-2027-...) atau NISN..."
                  className="flex-1 px-4 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#087A48]"
                />
                <button
                  type="submit"
                  disabled={searchingStatus}
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-bold text-white bg-[#087A48] hover:bg-[#064D32] rounded-lg cursor-pointer shrink-0 disabled:opacity-50"
                >
                  <Search className="w-4 h-4" />
                  <span>{searchingStatus ? 'Mencari...' : 'Cek Status'}</span>
                </button>
              </form>

              {spmbList.length > 0 && (
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="text-slate-500 font-semibold">
                    Pendaftar Terbaru ({Math.min(10, spmbList.length)} dari {spmbList.length}):
                  </span>
                  {spmbList.slice(0, 10).map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={async () => {
                        setSearchQuery(item.regNumber);
                        const fresh = await searchPublicSpmbStatus(item.regNumber);
                        setSearchedRecord(fresh || item);
                        setSearchNotFound(false);
                      }}
                      className="px-2.5 py-1 rounded-lg bg-[#F5F7F5] hover:bg-slate-200 border border-slate-300 font-mono-tabular font-bold text-[#087A48] cursor-pointer"
                    >
                      {item.regNumber} ({item.fullName})
                    </button>
                  ))}
                  {spmbList.length > 10 && (
                    <span className="text-[11px] text-slate-500">
                      Gunakan kolom pencarian di atas untuk mencari pendaftar lainnya.
                    </span>
                  )}
                </div>
              )}

              {searchNotFound && (
                <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-800">
                  Data pendaftaran tidak ditemukan. Pastikan Nomor Pendaftaran atau NISN sesuai dengan Bukti Pendaftaran Anda.
                </div>
              )}

              {searchedRecord && (
                <div className="p-6 rounded-xl bg-[#F5F7F5] border border-slate-200 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-slate-200">
                    <div>
                      <span className="text-xs font-mono-tabular font-bold text-[#087A48]">
                        {searchedRecord.regNumber}
                      </span>
                      <h3 className="text-base font-extrabold text-[#102B3F]">
                        {searchedRecord.fullName} (NISN: {searchedRecord.nisn})
                      </h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setSubmittedRecord(searchedRecord);
                        setActiveTab('proof');
                      }}
                      className="inline-flex items-center gap-1.5 text-xs font-bold text-[#087A48] hover:underline cursor-pointer"
                    >
                      <FileCheck className="w-4 h-4" />
                      <span>Lihat Kartu Bukti PDF</span>
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
                    <div className="bg-white p-3.5 rounded-lg border border-slate-200">
                      <span className="text-slate-500 block">
                        Status Pembayaran
                      </span>
                      <span className="text-sm font-bold text-[#102B3F] uppercase mt-1 block">
                        {searchedRecord.paymentStatus} ({searchedRecord.paymentMethod})
                      </span>
                    </div>
                    <div className="bg-white p-3.5 rounded-lg border border-slate-200">
                      <span className="text-slate-500 block">
                        Status Verifikasi &amp; Seleksi
                      </span>
                      <span className="text-sm font-bold text-[#087A48] uppercase mt-1 block">
                        {searchedRecord.selectionStatus.replace(/_/g, ' ')}
                      </span>
                    </div>
                    <div className="bg-white p-3.5 rounded-lg border border-slate-200">
                      <span className="text-slate-500 block">
                        Status Konversi Siswa Aktif
                      </span>
                      <span className="text-sm font-bold text-[#102B3F] mt-1 block">
                        {searchedRecord.convertedToStudent
                          ? 'Terdaftar di SIAKAD Siswa Aktif'
                          : 'Menunggu Daftar Ulang Final'}
                      </span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
