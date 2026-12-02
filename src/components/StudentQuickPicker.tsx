import React, { useEffect, useMemo, useRef, useState } from 'react';
import { CheckCircle2, ChevronDown, Search, UserCheck, X } from 'lucide-react';
import {
  filterStudentsByQuery,
  findExactStudentByQuery,
  SearchableStudentItem,
} from '../utils/schoolLogic';

interface StudentQuickPickerProps<T extends SearchableStudentItem> {
  id?: string;
  students: T[];
  selectedNisn: string;
  onSelectNisn: (nisn: string) => void;
  placeholder?: string;
  compact?: boolean;
}

export function StudentQuickPicker<T extends SearchableStudentItem>({
  id,
  students,
  selectedNisn,
  onSelectNisn,
  placeholder = 'Ketik No. NISN atau Nama anak didik (misal: 0128391001 atau Zidan)...',
  compact = false,
}: StudentQuickPickerProps<T>) {
  const containerRef = useRef<HTMLDivElement>(null);
  const lastExternalNisnRef = useRef<string>(selectedNisn);

  const selectedStudent = useMemo(
    () => students.find((s) => s.nisn === selectedNisn),
    [students, selectedNisn]
  );

  const [query, setQuery] = useState<string>(() => {
    const initial = students.find((s) => s.nisn === selectedNisn);
    return initial ? `${initial.fullName} — ${initial.nisn}` : '';
  });
  const [isOpen, setIsOpen] = useState(false);
  const [highlightIndex, setHighlightIndex] = useState(0);

  // Sync display text when selectedNisn is updated externally (e.g. "Isi Contoh Data", form reset, or edit modal open)
  useEffect(() => {
    if (selectedNisn !== lastExternalNisnRef.current) {
      lastExternalNisnRef.current = selectedNisn;
      if (!selectedNisn) {
        setQuery('');
      } else {
        const match = students.find((s) => s.nisn === selectedNisn);
        if (match) {
          setQuery(`${match.fullName} — ${match.nisn}`);
        } else {
          setQuery(selectedNisn);
        }
      }
    }
  }, [selectedNisn, students]);

  // Close suggestions dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // When a student is already selected and query displays their formatted label, show all students on click
  const effectiveSearchTerm = useMemo(() => {
    if (
      selectedStudent &&
      query.trim() === `${selectedStudent.fullName} — ${selectedStudent.nisn}`
    ) {
      return '';
    }
    return query;
  }, [query, selectedStudent]);

  const filteredStudents = useMemo(
    () => filterStudentsByQuery(students, effectiveSearchTerm, 20),
    [students, effectiveSearchTerm]
  );

  const handleSelectStudent = (student: T) => {
    lastExternalNisnRef.current = student.nisn;
    setQuery(`${student.fullName} — ${student.nisn}`);
    onSelectNisn(student.nisn);
    setIsOpen(false);
    setHighlightIndex(0);
  };

  const handleInputChange = (val: string) => {
    setQuery(val);
    setIsOpen(true);
    setHighlightIndex(0);

    const exact = findExactStudentByQuery(students, val);
    if (exact) {
      lastExternalNisnRef.current = exact.nisn;
      onSelectNisn(exact.nisn);
      setIsOpen(false);
      return;
    }

    // Clear stale NISN selection when user modifies the search text so they don't submit a wrong student
    if (selectedNisn) {
      lastExternalNisnRef.current = '';
      onSelectNisn('');
    }
  };

  const handleClear = () => {
    lastExternalNisnRef.current = '';
    setQuery('');
    onSelectNisn('');
    setIsOpen(true);
    setHighlightIndex(0);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!isOpen && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
      setIsOpen(true);
      return;
    }

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setHighlightIndex((prev) =>
        filteredStudents.length > 0 ? (prev + 1) % filteredStudents.length : 0
      );
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHighlightIndex((prev) =>
        filteredStudents.length > 0
          ? (prev - 1 + filteredStudents.length) % filteredStudents.length
          : 0
      );
    } else if (e.key === 'Enter' && isOpen && filteredStudents.length > 0) {
      e.preventDefault();
      const target = filteredStudents[highlightIndex] || filteredStudents[0];
      if (target) {
        handleSelectStudent(target);
      }
    } else if (e.key === 'Escape') {
      setIsOpen(false);
    }
  };

  return (
    <div ref={containerRef} className="relative space-y-1.5">
      <div className="relative flex items-center">
        <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 pointer-events-none" />
        <input
          id={id}
          type="text"
          role="combobox"
          aria-expanded={isOpen}
          aria-autocomplete="list"
          value={query}
          onFocus={() => setIsOpen(true)}
          onBlur={() => setIsOpen(false)}
          onChange={(e) => handleInputChange(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          autoComplete="off"
          className={`w-full pl-8 pr-14 py-2 text-xs bg-white border rounded-lg focus:outline-none transition-colors ${
            selectedStudent
              ? 'border-[#087A48] ring-1 ring-[#087A48]/20 text-[#102B3F] font-semibold'
              : 'border-slate-300 focus:border-[#087A48]'
          }`}
        />

        <div className="absolute right-1.5 flex items-center gap-0.5">
          {query && (
            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={handleClear}
              aria-label="Hapus pencarian siswa"
              className="p-1 text-slate-400 hover:text-slate-700 rounded cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => setIsOpen((prev) => !prev)}
            aria-label="Tampilkan daftar siswa"
            className="p-1 text-slate-400 hover:text-[#087A48] rounded cursor-pointer"
          >
            <ChevronDown
              className={`w-3.5 h-3.5 transition-transform ${
                isOpen ? 'rotate-180' : ''
              }`}
            />
          </button>
        </div>
      </div>

      {/* Confirmation or Helper Status */}
      {!compact && selectedStudent && (
        <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-md bg-emerald-50 border border-emerald-200 text-[11px] text-[#064D32]">
          <CheckCircle2 className="w-3.5 h-3.5 text-[#087A48] shrink-0" />
          <span className="truncate">
            Terhubung: <strong>{selectedStudent.fullName}</strong> · Kelas{' '}
            {selectedStudent.className} (NISN:{' '}
            <span className="font-mono-tabular font-bold">
              {selectedStudent.nisn}
            </span>
            )
          </span>
        </div>
      )}

      {!compact && !selectedStudent && query.trim().length > 0 && filteredStudents.length === 0 && (
        <p className="text-[11px] text-amber-700 bg-amber-50 border border-amber-200 rounded-md px-2.5 py-1.5">
          Siswa dengan NISN / Nama <strong>&ldquo;{query.trim()}&rdquo;</strong> belum ditemukan di data SIAKAD. Periksa nomor NISN atau hubungi Admin Madrasah.
        </p>
      )}

      {/* Interactive Dropdown Suggestions */}
      {isOpen && (
        <div
          role="listbox"
          className="absolute left-0 right-0 z-30 mt-1 max-h-56 overflow-y-auto bg-white border border-slate-200 rounded-xl shadow-xl divide-y divide-slate-100"
        >
          {filteredStudents.length === 0 ? (
            <div className="px-3.5 py-3 text-xs text-slate-500">
              Tidak ada siswa yang cocok dengan kata kunci &ldquo;{query}&rdquo;.
            </div>
          ) : (
            filteredStudents.map((s, idx) => {
              const isSelected = s.nisn === selectedNisn;
              const isHighlighted = idx === highlightIndex;
              return (
                <button
                  key={s.id}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  onMouseDown={(e) => {
                    e.preventDefault();
                    handleSelectStudent(s);
                  }}
                  onMouseEnter={() => setHighlightIndex(idx)}
                  className={`w-full text-left px-3 py-2.5 flex items-center justify-between gap-2 text-xs transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-emerald-50 text-[#064D32]'
                      : isHighlighted
                      ? 'bg-slate-50 text-[#102B3F]'
                      : 'text-[#102B3F] hover:bg-slate-50'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="font-bold truncate flex items-center gap-1.5">
                      <UserCheck className="w-3.5 h-3.5 text-[#087A48] shrink-0" />
                      <span>{s.fullName}</span>
                    </div>
                    <div className="text-[11px] text-slate-500 mt-0.5 truncate">
                      Kelas {s.className}
                      {s.parentName ? ` · Wali: ${s.parentName}` : ''}
                    </div>
                  </div>
                  <span className="shrink-0 font-mono-tabular text-[11px] font-bold px-2 py-0.5 rounded bg-slate-100 text-[#102B3F]">
                    {s.nisn}
                  </span>
                </button>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}
