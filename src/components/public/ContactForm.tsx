'use client';

import React, { type FormEvent, useState } from 'react';
import { CheckCircle2, Loader2, Send } from 'lucide-react';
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
    <div className="relative w-full">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-3 left-1/2 z-10 h-5 w-20 -translate-x-1/2 -rotate-1 border border-[#071A42]/25 bg-[#FF4FA3]/85 shadow-sm"
      />

      <form
        onSubmit={(event) => void handleSubmit(event)}
        className="paper-sheet space-y-4 rounded-2xl border-2 border-[#071A42] bg-[#FFFDF9] p-5 text-[#071A42] sticker-shadow sm:p-6"
      >
        <div>
          <h3 className="font-display text-lg font-bold text-[#071A42] sm:text-xl">
            {t.contactForm.title}
          </h3>
          <p className="mt-1 text-xs text-[#475569] sm:text-sm">
            {t.contactForm.subtitle}
          </p>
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
            <label htmlFor="contact-name" className="block text-xs font-bold text-[#071A42] sm:text-sm">
              {t.contactForm.nameLabel} <span className="text-[#FF4FA3]">*</span>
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
              className="mt-1.5 w-full rounded-xl border-2 border-[#071A42]/25 bg-white px-3.5 py-2.5 text-sm text-[#071A42] placeholder:text-slate-400 focus:border-[#1557D6] focus:outline-none focus:ring-2 focus:ring-[#1557D6]/20 disabled:opacity-60"
            />
          </div>

          <div>
            <label htmlFor="contact-reply" className="block text-xs font-bold text-[#071A42] sm:text-sm">
              {t.contactForm.contactLabel} <span className="text-[#FF4FA3]">*</span>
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
              className="mt-1.5 w-full rounded-xl border-2 border-[#071A42]/25 bg-white px-3.5 py-2.5 text-sm text-[#071A42] placeholder:text-slate-400 focus:border-[#1557D6] focus:outline-none focus:ring-2 focus:ring-[#1557D6]/20 disabled:opacity-60"
            />
          </div>
        </div>

        <div>
          <label htmlFor="contact-subject" className="block text-xs font-bold text-[#071A42] sm:text-sm">
            {t.contactForm.subjectLabel} <span className="text-xs font-normal text-slate-500">{t.contactForm.subjectOptional}</span>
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
            className="mt-1.5 w-full rounded-xl border-2 border-[#071A42]/25 bg-white px-3.5 py-2.5 text-sm text-[#071A42] placeholder:text-slate-400 focus:border-[#1557D6] focus:outline-none focus:ring-2 focus:ring-[#1557D6]/20 disabled:opacity-60"
          />
        </div>

        <div>
          <label htmlFor="contact-message" className="block text-xs font-bold text-[#071A42] sm:text-sm">
            {t.contactForm.messageLabel} <span className="text-[#FF4FA3]">*</span>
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
            className="mt-1.5 w-full resize-y rounded-xl border-2 border-[#071A42]/25 bg-white px-3.5 py-2.5 text-sm leading-relaxed text-[#071A42] placeholder:text-slate-400 focus:border-[#1557D6] focus:outline-none focus:ring-2 focus:ring-[#1557D6]/20 disabled:opacity-60"
          />
        </div>

        {error ? (
          <div
            role="alert"
            className="rounded-xl border border-red-300 bg-red-50 px-3.5 py-2.5 text-xs font-semibold text-red-700 sm:text-sm"
          >
            {error}
          </div>
        ) : null}

        {submitted ? (
          <div
            role="status"
            className="flex items-center gap-2 rounded-xl border border-emerald-300 bg-emerald-50 px-3.5 py-2.5 text-xs font-semibold text-emerald-800 sm:text-sm"
          >
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{t.contactForm.successMessage}</span>
          </div>
        ) : null}

        <button
          type="submit"
          disabled={isSubmitting}
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl border-2 border-[#071A42] bg-[#FFD23F] px-5 py-3 text-sm font-bold text-[#071A42] sticker-shadow-sm transition-transform hover:-translate-y-0.5 hover:bg-[#FFE066] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#1557D6] disabled:cursor-not-allowed disabled:opacity-60 sm:text-base"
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
    </div>
  );
}
