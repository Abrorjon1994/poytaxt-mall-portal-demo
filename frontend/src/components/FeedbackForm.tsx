"use client";

import { useState } from "react";
import { CheckCircle2, Send } from "lucide-react";
import { submitFeedback, type FeedbackPayload } from "@/lib/api";
import { useLanguage } from "./LanguageProvider";

export function FeedbackForm() {
  const { lang } = useLanguage();
  const ru = lang === "ru";

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [topic, setTopic] = useState<FeedbackPayload["topic"]>("suggestion");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (name.trim().length < 2 || message.trim().length < 5) {
      setError(
        ru
          ? "Введите имя и сообщение (не менее 5 символов)."
          : "Ismingiz va xabaringizni kiriting (kamida 5 ta belgi)."
      );
      return;
    }
    setSubmitting(true);
    try {
      await submitFeedback({
        name: name.trim(),
        phone: phone.trim(),
        topic,
        message: message.trim(),
      });
      setSent(true);
      setName("");
      setPhone("");
      setMessage("");
    } catch {
      setError(
        ru
          ? "Не удалось отправить. Попробуйте чуть позже."
          : "Yuborib bo'lmadi. Keyinroq qayta urinib ko'ring."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-6 sm:p-8">
      <h2 className="font-display text-3xl font-medium text-[var(--ink)]">
        {ru ? "Обратная связь" : "Fikr-mulohaza va murojaat"}
      </h2>
      <p className="mt-1 text-sm text-[var(--ink-muted)]">
        {ru
          ? "Оставьте предложение, вопрос или заявку на сотрудничество — мы ответим."
          : "Taklif, savol yoki hamkorlik bo'yicha xabar qoldiring — ma'muriyat ko'rib chiqadi."}
      </p>

      {sent ? (
        <div className="mt-5 flex items-start gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900">
          <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
          <div>
            <p className="font-semibold">
              {ru ? "Спасибо! Ваше сообщение принято." : "Rahmat! Xabaringiz qabul qilindi."}
            </p>
            <button
              type="button"
              onClick={() => setSent(false)}
              className="mt-1 cursor-pointer text-xs font-semibold text-emerald-800 underline"
            >
              {ru ? "Отправить ещё одно" : "Yana xabar yuborish"}
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={onSubmit} className="mt-5 space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[var(--ink-muted)]">
                {ru ? "Ваше имя *" : "Ismingiz *"}
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2.5 text-sm text-[var(--ink)] focus:border-[var(--copper)] focus:outline-none"
                placeholder={ru ? "Например: Али" : "Masalan: Ali"}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[var(--ink-muted)]">
                {ru ? "Телефон" : "Telefon raqam"}
              </label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2.5 text-sm text-[var(--ink)] focus:border-[var(--copper)] focus:outline-none"
                placeholder="+998 90 123 45 67"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[var(--ink-muted)]">
                {ru ? "Тема" : "Mavzu"}
              </label>
              <select
                value={topic}
                onChange={(e) => setTopic(e.target.value as FeedbackPayload["topic"])}
                className="w-full cursor-pointer rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2.5 text-sm text-[var(--ink)] focus:border-[var(--copper)] focus:outline-none"
              >
                <option value="suggestion">{ru ? "Предложение" : "Taklif"}</option>
                <option value="complaint">{ru ? "Жалоба" : "Shikoyat"}</option>
                <option value="partnership">{ru ? "Сотрудничество / Аренда" : "Hamkorlik / Ijara"}</option>
                <option value="other">{ru ? "Другое" : "Boshqa"}</option>
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[var(--ink-muted)]">
              {ru ? "Сообщение *" : "Xabar matni *"}
            </label>
            <textarea
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              rows={3}
              required
              className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2.5 text-sm text-[var(--ink)] focus:border-[var(--copper)] focus:outline-none"
              placeholder={ru ? "Напишите ваш вопрос или идею..." : "Savol yoki taklifingizni yozing..."}
            />
          </div>

          {error && <p className="text-xs font-medium text-red-600">{error}</p>}

          <button
            type="submit"
            disabled={submitting}
            className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-[var(--copper)] px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[var(--copper-hover)] disabled:opacity-60"
          >
            <Send className="h-4 w-4" />
            <span>{submitting ? (ru ? "Отправка..." : "Yuborilmoqda...") : ru ? "Отправить" : "Yuborish"}</span>
          </button>
        </form>
      )}
    </section>
  );
}
