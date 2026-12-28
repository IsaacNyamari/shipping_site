import { ENQUIRY_TYPES, enquirySchema, type EnquiryInput } from '@eg/shared';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import { useEffect, useId, useRef, type ReactNode } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useLocation, useSearchParams } from 'react-router';
import { api, ApiError } from '../lib/api';
import { track } from './Consent';
import { useSite } from './context';

type FieldName = 'name' | 'company' | 'email' | 'phone' | 'country' | 'type' | 'subject' | 'message';

export function EnquiryForm() {
  const { site, t, locale } = useSite();
  const id = useId();
  const started = useRef(0);
  const [params] = useSearchParams();
  const { pathname } = useLocation();
  const defaults = {
    name: '', company: '', email: '', phone: '', country: '', type: '' as never,
    subject: (params.get('subject') ?? '').slice(0, 200), message: '', consent: false as never,
    locale, sourcePath: pathname, website: '', elapsed: 0,
  } satisfies EnquiryInput;
  const { register, handleSubmit, reset, formState: { errors } } = useForm<EnquiryInput>({
    resolver: zodResolver(enquirySchema),
    defaultValues: defaults,
  });
  const send = useMutation({
    mutationFn: (values: EnquiryInput) =>
      api<{ reference: string }>('/public/enquiries', {
        method: 'POST',
        body: { ...values, locale, sourcePath: pathname, elapsed: Math.round(performance.now() - started.current) },
      }),
    onSuccess: (_data, values) => track('generate_lead', { enquiry_type: values.type }),
  });
  useEffect(() => {
    started.current = performance.now();
  }, []);

  if (send.isSuccess) {
    return (
      <div role="status" className="border-l-4 border-green-700 bg-green-800/5 p-6">
        <p className="text-lg font-semibold">{t('form.success')}</p>
        <p className="mt-1">{t('form.reference')}: <strong>{send.data.reference}</strong></p>
        <button className="btn btn-outline mt-4" onClick={() => { send.reset(); reset(defaults); started.current = performance.now(); }}>
          {t('form.another')}
        </button>
      </div>
    );
  }

  const control = (name: FieldName | 'consent') => ({
    id: `${id}-${name}`,
    'aria-invalid': Boolean(errors[name]),
    'aria-describedby': errors[name] ? `${id}-${name}-error` : undefined,
    ...register(name),
  });
  const message = (name: FieldName | 'consent') =>
    errors[name] && <p className="error" id={`${id}-${name}-error`}>{t(errors[name].message ?? 'validation.required')}</p>;
  const field = (name: FieldName, input: ReactNode, optional = false, className = '') => (
    <div className={className}>
      <label className="label" htmlFor={`${id}-${name}`}>
        {t(`form.${name}`)} {optional && <span className="font-normal opacity-70">({t('form.optional')})</span>}
      </label>
      {input}
      {message(name)}
    </div>
  );

  return (
    <form onSubmit={(e) => void handleSubmit((v) => send.mutate(v))(e)} noValidate method="post" aria-label={t('form.title')} className="grid gap-4 sm:grid-cols-2">
      {field('name', <input className="field" autoComplete="name" {...control('name')} />)}
      {field('company', <input className="field" autoComplete="organization" {...control('company')} />, true)}
      {field('email', <input className="field" type="email" autoComplete="email" {...control('email')} />)}
      {field('phone', <input className="field" type="tel" autoComplete="tel" {...control('phone')} />, true)}
      {field('country', <input className="field" autoComplete="country-name" {...control('country')} />, true)}
      {field('type', (
        <select className="field" {...control('type')}>
          <option value="">{t('form.select')}</option>
          {ENQUIRY_TYPES.map((v) => <option key={v} value={v}>{t(`type.${v}`)}</option>)}
        </select>
      ))}
      {field('subject', <input className="field" {...control('subject')} />, true, 'sm:col-span-2')}
      {field('message', (
        <>
          <textarea className="field" rows={6} {...control('message')} />
          <p className="mt-1 text-sm opacity-75">{t('form.messageHint')}</p>
        </>
      ), false, 'sm:col-span-2')}
      <div aria-hidden="true" className="absolute left-[-9999px]">
        <label>Website<input tabIndex={-1} autoComplete="off" {...register('website')} /></label>
      </div>
      <div className="sm:col-span-2">
        <label className="flex items-start gap-3 text-sm">
          <input type="checkbox" className="mt-1 size-5 shrink-0" {...control('consent')} />
          <span>{t('form.consent')} <Link to={site.privacyHref} className="link">→</Link></span>
        </label>
        {message('consent')}
      </div>
      {send.isError && (
        <p className="error sm:col-span-2" role="alert">
          {t(send.error instanceof ApiError && send.error.status === 429 ? 'form.tooMany' : 'form.failed')}
        </p>
      )}
      <div className="sm:col-span-2">
        <button type="submit" className="btn btn-primary" disabled={send.isPending}>
          {send.isPending ? t('form.sending') : t('form.submit')}
        </button>
      </div>
    </form>
  );
}
