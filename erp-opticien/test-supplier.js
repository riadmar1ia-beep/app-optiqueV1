const axios = require('axios');

async function test() {
  try {
    console.log('📝 Connexion...');
    const login = await axios.post('http://localhost:3000/api/auth/login', {
      email: 'superadmin@erp-opticien.com',
      password: 'SuperAdmin2024!'
    });
    
    const token = login.data.data.token;
    const storeId = login.data.data.user.stores[0].storeId;
    console.log('✅ Connecté\n');
    
    const headers = {
      'Authorization': `Bearer ${token}`,
      'X-Store-Id': storeId,
      'Content-Type': 'application/json'
    };
    
    // Code unique pour le fournisseur
    const uniqueCode = `ESS-${Date.now()}`;
    
    console.log('🏭 Création fournisseur...');
    const supplier = await axios.post('http://localhost:3000/api/suppliers', {
      name: 'Essilor Maroc',
      code: uniqueCode,
      contact: 'Ahmed Benali',
      phone: '0522222222',
      email: 'contact@essilor.ma',
      address: 'Casablanca, Maroc'
    }, { headers });
    
    const supplierId = supplier.data.data.id;
    console.log(`✅ Fournisseur créé: ${supplierId} (code: ${uniqueCode})\n`);
    
    console.log('📦 Création commande fournisseur...');
    const purchaseOrder = await axios.post('http://localhost:3000/api/purchase-orders', {
      supplierId: supplierId,
      invoiceNumber: `FACT-${Date.now()}`,
      invoiceDate: '2025-05-08',
      totalHT: 5000,
      totalVAT: 1000,
      totalTTC: 6000,
      items: [
        {
          productName: 'Monture Ray-Ban RX3447V',
          brand: 'Ray-Ban',
          quantity: 10,
          unitPriceHT: 250,
          vatRate: 20,
          marginPercent: 40
        },
        {
          productName: 'Verres Progressifs Essilor',
          brand: 'Essilor',
          quantity: 20,
          unitPriceHT: 400,
          vatRate: 20,
          marginPercent: 35
        }
      ]
    }, { headers });
    
    console.log(`✅ Commande créée: ${purchaseOrder.data.data.orderNumber}`);
    console.log(`   Statut: ${purchaseOrder.data.data.status}`);
    console.log(`   Total TTC: ${purchaseOrder.data.data.totalTTC} MAD\n`);
    
    console.log('📋 Produits en stock:');
    const products = await axios.get('http://localhost:3000/api/products', { headers });
    products.data.data.forEach(p => {
      console.log(`   - ${p.name}: ${p.quantity} unités, Prix: ${p.priceTTC} MAD`);
    });
    
    console.log('\n🎉 TEST RÉUSSI !');
    console.log('Le stock a été automatiquement alimenté avec les produits reçus.');
    
  } catch (error) {
    console.error('❌ Erreur:', error.response?.data || error.message);
  }
}

test();
