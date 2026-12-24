/* Koneksi Firebase. Menyediakan antarmuka kecil yang dipakai app.js:
 * dbClient.auth.*  dan  dbClient.from('flipbooks').select/insert/update/delete */
(function () {
  firebase.initializeApp({
    apiKey: "AIzaSyA5uq5U0wyR_LcGhlmyXM2YaerEIIOfzas",
    authDomain: "flipbuku-87b98.firebaseapp.com",
    projectId: "flipbuku-87b98",
    storageBucket: "flipbuku-87b98.firebasestorage.app",
    messagingSenderId: "160170043754",
    appId: "1:160170043754:web:b77e671094201965381d13"
  });
  const auth = firebase.auth();
  const db = firebase.firestore();

  async function run(q) {
    try {
      const col = db.collection(q.table);
      if (q.action === 'insert') {
        const batch = db.batch();
        q.values.forEach(v => batch.set(col.doc(), { sort_order: null, created_at: new Date().toISOString(), ...v }));
        await batch.commit();
        return { data: null, error: null };
      }
      if (q.action === 'update') {
        await col.doc(q.id).update(q.values);
        return { data: [{ id: q.id, ...q.values }], error: null };
      }
      if (q.action === 'delete') {
        await col.doc(q.id).delete();
        return { data: null, error: null };
      }
      const ref = q.orderBy ? col.orderBy(q.orderBy, q.ascending ? 'asc' : 'desc') : col;
      const snap = await ref.get({ source: 'server' });
      return { data: snap.docs.map(d => ({ ...d.data(), id: d.id })), error: null };
    } catch (error) {
      return { data: null, error };
    }
  }

  function from(table) {
    const q = { table, action: 'select' };
    const api = {
      select: () => api,
      order: (field, opt) => { q.orderBy = field; q.ascending = opt?.ascending !== false; return api; },
      insert: values => { q.action = 'insert'; q.values = values; return api; },
      update: values => { q.action = 'update'; q.values = values; return api; },
      delete: () => { q.action = 'delete'; return api; },
      eq: (_field, id) => { q.id = String(id); return api; },
      then: (ok, fail) => run(q).then(ok, fail)
    };
    return api;
  }

  window.dbClient = {
    from,
    auth: {
      onAuthStateChange: cb => auth.onAuthStateChanged(user => cb(user ? 'SIGNED_IN' : 'SIGNED_OUT', user ? { user } : null)),
      signInWithPassword: async ({ email, password }) => {
        try { return { data: await auth.signInWithEmailAndPassword(email, password), error: null }; }
        catch (error) { return { data: null, error }; }
      },
      signOut: () => auth.signOut()
    }
  };
})();
