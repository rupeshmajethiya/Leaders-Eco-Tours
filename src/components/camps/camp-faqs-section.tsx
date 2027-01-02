import { FormattedText } from "@/components/formatted-text";

export type CampFaqItemView = {
  question: string;
  answer: string;
};

export function CampFaqsSection({ faqs }: { faqs: CampFaqItemView[] }) {
  const valid = (faqs ?? []).filter(
    (f) => f && f.question.trim().length > 0 && f.answer.trim().length > 0
  );
  if (valid.length === 0) return null;

  return (
    <section id="camp-faqs" className="camp-detail-block camp-faqs-section camp-nav-target">
      <h2 className="camp-detail-h2">FAQs</h2>
      <div className="camp-faqs-list">
        {valid.map((faq, idx) => (
          <details key={`faq-${idx}-${faq.question.slice(0, 24)}`} className="camp-faq-item">
            <summary className="camp-faq-question">
              <span>{faq.question}</span>
              <span className="camp-faq-chevron" aria-hidden="true">+</span>
            </summary>
            <div className="camp-faq-answer">
              <FormattedText text={faq.answer} />
            </div>
          </details>
        ))}
      </div>
    </section>
  );
}
