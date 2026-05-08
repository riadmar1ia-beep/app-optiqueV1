const axios = require('axios');

async function test() {
  try {
    // Login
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

    // Créer produit
    console.log('📦 Création produit...');
    const product = await axios.post('http://localhost:3000/api/products', {
      name: 'Monture Luxe',
      category: 'MONTURE',
      brand: 'Dior',
      priceHT: 1200,
      vatRate: 20,
      quantity: 15,
      color: 'Noir',
      material: 'Acétate'
    }, { headers });
    
    const productId = product.data.data.id;
    console.log(`✅ Produit créé: ${productId}\n`);

    // Créer client
    console.log('👤 Création client...');
    const customer = await axios.post('http://localhost:3000/api/customers', {
      firstName: 'Karim',
      lastName: 'Benali',
      phone: '0612345678',
      email: 'karim@test.com',
      address: '45 Rue Mohammed V',
      insuranceCompany: 'CNOPS',
      insuranceRate: 70
    }, { headers });
    
    const customerId = customer.data.data.id;
    console.log(`✅ Client créé: ${customerId}\n`);

    // Créer vente
    console.log('🛒 Création vente...');
    const sale = await axios.post('http://localhost:3000/api/sales', {
      customerId: customerId,
      items: [{ productId: productId, quantity: 1 }],
      discount: 10,
      discountType: 'PERCENTAGE'
    }, { headers });
    
    const saleId = sale.data.data.id;
    console.log(`✅ Vente créée: ${saleId}`);
    console.log(`   Total TTC: ${sale.data.data.totalTTC} MAD`);
    console.log(`   Mutuelle (70%): ${sale.data.data.insuranceAmount} MAD`);
    console.log(`   Reste à payer: ${sale.data.data.customerPayment} MAD\n`);

    // Valider vente
    console.log('✅ Validation vente...');
    const validated = await axios.post(`http://localhost:3000/api/sales/${saleId}/validate`, {}, { headers });
    console.log(`   Statut: ${validated.data.data.status}\n`);

    // Paiement
    console.log('💳 Paiement...');
    const payment = await axios.post('http://localhost:3000/api/payments', {
      saleId: saleId,
      amount: validated.data.data.customerPayment,
      method: 'CARD',
      reference: 'PAY-001'
    }, { headers });
    console.log(`✅ Paiement: ${payment.data.data.amount} MAD\n`);

    // Dashboard
    console.log('📊 Dashboard du jour:');
    const stats = await axios.get('http://localhost:3000/api/sales/stats/dashboard?period=day', { headers });
    console.log(`   CA: ${stats.data.data.revenue} MAD`);
    console.log(`   TVA: ${stats.data.data.vat} MAD`);
    console.log(`   Stock faible: ${stats.data.data.lowStockProducts.length} produits`);
    
    console.log('\n🎉 TEST RÉUSSI !');
  } catch (error) {
    console.error('❌ Erreur:', error.response?.data || error.message);
  }
}

test();
