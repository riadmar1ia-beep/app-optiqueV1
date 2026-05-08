import { useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { toast } from 'react-hot-toast';
import { suppliers, purchaseOrders } from '../services/api';

interface Supplier {
  id: string;
  name: string;
  code: string;
  contact?: string;
  phone?: string;
  email?: string;
}

interface OrderItem {
  productName: string;
  brand?: string;
  quantity: number;
  unitPriceHT: number;
  vatRate: number;
  marginPercent: number;
}

export default function PurchaseOrders() {
  const [step, setStep] = useState(1);
  const [selectedSupplier, setSelectedSupplier] = useState<Supplier | null>(null);
  const [newSupplier, setNewSupplier] = useState({ name: '', code: '', contact: '', phone: '', email: '' });
  const [items, setItems] = useState<OrderItem[]>([]);
  const [currentItem, setCurrentItem] = useState<OrderItem>({
    productName: '', quantity: 1, unitPriceHT: 0, vatRate: 20, marginPercent: 30
  });
  const [invoiceNumber, setInvoiceNumber] = useState('');
  const [invoiceDate, setInvoiceDate] = useState('');

  // Charger la liste des fournisseurs
  const { data: suppliersData, refetch } = useQuery({
    queryKey: ['suppliers'],
    queryFn: () => suppliers.getAll().then(res => res.data.data)
  });

  const createSupplier = useMutation({
    mutationFn: (data: any) => suppliers.create(data),
    onSuccess: (res) => {
      setSelectedSupplier(res.data.data);
      toast.success('Fournisseur créé');
      refetch();
      setStep(2);
    },
    onError: () => toast.error('Erreur création fournisseur')
  });

  const createOrder = useMutation({
    mutationFn: (data: any) => purchaseOrders.create(data),
    onSuccess: () => {
      toast.success('Commande enregistrée et stock mis à jour');
      setStep(1);
      setSelectedSupplier(null);
      setItems([]);
      setInvoiceNumber('');
      setNewSupplier({ name: '', code: '', contact: '', phone: '', email: '' });
    },
    onError: (err: any) => toast.error(err.response?.data?.message || 'Erreur commande')
  });

  const addItem = () => {
    if (!currentItem.productName || currentItem.unitPriceHT <= 0) {
      toast.error('Nom et prix HT requis');
      return;
    }
    setItems([...items, { ...currentItem }]);
    setCurrentItem({ productName: '', quantity: 1, unitPriceHT: 0, vatRate: 20, marginPercent: 30 });
  };

  const submitOrder = () => {
    if (!selectedSupplier || items.length === 0 || !invoiceNumber) {
      toast.error('Fournisseur, produits et numéro facture requis');
      return;
    }
    let totalHT = 0, totalVAT = 0;
    items.forEach(item => {
      totalHT += item.unitPriceHT * item.quantity;
      totalVAT += (item.unitPriceHT * item.quantity) * item.vatRate / 100;
    });
    const totalTTC = totalHT + totalVAT;
    createOrder.mutate({
      supplierId: selectedSupplier.id,
      invoiceNumber,
      invoiceDate,
      totalHT,
      totalVAT,
      totalTTC,
      items: items.map(item => ({
        productName: item.productName,
        brand: item.brand,
        quantity: item.quantity,
        unitPriceHT: item.unitPriceHT,
        vatRate: item.vatRate,
        marginPercent: item.marginPercent
      }))
    });
  };

  return (
    <div className="max-w-4xl mx-auto">
      <h1 className="text-2xl font-bold mb-6">📦 Commande Fournisseur</h1>
      <div className="bg-white rounded-lg shadow p-6">
        {step === 1 && (
          <div>
            <h2 className="text-lg font-semibold mb-4">1. Fournisseur</h2>
            <select
              className="w-full p-2 border rounded mb-4"
              onChange={(e) => {
                const sup = suppliersData?.find((s: Supplier) => s.id === e.target.value);
                if (sup) { setSelectedSupplier(sup); setStep(2); }
              }}
            >
              <option value="">Sélectionner un fournisseur existant</option>
              {suppliersData?.map((s: Supplier) => (
                <option key={s.id} value={s.id}>{s.name} ({s.code})</option>
              ))}
            </select>
            <div className="text-center my-2">— OU —</div>
            <div className="grid grid-cols-2 gap-2">
              <input placeholder="Nom *" value={newSupplier.name} onChange={e => setNewSupplier({...newSupplier, name: e.target.value})} className="p-2 border rounded" />
              <input placeholder="Code *" value={newSupplier.code} onChange={e => setNewSupplier({...newSupplier, code: e.target.value})} className="p-2 border rounded" />
              <input placeholder="Contact" value={newSupplier.contact} onChange={e => setNewSupplier({...newSupplier, contact: e.target.value})} className="p-2 border rounded" />
              <input placeholder="Téléphone" value={newSupplier.phone} onChange={e => setNewSupplier({...newSupplier, phone: e.target.value})} className="p-2 border rounded" />
              <input placeholder="Email" value={newSupplier.email} onChange={e => setNewSupplier({...newSupplier, email: e.target.value})} className="p-2 border rounded" />
            </div>
            <button
              onClick={() => createSupplier.mutate(newSupplier)}
              className="mt-4 bg-blue-600 text-white px-4 py-2 rounded"
            >
              Créer ce fournisseur
            </button>
          </div>
        )}
        {step === 2 && (
          <div>
            <h2 className="text-lg font-semibold mb-4">2. Produits commandés</h2>
            <div className="grid grid-cols-4 gap-2 mb-4">
              <input placeholder="Nom produit" value={currentItem.productName} onChange={e => setCurrentItem({...currentItem, productName: e.target.value})} className="p-2 border rounded" />
              <input type="number" placeholder="Qté" value={currentItem.quantity} onChange={e => setCurrentItem({...currentItem, quantity: +e.target.value})} className="p-2 border rounded" />
              <input type="number" placeholder="Prix HT" value={currentItem.unitPriceHT} onChange={e => setCurrentItem({...currentItem, unitPriceHT: +e.target.value})} className="p-2 border rounded" />
              <button onClick={addItem} className="bg-green-600 text-white rounded">+ Ajouter</button>
            </div>
            <div className="space-y-2 mb-4">
              {items.map((item, idx) => (
                <div key={idx} className="flex justify-between p-2 border rounded">
                  <span>{item.productName} x{item.quantity}</span>
                  <span>{item.unitPriceHT * item.quantity} MAD HT</span>
                </div>
              ))}
            </div>
            <div className="grid grid-cols-2 gap-2 mb-4">
              <input placeholder="N° Facture" value={invoiceNumber} onChange={e => setInvoiceNumber(e.target.value)} className="p-2 border rounded" />
              <input type="date" value={invoiceDate} onChange={e => setInvoiceDate(e.target.value)} className="p-2 border rounded" />
            </div>
            <div className="flex justify-end">
              <button onClick={submitOrder} className="bg-green-600 text-white px-6 py-2 rounded">Valider et alimenter le stock</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
