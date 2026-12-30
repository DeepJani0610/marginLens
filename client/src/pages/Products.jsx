import { useCallback, useEffect, useState } from 'react';
import { Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { api, readError } from '@/api/client';
import { selectClass } from '@/components/Field';
import { PriceNotice } from '@/components/PriceNotice';
import { ProductForm } from '@/components/ProductForm';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { formatMargin, formatMoney, formatPercent, formatWeight, METALS, PURITIES } from '@/lib/format';
import { cn } from '@/lib/utils';

const COLUMNS = ['Weight', 'Purchase cost', 'Making + other', 'Selling price', 'Current margin', 'Min / target'];

function CurrentMargin({ margin, minimum }) {
  if (margin === undefined) return <span className="text-muted-foreground">Not available</span>;
  const isLow = Number(margin) < Number(minimum);
  return (
    <>
      <p className={cn('font-medium', isLow && 'text-destructive')}>{formatMargin(margin)}</p>
      {isLow && <p className="text-xs text-destructive">Below minimum</p>}
    </>
  );
}

function Message({ children, action }) {
  return <div className="flex flex-col items-center gap-4 px-6 py-16 text-center text-sm text-muted-foreground"><p>{children}</p>{action}</div>;
}

export default function Products() {
  const [products, setProducts] = useState(null);
  const [margins, setMargins] = useState({});
  const [notice, setNotice] = useState({});
  const [marginError, setMarginError] = useState('');
  const [loadError, setLoadError] = useState('');
  const [search, setSearch] = useState('');
  const [metal, setMetal] = useState('');
  const [purity, setPurity] = useState('');
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [deleteState, setDeleteState] = useState({ busy: false, error: '' });

  const load = useCallback(async () => {
    setLoadError('');
    try {
      setProducts((await api.get('/products')).data.products);
    } catch (error) {
      setLoadError(readError(error).message);
    }
  }, []);
  useEffect(() => { load(); }, [load]);

  // Margins need a metal price, so they load separately and never block the product list.
  const loadMargins = useCallback(async () => {
    try {
      const { data } = await api.get('/margins');
      setMargins(Object.fromEntries(data.items.map(({ product, current }) => [product.id, current.marginPct])));
      setNotice({ isMock: data.isMock, isStale: data.isStale });
      setMarginError('');
    } catch (error) {
      setMargins({});
      setMarginError(readError(error).message);
    }
  }, []);
  useEffect(() => { loadMargins(); }, [loadMargins]);

  const visible = (products ?? []).filter((p) => p.name.toLowerCase().includes(search.trim().toLowerCase())
    && (!metal || p.metal === metal) && (!purity || p.purity === purity));

  function saved(product) {
    setProducts((all) => (editing.id ? all.map((p) => (p.id === product.id ? product : p)) : [product, ...all]));
    setEditing(null);
    loadMargins();
  }

  async function confirmDelete() {
    setDeleteState({ busy: true, error: '' });
    try {
      await api.delete(`/products/${deleting.id}`);
      setProducts((all) => all.filter((p) => p.id !== deleting.id));
      setDeleting(null);
      setDeleteState({ busy: false, error: '' });
    } catch (error) {
      setDeleteState({ busy: false, error: readError(error).message });
    }
  }

  const addButton = <Button onClick={() => setEditing({})}><Plus aria-hidden="true" />Add product</Button>;

  let body;
  if (loadError) body = <Message action={<Button variant="outline" onClick={load}>Try again</Button>}>{loadError}</Message>;
  else if (!products) body = <Message>Loading products…</Message>;
  else if (products.length === 0) body = <Message action={addButton}>Add your first piece to start tracking its margin.</Message>;
  else if (visible.length === 0) body = <Message action={<Button variant="outline" onClick={() => { setSearch(''); setMetal(''); setPurity(''); }}>Clear filters</Button>}>No products match these filters.</Message>;
  else body = (
    <div className="relative overflow-x-auto">
      <table className="w-full min-w-[960px] text-sm">
        <thead>
          <tr className="border-b text-left text-xs text-muted-foreground">
            <th className="px-5 py-3 font-medium">Product</th>
            {COLUMNS.map((name) => <th key={name} className="px-4 py-3 text-right font-medium">{name}</th>)}
            <th className="px-5 py-3"><span className="sr-only">Actions</span></th>
          </tr>
        </thead>
        <tbody className="divide-y">
          {visible.map((p) => (
            <tr key={p.id} className="hover:bg-muted/50">
              <td className="max-w-72 px-5 py-3.5">
                <p className="truncate font-medium" title={p.name}>{p.name}</p>
                <p className="mt-0.5 flex items-center gap-1.5 text-xs text-muted-foreground">
                  <span className={cn('size-2 rounded-full', p.metal === 'GOLD' ? 'bg-gold' : 'bg-slate-400')} aria-hidden="true" />{METALS[p.metal]} {PURITIES[p.purity]}
                </p>
              </td>
              <td className="px-4 text-right tabular-nums">{formatWeight(p.weightGrams)}</td>
              <td className="px-4 text-right tabular-nums">{formatMoney(p.purchaseCost)}</td>
              <td className="px-4 text-right tabular-nums">{formatMoney(Number(p.makingCharges) + Number(p.additionalCosts))}</td>
              <td className="px-4 text-right font-medium tabular-nums">{formatMoney(p.sellingPrice)}</td>
              <td className="px-4 text-right tabular-nums"><CurrentMargin margin={margins[p.id]} minimum={p.minMarginPct} /></td>
              <td className="px-4 text-right tabular-nums">{formatPercent(p.minMarginPct)} / {formatPercent(p.targetMarginPct)}</td>
              <td className="px-5 text-right whitespace-nowrap">
                <Button variant="ghost" size="icon-sm" aria-label={`Edit ${p.name}`} onClick={() => setEditing(p)}><Pencil /></Button>
                <Button variant="ghost" size="icon-sm" aria-label={`Delete ${p.name}`} onClick={() => setDeleting(p)}><Trash2 /></Button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );

  return (
    <>
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Products</h1>
          <p className="mt-1 text-sm text-muted-foreground">The pieces you sell, what they cost and the margin you need. Prices exclude GST.</p>
        </div>
        {products?.length > 0 && addButton}
      </header>
      {products?.length > 0 && <PriceNotice {...notice} />}
      {marginError && products?.length > 0 && <p role="alert" className="mt-4 text-sm text-destructive">Margins can’t be calculated: {marginError}</p>}
      <Card className="mt-6 overflow-hidden">
        {products?.length > 0 && (
          <div className="flex flex-wrap items-center gap-3 border-b p-4">
            <div className="relative min-w-52 flex-1">
              <Search className="absolute top-2.5 left-3 size-4 text-muted-foreground" aria-hidden="true" />
              <Input className="pl-9" type="search" placeholder="Search by name" aria-label="Search products" value={search} onChange={(e) => setSearch(e.target.value)} />
            </div>
            <select className={cn(selectClass, 'w-36')} aria-label="Filter by metal" value={metal} onChange={(e) => { setMetal(e.target.value); setPurity(''); }}>
              <option value="">All metals</option>
              {Object.entries(METALS).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
            </select>
            <select className={cn(selectClass, 'w-36')} aria-label="Filter by purity" value={purity} onChange={(e) => setPurity(e.target.value)}>
              <option value="">All purities</option>
              {Object.entries(PURITIES).filter(([key]) => !metal || (metal === 'SILVER') === (key === 'S925')).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
            </select>
            <p className="text-sm text-muted-foreground" aria-live="polite">{visible.length} of {products.length}</p>
          </div>
        )}
        {body}
      </Card>

      <Dialog open={Boolean(editing)} onOpenChange={(open) => !open && setEditing(null)}>
        <DialogContent className="max-h-[90vh] overflow-y-auto bg-card sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>{editing?.id ? 'Edit product' : 'Add product'}</DialogTitle>
            <DialogDescription>Enter all amounts excluding GST.</DialogDescription>
          </DialogHeader>
          {editing && <ProductForm product={editing.id ? editing : null} onSaved={saved} onCancel={() => setEditing(null)} />}
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(deleting)} onOpenChange={(open) => { if (!open) { setDeleting(null); setDeleteState({ busy: false, error: '' }); } }}>
        <DialogContent className="bg-card">
          <DialogHeader>
            <DialogTitle>Delete {deleting?.name}?</DialogTitle>
            <DialogDescription>This also deletes its pricing history and can’t be undone.</DialogDescription>
          </DialogHeader>
          {deleteState.error && <p role="alert" className="text-sm text-destructive">{deleteState.error}</p>}
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleting(null)}>Cancel</Button>
            <Button variant="destructive" disabled={deleteState.busy} onClick={confirmDelete}>{deleteState.busy ? 'Deleting…' : 'Delete product'}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
