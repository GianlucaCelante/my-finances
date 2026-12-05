(function (root) {
  'use strict';
  var defaults = {
    settings: { defaultAccount: 'revolut', atmAccount: 'cc', notifTime: '21:00' },
    accounts: [
      { id: 'cash', name: 'Portafoglio', type: 'cash', opening: 0, aliases: ['contanti', 'cash', 'portafoglio', 'in tasca'] },
      { id: 'cc', name: 'Conto corrente', type: 'bank', opening: 0, aliases: ['conto corrente', 'corrente', 'conto', 'banca'] },
      { id: 'revolut', name: 'Revolut', type: 'bank', opening: 0, aliases: ['revolut'] },
      { id: 'paypal', name: 'PayPal', type: 'bank', opening: 0, aliases: ['paypal', 'pay pal'] },
      { id: 'inv', name: 'Investimenti', type: 'invest', opening: 0, aliases: ['investimenti', 'investimento', 'etf', 'azioni'] },
      { id: 'fondi', name: 'Fondi', type: 'invest', opening: 0, aliases: ['fondi', 'fondo bancario'] },
      { id: 'pens', name: 'Fondo pensione', type: 'pension', opening: 0, aliases: ['fondo pensione', 'pensione'] }
    ],
    categories: {
      out: [
        { id: 'alim', name: 'Alimentari', keywords: ['spesa', 'supermercato', 'esselunga', 'coop', 'conad', 'lidl', 'carrefour', 'eurospin', 'pam', 'pane', 'frutta', 'verdura', 'macelleria', 'alimentari'] },
        { id: 'bar', name: 'Bar e ristoranti', keywords: ['caffe', 'bar', 'cappuccino', 'brioche', 'cornetto', 'colazione', 'pranzo', 'cena', 'pizza', 'ristorante', 'aperitivo', 'gelato', 'panino', 'birra', 'sushi', 'trattoria', 'osteria'] },
        { id: 'trasp', name: 'Trasporti', keywords: ['benzina', 'carburante', 'diesel', 'gasolio', 'treno', 'bus', 'autobus', 'taxi', 'uber', 'parcheggio', 'autostrada', 'telepass', 'biglietto', 'metro', 'pedaggio', 'bollo', 'assicurazione auto', 'meccanico'] },
        { id: 'casa', name: 'Casa', keywords: ['affitto', 'bolletta', 'luce', 'gas', 'internet', 'condominio', 'mutuo', 'acqua', 'tari', 'ikea', 'idraulico'] },
        { id: 'salute', name: 'Salute', keywords: ['farmacia', 'medico', 'dentista', 'visita', 'medicina', 'farmaci', 'ticket', 'analisi', 'fisioterapia', 'occhiali'] },
        { id: 'svago', name: 'Svago', keywords: ['cinema', 'concerto', 'teatro', 'libro', 'libri', 'giochi', 'videogioco', 'viaggio', 'hotel', 'vacanza', 'museo', 'discoteca', 'ingresso'] },
        { id: 'shop', name: 'Shopping', keywords: ['vestiti', 'scarpe', 'amazon', 'zara', 'asos', 'abbigliamento', 'regalo', 'negozio', 'maglietta', 'borsa'] },
        { id: 'abb', name: 'Abbonamenti', keywords: ['abbonamento', 'palestra', 'netflix', 'spotify', 'icloud', 'disney', 'prime', 'ricarica', 'vodafone', 'iliad'] },
        { id: 'altro', name: 'Altro', keywords: [] }
      ],
      in: [
        { id: 'stip', name: 'Stipendio', keywords: ['stipendio', 'paga', 'busta paga', 'salario'] },
        { id: 'rimb', name: 'Rimborsi', keywords: ['rimborso', 'rimborsato', 'rimborsi'] },
        { id: 'reg', name: 'Regali', keywords: ['regalo', 'regali'] },
        { id: 'altroin', name: 'Altre entrate', keywords: [] }
      ]
    }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = defaults;
  root.SpeseDefaults = defaults;
})(typeof window !== 'undefined' ? window : globalThis);
