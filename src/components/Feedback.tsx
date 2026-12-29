import { useRef, useState, type FormEvent } from 'react';

export function Feedback() {
  const [status, setStatus] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle');
  const sending = useRef(false);
  const preview = document.getElementById('root')?.dataset.feedbackPreview === 'true';

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sending.current) return;

    const form = event.currentTarget;
    const data = new FormData(form);
    const message = String(data.get('message') ?? '').trim();
    const messageField = form.elements.namedItem('message') as HTMLTextAreaElement;
    if (!message) {
      messageField.setCustomValidity('Enter a message.');
      messageField.reportValidity();
      return;
    }

    sending.current = true;
    setStatus('sending');
    try {
      if (!preview) {
        const response = await fetch('/', {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: new URLSearchParams({
            'form-name': 'calculator-feedback',
            'bot-field': String(data.get('bot-field') ?? ''),
            email: String(data.get('email') ?? '').trim(),
            message,
          }),
        });
        if (!response.ok) throw new Error('Submission failed');
      }
      form.reset();
      setStatus('sent');
    } catch {
      setStatus('error');
    } finally {
      sending.current = false;
    }
  }

  return (
    <section className="panel feedback" aria-labelledby="feedback-title">
      <h2 id="feedback-title">Found an issue?</h2>
      <details>
        <summary>Message me</summary>
        {preview && <p className="preview-note">This preview simulates sending feedback.</p>}
        <form name="calculator-feedback" method="POST" onSubmit={submit} aria-busy={status === 'sending'}>
          <input type="hidden" name="form-name" value="calculator-feedback" />
          <div hidden><label>Leave this empty <input name="bot-field" tabIndex={-1} autoComplete="off" /></label></div>
          <fieldset disabled={status === 'sending'}>
            <label htmlFor="feedback-message">Message</label>
            <textarea id="feedback-message" name="message" rows={4} required maxLength={3000}
              onChange={event => event.currentTarget.setCustomValidity('')} />
            <label htmlFor="feedback-email">Email <span>(optional, for a reply)</span></label>
            <input id="feedback-email" name="email" type="email" autoComplete="email" maxLength={254} />
            <button className="button" type="submit">{status === 'sending' ? 'Sending…' : 'Send message'}</button>
          </fieldset>
          {status === 'sent' && <p className="feedback-status" role="status">{preview ? 'Preview complete.' : 'Thanks. Your message was sent.'}</p>}
          {status === 'error' && <p className="input-error" role="alert">Your message could not be sent. Please try again.</p>}
        </form>
      </details>
    </section>
  );
}
