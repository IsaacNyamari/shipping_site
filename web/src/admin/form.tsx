import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowDown, ArrowUp, Trash2 } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import {
  Controller, FormProvider, get, useFieldArray, useForm, useFormContext, useWatch, type FieldValues, type Resolver,
} from 'react-hook-form';
import type { z } from 'zod';
import { ApiError } from '../lib/api';
import { MediaField } from './MediaPicker';

export type Option = readonly [value: string, label: string];

interface Base {
  name: string;
  label: string;
  hint?: string;
  wide?: boolean;
}

export type Field = Base &
  (
    | { type: 'text' | 'textarea' | 'password' | 'datetime' | 'number' | 'checkbox' | 'media' | 'mediaList' | 'csv' }
    | { type: 'select'; options: Option[] }
    | { type: 'checks'; options: Option[] }
    | { type: 'list'; fields: Field[]; empty: FieldValues; itemLabel: string }
    /** A fixed set of per-language tabs stored as an array of { locale, ... }. */
    | { type: 'locales'; fields: Field[]; empty: FieldValues }
  );

const path = (prefix: string, name: string) => (prefix ? `${prefix}.${name}` : name);

function ErrorText({ name }: { name: string }) {
  const { formState } = useFormContext();
  const error = get(formState.errors, name) as { message?: string; root?: { message?: string } } | undefined;
  const message = error?.message ?? error?.root?.message;
  return message ? <p className="error" role="alert">{message.replace('validation.', 'Invalid: ')}</p> : null;
}

function FieldList({ fields, prefix = '' }: { fields: Field[]; prefix?: string }) {
  return (
    <div className="grid gap-4 md:grid-cols-2">
      {fields.map((f) => (
        <div key={f.name} className={f.wide || ['textarea', 'list', 'locales', 'checks', 'mediaList'].includes(f.type) ? 'md:col-span-2' : ''}>
          <Control field={f} name={path(prefix, f.name)} />
          <ErrorText name={path(prefix, f.name)} />
        </div>
      ))}
    </div>
  );
}

function ListControl({ field, name }: { field: Extract<Field, { type: 'list' }>; name: string }) {
  const { control } = useFormContext();
  const { fields, append, remove, move } = useFieldArray({ control, name });
  return (
    <fieldset>
      <legend className="label">{field.label}</legend>
      {field.hint && <p className="mb-2 text-sm text-slate-600">{field.hint}</p>}
      <div className="space-y-3">
        {fields.map((item, i) => (
          <div key={item.id} className="rounded-sm border border-slate-300 bg-slate-50 p-4">
            <div className="mb-3 flex items-center justify-between">
              <strong className="text-sm">{field.itemLabel} {i + 1}</strong>
              <div className="flex gap-1">
                <button type="button" className="btn btn-outline btn-sm" disabled={i === 0} onClick={() => move(i, i - 1)} aria-label={`Move ${field.itemLabel} ${i + 1} up`}><ArrowUp size={14} /></button>
                <button type="button" className="btn btn-outline btn-sm" disabled={i === fields.length - 1} onClick={() => move(i, i + 1)} aria-label={`Move ${field.itemLabel} ${i + 1} down`}><ArrowDown size={14} /></button>
                <button type="button" className="btn btn-danger btn-sm" onClick={() => remove(i)} aria-label={`Remove ${field.itemLabel} ${i + 1}`}><Trash2 size={14} /></button>
              </div>
            </div>
            <FieldList fields={field.fields} prefix={`${name}.${i}`} />
          </div>
        ))}
      </div>
      <button type="button" className="btn btn-outline btn-sm mt-3" onClick={() => append(structuredClone(field.empty))}>Add {field.itemLabel.toLowerCase()}</button>
    </fieldset>
  );
}

const LANGUAGE: Record<string, string> = { en: 'English', pt: 'Português' };

function LocaleControl({ field, name }: { field: Extract<Field, { type: 'locales' }>; name: string }) {
  const { control, formState } = useFormContext();
  const { fields, append, remove } = useFieldArray({ control, name });
  const values = (useWatch({ control, name }) ?? []) as { locale: string }[];
  const [tab, setTab] = useState(0);
  const current = Math.min(tab, fields.length - 1);
  const missing = ['en', 'pt'].filter((l) => !values.some((v) => v.locale === l));
  const invalid = (i: number) => Boolean(get(formState.errors, `${name}.${i}`));
  return (
    <div>
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-300" role="tablist" aria-label="Language">
        {fields.map((item, i) => (
          <button key={item.id} type="button" role="tab" aria-selected={i === current} onClick={() => setTab(i)} className={`cursor-pointer border-b-2 px-4 py-2 font-semibold ${i === current ? 'border-green-800' : 'border-transparent'} ${invalid(i) ? 'text-red-700' : ''}`}>
            {LANGUAGE[values[i]?.locale ?? ''] ?? 'Language'}
          </button>
        ))}
        {missing.map((l) => (
          <button key={l} type="button" className="btn btn-outline btn-sm mb-1" onClick={() => { append({ ...structuredClone(field.empty), locale: l }); setTab(fields.length); }}>
            Add {LANGUAGE[l]}
          </button>
        ))}
        {fields.length > 1 && missing.length === 0 && formState.defaultValues?.optionalLocales === true && (
          <button type="button" className="btn btn-danger btn-sm mb-1 ml-auto" onClick={() => { remove(current); setTab(0); }}>Remove this language</button>
        )}
      </div>
      {fields.map((item, i) => (
        <div key={item.id} hidden={i !== current} className="pt-4" lang={values[i]?.locale}>
          <FieldList fields={field.fields} prefix={`${name}.${i}`} />
        </div>
      ))}
    </div>
  );
}

function Control({ field, name }: { field: Field; name: string }) {
  const { register, control } = useFormContext();
  const wrap = (input: ReactNode) => (
    <label className="block">
      <span className="label">{field.label}</span>
      {input}
      {field.hint && <span className="mt-1 block text-sm text-slate-600">{field.hint}</span>}
    </label>
  );
  switch (field.type) {
    case 'text':
      return wrap(<input className="field" {...register(name)} />);
    case 'password':
      return wrap(<input className="field" type="password" autoComplete="new-password" {...register(name)} />);
    case 'textarea':
      return wrap(<textarea className="field" rows={name.endsWith('.body') ? 8 : 4} {...register(name)} />);
    case 'datetime':
      return wrap(<input className="field" type="datetime-local" {...register(name)} />);
    case 'number':
      return wrap(<input className="field" type="number" {...register(name, { valueAsNumber: true })} />);
    case 'checkbox':
      return (
        <label className="flex items-start gap-2">
          <input type="checkbox" className="mt-1 size-5" {...register(name)} />
          <span><span className="font-semibold">{field.label}</span>{field.hint && <span className="block text-sm text-slate-600">{field.hint}</span>}</span>
        </label>
      );
    case 'select':
      return wrap(
        <Controller control={control} name={name} render={({ field: f }) => (
          <select className="field" value={(f.value as string | null) ?? ''} onChange={f.onChange} onBlur={f.onBlur} ref={f.ref}>
            {field.options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
        )} />,
      );
    case 'checks':
      return (
        <Controller control={control} name={name} render={({ field: f }) => {
          const value = (f.value as string[] | undefined) ?? [];
          return (
            <fieldset>
              <legend className="label">{field.label}</legend>
              <div className="flex flex-wrap gap-x-5 gap-y-2">
                {field.options.map(([v, l]) => (
                  <label key={v} className="flex items-center gap-2">
                    <input type="checkbox" checked={value.includes(v)} onChange={(e) => f.onChange(e.target.checked ? [...value, v] : value.filter((x) => x !== v))} />
                    {l}
                  </label>
                ))}
                {!field.options.length && <span className="text-sm text-slate-600">No options yet.</span>}
              </div>
            </fieldset>
          );
        }} />
      );
    case 'csv':
      return wrap(
        <Controller control={control} name={name} render={({ field: f }) => (
          <input className="field" defaultValue={((f.value as string[] | undefined) ?? []).join(', ')} onBlur={(e) => { f.onChange(e.target.value.split(',').map((x) => x.trim()).filter(Boolean)); f.onBlur(); }} />
        )} />,
      );
    case 'media':
      return <Controller control={control} name={name} render={({ field: f }) => <MediaField label={field.label} value={(f.value as string | null) ?? ''} onChange={f.onChange} />} />;
    case 'mediaList':
      return (
        <Controller control={control} name={name} render={({ field: f }) => {
          const value = (f.value as string[] | undefined) ?? [];
          return (
            <div className="space-y-3">
              {value.map((v, i) => <MediaField key={v} label={`${field.label} ${i + 1}`} value={v} onChange={(id) => f.onChange(id ? value.map((x, j) => (j === i ? id : x)) : value.filter((_, j) => j !== i))} />)}
              <MediaField label={`Add to ${field.label.toLowerCase()}`} value="" onChange={(id) => id && !value.includes(id) && f.onChange([...value, id])} />
            </div>
          );
        }} />
      );
    case 'list':
      return <ListControl field={field} name={name} />;
    case 'locales':
      return <LocaleControl field={field} name={name} />;
  }
}

export function SchemaForm({
  fields, schema, values, onSubmit, submitLabel = 'Save', children,
}: {
  fields: Field[];
  schema: z.ZodType<unknown, FieldValues>;
  values: FieldValues;
  onSubmit: (values: FieldValues) => Promise<unknown>;
  submitLabel?: string;
  children?: ReactNode;
}) {
  const form = useForm<FieldValues>({
    resolver: zodResolver(schema as never) as unknown as Resolver<FieldValues>,
    defaultValues: values,
  });
  const submit = form.handleSubmit(async (data) => {
    try {
      await onSubmit(data);
    } catch (e) {
      /* Server-side field errors are shown next to their fields; the toast reports the rest. */
      if (e instanceof ApiError) {
        for (const [key, message] of Object.entries(e.fields)) form.setError(key, { message });
      }
    }
  });
  return (
    <FormProvider {...form}>
      <form onSubmit={(e) => void submit(e)} noValidate className="space-y-5">
        <FieldList fields={fields} />
        {Object.keys(form.formState.errors).length > 0 && <p className="error" role="alert">Some fields need attention.</p>}
        <div className="flex flex-wrap gap-3 border-t border-slate-200 pt-4">
          <button className="btn btn-primary" disabled={form.formState.isSubmitting}>{form.formState.isSubmitting ? 'Saving…' : submitLabel}</button>
          {children}
        </div>
      </form>
    </FormProvider>
  );
}
