import { useState } from 'react';
import { api, readError } from '@/api/client';
import { Field } from '@/components/Field';
import { Button } from '@/components/ui/button';
import { DialogFooter } from '@/components/ui/dialog';
import { METALS, PURITIES, PURITIES_BY_METAL } from '@/lib/format';

const EMPTY = {
  name: '', metal: 'GOLD', purity: 'K22', weightGrams: '', purchaseCost: '', makingCharges: '',
  additionalCosts: '', sellingPrice: '', minMarginPct: '', targetMarginPct: '',
};

export function ProductForm({ product, onSaved, onCancel }) {
  const [form, setForm] = useState(() => Object.fromEntries(Object.keys(EMPTY).map((key) => [key, product?.[key] ?? EMPTY[key]])));
  const [problem, setProblem] = useState({ message: '', fields: {} });
  const [busy, setBusy] = useState(false);

  const bind = (name) => ({
    name, value: form[name], error: problem.fields[name],
    onChange: (event) => setForm({ ...form, [name]: event.target.value }),
  });
  const amount = (name) => ({ inputMode: 'decimal', autoComplete: 'off', ...bind(name) });

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setProblem({ message: '', fields: {} });
    try {
      const { data } = product ? await api.put(`/products/${product.id}`, form) : await api.post('/products', form);
      onSaved(data.product);
    } catch (error) {
      setProblem(readError(error));
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} noValidate>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Product name" className="sm:col-span-2" {...bind('name')} />
        <Field label="Metal" options={Object.entries(METALS)} {...bind('metal')}
          onChange={({ target }) => setForm({ ...form, metal: target.value, purity: target.value === 'GOLD' ? 'K22' : 'S925' })} />
        <Field label="Purity" options={PURITIES_BY_METAL[form.metal].map((key) => [key, PURITIES[key]])} {...bind('purity')} />
        <Field label="Weight (g)" {...amount('weightGrams')} />
        <Field label="Purchase cost (₹)" hint="What you originally paid" {...amount('purchaseCost')} />
        <Field label="Making charges (₹)" {...amount('makingCharges')} />
        <Field label="Additional costs (₹)" hint="Stones, hallmarking, packaging" {...amount('additionalCosts')} />
        <Field label="Selling price (₹)" hint="Excluding GST" className="sm:col-span-2" {...amount('sellingPrice')} />
        <Field label="Minimum margin (%)" hint="Below this is critical" {...amount('minMarginPct')} />
        <Field label="Target margin (%)" hint="Blank uses minimum + 5" {...amount('targetMarginPct')} />
      </div>
      {problem.message && <p role="alert" className="mt-4 text-sm text-destructive">{problem.message}</p>}
      <DialogFooter className="mt-6">
        <Button type="button" variant="outline" onClick={onCancel}>Cancel</Button>
        <Button type="submit" disabled={busy}>{busy ? 'Saving…' : product ? 'Save changes' : 'Add product'}</Button>
      </DialogFooter>
    </form>
  );
}
