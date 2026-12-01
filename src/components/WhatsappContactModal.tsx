import React, { useEffect, useState } from 'react';
import { Check, Copy, ExternalLink, X } from 'lucide-react';
import {
  buildWhatsappChatUrl,
  formatIslamicWaTemplate,
  ISLAMIC_WA_TEMPLATES,
  IslamicWaTemplateId,
  normalizeWhatsappNumber,
} from '../utils/schoolLogic';
import { WhatsAppIcon } from './WhatsAppIcon';

export interface WhatsappContactTarget {
  recipientName: string;
  recipientRoleLabel?: string;
  phone: string;
  studentName?: string;
  defaultTemplateId?: IslamicWaTemplateId;
}

interface WhatsappContactModalProps {
  target: WhatsappContactTarget | null;
  senderName: string;
  onClose: () => void;
  onSentLog?: (payload: {
    recipientName: string;
    phone: string;
    templateTitle: string;
  }) => void;
}

export const WhatsappContactModal: React.FC<WhatsappContactModalProps> = ({
  target,
  senderName,
  onClose,
  onSentLog,
}) => {
  if (!target) return null;

  return (
    <WhatsappContactModalBody
      key={`${target.phone}-${target.recipientName}-${target.defaultTemplateId || 'default'}`}
      target={target}
      senderName={senderName}
      onClose={onClose}
      onSentLog={onSentLog}
    />
  );
};

const WhatsappContactModalBody: React.FC<
  Omit<WhatsappContactModalProps, 'target'> & { target: WhatsappContactTarget }
> = ({ target, senderName, onClose, onSentLog }) => {
  const initialTemplateId: IslamicWaTemplateId =
    target.defaultTemplateId || 'academic_progress';
  const [selectedTemplateId, setSelectedTemplateId] =
    useState<IslamicWaTemplateId>(initialTemplateId);
  const [messageText, setMessageText] = useState(() =>
    formatIslamicWaTemplate(initialTemplateId, {
      recipientName: target.recipientName,
      studentName: target.studentName,
      senderName,
    })
  );
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const tplId = target.defaultTemplateId || 'academic_progress';
    setSelectedTemplateId(tplId);
    setMessageText(
      formatIslamicWaTemplate(tplId, {
        recipientName: target.recipientName,
        studentName: target.studentName,
        senderName,
      })
    );
    setCopied(false);
  }, [target, senderName]);

  const activeTemplate =
    ISLAMIC_WA_TEMPLATES.find((t) => t.id === selectedTemplateId) ||
    ISLAMIC_WA_TEMPLATES[0];

  const normalizedDigits = normalizeWhatsappNumber(target.phone);
  const waUrl = buildWhatsappChatUrl(target.phone, messageText);

  const handleTemplateSelect = (id: IslamicWaTemplateId) => {
    setSelectedTemplateId(id);
    setMessageText(
      formatIslamicWaTemplate(id, {
        recipientName: target.recipientName,
        studentName: target.studentName,
        senderName,
      })
    );
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(messageText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // ignore clipboard fallback
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Kirim Pesan WhatsApp Islami"
      className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4"
    >
      <div className="bg-white border border-slate-200 rounded-2xl max-w-2xl w-full p-6 space-y-5 shadow-xl max-h-[92vh] overflow-y-auto">
        <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-200">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#25D366]/15 text-[#087A48] flex items-center justify-center shrink-0">
              <WhatsAppIcon className="w-5 h-5 text-[#16A34A]" />
            </div>
            <div>
              <p className="text-[11px] font-extrabold text-[#087A48] uppercase tracking-wider">
                KOMUNIKASI WHATSAPP RESMI · TEMPLATE ISLAMI, SOPAN &amp; PADAT
              </p>
              <h3 className="text-base sm:text-lg font-extrabold text-[#102B3F]">
                Hubungi {target.recipientName}
              </h3>
              <p className="text-xs text-slate-500 font-mono-tabular">
                {target.recipientRoleLabel ? `${target.recipientRoleLabel} · ` : ''}
                No. WhatsApp: <strong>{target.phone}</strong> (wa.me/{normalizedDigits})
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup Panel WhatsApp"
            className="p-1.5 text-slate-500 hover:text-slate-800 bg-[#F5F7F5] rounded-lg cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Template Selector */}
        <div className="space-y-2">
          <p className="text-xs font-extrabold text-[#102B3F]">
            Pilih Template Kalimat Islami, Sopan, Padat &amp; Tepat:
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {ISLAMIC_WA_TEMPLATES.map((tpl) => {
              const isSelected = tpl.id === selectedTemplateId;
              return (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => handleTemplateSelect(tpl.id)}
                  className={`p-2.5 rounded-xl border text-left cursor-pointer ${
                    isSelected
                      ? 'bg-[#087A48] text-white border-[#087A48]'
                      : 'bg-[#F5F7F5] text-[#102B3F] border-slate-200 hover:border-[#087A48]'
                  }`}
                >
                  <div className="text-xs font-bold">{tpl.title}</div>
                  <div
                    className={`text-[10px] mt-0.5 ${
                      isSelected ? 'text-white/85' : 'text-slate-500'
                    }`}
                  >
                    {tpl.category} · {tpl.audience}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Editable Message Box */}
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor="wa-composer-textarea"
              className="text-xs font-bold text-[#102B3F]"
            >
              Isi Pesan WhatsApp (Dapat Disesuaikan):
            </label>
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-bold text-[#087A48] bg-[#F5F7F5] hover:bg-slate-200 border border-slate-300 rounded-lg cursor-pointer"
            >
              {copied ? (
                <>
                  <Check className="w-3 h-3" />
                  <span>Tersalin</span>
                </>
              ) : (
                <>
                  <Copy className="w-3 h-3" />
                  <span>Salin Teks</span>
                </>
              )}
            </button>
          </div>
          <textarea
            id="wa-composer-textarea"
            rows={8}
            value={messageText}
            onChange={(e) => setMessageText(e.target.value)}
            className="w-full px-3.5 py-2.5 text-xs leading-relaxed bg-[#F5F7F5] focus:bg-white border border-slate-300 rounded-xl focus:outline-none focus:border-[#087A48]"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-200">
          <span className="text-[11px] text-slate-500">
            Pengirim: <strong>{senderName}</strong>
          </span>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-bold text-slate-600 bg-white border border-slate-300 rounded-lg cursor-pointer"
            >
              Batal
            </button>
            <a
              href={waUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => {
                onSentLog?.({
                  recipientName: target.recipientName,
                  phone: target.phone,
                  templateTitle: activeTemplate.title,
                });
              }}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-bold text-white bg-[#16A34A] hover:bg-[#15803D] rounded-xl shadow-xs transition-colors"
            >
              <WhatsAppIcon className="w-4 h-4 text-white" />
              <span>Buka &amp; Kirim via WhatsApp</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>
      </div>
    </div>
  );
};
