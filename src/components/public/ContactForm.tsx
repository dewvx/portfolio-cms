'use client';

import React, { type FormEvent, useState } from 'react';
import { CheckCircle2, Loader2, Send } from 'lucide-react';
import { CrosshairMark, HudBarcode } from './CraftOrnaments';
import { DEFAULT_LOCALE, type Locale, getPublicUiCopy } from './i18n';

type ContactErrorResponse = {
  error?: string;
  details?: {
    fieldErrors?: Record<string, string[] | undefined>;
  };
};

export type ContactFormProps = {
  locale?: Locale;
};

export function ContactForm({ locale = DEFAULT_LOCALE }: ContactFormProps) {
  const t = getPublicUiCopy(locale);
  const [name, setName] = useState('');
  const [contact, setContact] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [website, setWebsite] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setSubmitted(false);
    setIsSubmitting(true);

    try {
      const response = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          contact,
          subject,
          message,
          website,
        }),
      });

      if (!response.ok) {
        let messageText = t.contactForm.defaultError;
        try {
          const data = (await response.json()) as ContactErrorResponse;
          const firstFieldError = data.details?.fieldErrors
            ? Object.values(data.details.fieldErrors).flat().find(Boolean)
            : undefined;
          messageText = firstFieldError || data.error || messageText;
        } catch {
          // Keep default localized message
        }
        setError(messageText);
        return;
      }

      setSubmitted(true);
      setName('');
      setContact('');
      setSubject('');
      setMessage('');
      setWebsite('');
    } catch {
      setError(t.contactForm.networkError);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form
      onSubmit={(event) => void handleSubmit(event)}
      className="aura-card space-y-4 rounded-2xl p-5 text-[#F5F3EE] sm:p-7"
    >
      {/* Cyber-HUD Terminal Micro-Header */}
      <div
        aria-hidden="true"
        className="flex items-center justify-between border-b border-sky-300/15 pb-2.5 font-display text-[10px] font-bold uppercase tracking-[0.2em] text-sky-300/75"
      >
        <span className="inline-flex items-center gap-2">
          <CrosshairMark double />
          <span>LINE OA DISPATCH</span>
        </span>
        <HudBarcode className="h-3 w-14 text-sky-200/45" />
      </div>

      <div>
        <h3 className="font-display text-lg font-bold text-white sm:text-xl">
          {t.contactForm.title}
        </h3>
        <p className="mt-1 text-xs text-sky-100/75 sm:text-sm">{t.contactForm.subtitle}</p>
      </div>

      {/* Honeypot anti-spam field */}
      <div className="sr-only" aria-hidden="true">
        <label htmlFor="contact-website">Website</label>
        <input
          id="contact-website"
          name="website"
          type="text"
          tabIndex={-1}
          autoComplete="off"
          value={website}
          onChange={(event) => setWebsite(event.target.value)}
        />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label
            htmlFor="contact-name"
            className="block text-xs font-semibold text-sky-100 sm:text-sm"
          >
            {t.contactForm.nameLabel} <span className="text-[#F5C451]">*</span>
          </label>
          <input
            id="contact-name"
            name="name"
            type="text"
            required
            minLength={2}
            maxLength={100}
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder={t.contactForm.namePlaceholder}
            disabled={isSubmitting}
            className="mt-1.5 w-full rounded-xl border border-sky-300/25 bg-[#040817]/90 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-400 focus:border-[#F5C451] focus:outline-none focus:ring-2 focus:ring-[#F5C451]/25 disabled:opacity-60"
          />
        </div>

        <div>
          <label
            htmlFor="contact-reply"
            className="block text-xs font-semibold text-sky-100 sm:text-sm"
          >
            {t.contactForm.contactLabel} <span className="text-[#F5C451]">*</span>
          </label>
          <input
            id="contact-reply"
            name="contact"
            type="text"
            required
            minLength={3}
            maxLength={150}
            value={contact}
            onChange={(event) => setContact(event.target.value)}
            placeholder={t.contactForm.contactPlaceholder}
            disabled={isSubmitting}
            className="mt-1.5 w-full rounded-xl border border-sky-300/25 bg-[#040817]/90 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-400 focus:border-[#F5C451] focus:outline-none focus:ring-2 focus:ring-[#F5C451]/25 disabled:opacity-60"
          />
        </div>
      </div>

      <div>
        <label
          htmlFor="contact-subject"
          className="block text-xs font-semibold text-sky-100 sm:text-sm"
        >
          {t.contactForm.subjectLabel}{' '}
          <span className="text-xs font-normal text-sky-200/60">{t.contactForm.subjectOptional}</span>
        </label>
        <input
          id="contact-subject"
          name="subject"
          type="text"
          maxLength={120}
          value={subject}
          onChange={(event) => setSubject(event.target.value)}
          placeholder={t.contactForm.subjectPlaceholder}
          disabled={isSubmitting}
          className="mt-1.5 w-full rounded-xl border border-sky-300/25 bg-[#040817]/90 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-400 focus:border-[#F5C451] focus:outline-none focus:ring-2 focus:ring-[#F5C451]/25 disabled:opacity-60"
        />
      </div>

      <div>
        <label
          htmlFor="contact-message"
          className="block text-xs font-semibold text-sky-100 sm:text-sm"
        >
          {t.contactForm.messageLabel} <span className="text-[#F5C451]">*</span>
        </label>
        <textarea
          id="contact-message"
          name="message"
          rows={4}
          required
          minLength={10}
          maxLength={2000}
          value={message}
          onChange={(event) => setMessage(event.target.value)}
          placeholder={t.contactForm.messagePlaceholder}
          disabled={isSubmitting}
          className="mt-1.5 w-full resize-y rounded-xl border border-sky-300/25 bg-[#040817]/90 px-3.5 py-2.5 text-sm leading-relaxed text-white placeholder:text-slate-400 focus:border-[#F5C451] focus:outline-none focus:ring-2 focus:ring-[#F5C451]/25 disabled:opacity-60"
        />
      </div>

      {error ? (
        <div
          role="alert"
          className="rounded-xl border border-red-500/35 bg-red-500/10 px-3.5 py-2.5 text-xs font-medium text-red-300 sm:text-sm"
        >
          {error}
        </div>
      ) : null}

      {submitted ? (
        <div
          role="status"
          className="flex items-center gap-2 rounded-xl border border-emerald-500/35 bg-emerald-500/10 px-3.5 py-2.5 text-xs font-medium text-emerald-300 sm:text-sm"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{t.contactForm.successMessage}</span>
        </div>
      ) : null}

      <button
        type="submit"
        disabled={isSubmitting}
        className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#F5C451] px-5 py-3 text-sm font-bold text-[#040817] shadow-[0_0_26px_-4px_rgba(245,196,81,0.6)] transition-all duration-300 hover:-translate-y-0.5 hover:bg-[#FAD474] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#F5C451]/40 disabled:cursor-not-allowed disabled:opacity-60 sm:text-base"
      >
        {isSubmitting ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            <span>{t.contactForm.submittingButton}</span>
          </>
        ) : (
          <>
            <Send className="h-4 w-4" aria-hidden="true" />
            <span>{t.contactForm.submitButton}</span>
          </>
        )}
      </button>
    </form>
  );
}
