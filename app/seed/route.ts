import postgres from 'postgres'
import bcryptjs from 'bcryptjs'
import { users, customers, invoices, revenue } from '../lib/placeholder-data'
import { hash } from 'bcryptjs';

const sql = postgres(process.env.POSTGRES_URL!, { ssl: 'require' })

async function seedUsers(sqlClient: any) {
  await sqlClient`CREATE EXTENSION IF NOT EXISTS "uuid-ossp"`;

  await sqlClient`
    CREATE TABLE IF NOT EXISTS users (
      id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
      name VARCHAR(255) NOT NULL,
      email TEXT NOT NULL UNIQUE,
      password TEXT NOT NULL
    );
  `;

  await Promise.all(
    users.map(async (user) => {
      const hashedPassword = await hash(user.password, 10);
      await sqlClient`
        INSERT INTO users (id, name, email, password)
        VALUES (${user.id}, ${user.name}, ${user.email}, ${hashedPassword})
        ON CONFLICT (id) DO NOTHING;
      `;
    }),
  );
}

async function seedCustomers(sqlClient: any) {
  await sqlClient`CREATE EXTENSION IF NOT EXISTS "uuid-ossp"`;

  await sqlClient`
    CREATE TABLE IF NOT EXISTS customers (
      id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
      name VARCHAR(255) NOT NULL,
      email VARCHAR(255) NOT NULL,
      image_url VARCHAR(255) NOT NULL
    );
  `;

  await Promise.all(
    customers.map((customer) =>
      sqlClient`
        INSERT INTO customers (id, name, email, image_url)
        VALUES (${customer.id}, ${customer.name}, ${customer.email}, ${customer.image_url})
        ON CONFLICT (id) DO NOTHING;
      `
    )
  );
}

async function seedInvoices(sqlClient: any) {
  await sqlClient`CREATE EXTENSION IF NOT EXISTS "uuid-ossp"`;

  await sqlClient`
    CREATE TABLE IF NOT EXISTS invoices (
      id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
      customer_id UUID NOT NULL,
      amount INT NOT NULL,
      status VARCHAR(255) NOT NULL,
      date DATE NOT NULL
    );
  `;

  await Promise.all(
    invoices.map((invoice) =>
      sqlClient`
        INSERT INTO invoices (customer_id, amount, status, date)
        VALUES (${invoice.customer_id}, ${invoice.amount}, ${invoice.status}, ${invoice.date})
        ON CONFLICT (id) DO NOTHING;
      `
    )
  );
}

async function seedRevenue(sqlClient: any) {
  await sqlClient`
    CREATE TABLE IF NOT EXISTS revenue (
      month VARCHAR(4) NOT NULL UNIQUE,
      revenue INT NOT NULL
    );
  `;

  await Promise.all(
    revenue.map((rev) =>
      sqlClient`
        INSERT INTO revenue (month, revenue)
        VALUES (${rev.month}, ${rev.revenue})
        ON CONFLICT (month) DO NOTHING;
      `
    )
  );
}

export async function GET() {
  try {
    await sql.begin(async (tx) => {
      await seedUsers(tx);
      await seedCustomers(tx);
      await seedInvoices(tx);
      await seedRevenue(tx);
    });

    return Response.json({ message: 'Database seeded successfully' });
  } catch (error) {
    console.error('Seed error:', error);
    return Response.json({ error: String(error) }, { status: 500 });
  }
}

/*

## 🔍 Contexte : `sql.begin((tx) => { ... })`

Dans le code :

```ts
await sql.begin(async (tx) => {
  await seedUsers(tx)
  await seedCustomers(tx)
  ...
})
```

👉 `sql.begin(...)` est une **transaction**. Et `tx` est un **client de requêtes temporaire** qui est limité à cette transaction.

---

## 🧠 Que fait une transaction ?

Une **transaction** est un **bloc de requêtes SQL** qui sont toutes exécutées **ensemble**. Si **tout se passe bien**, la transaction est **validée** (commit). Si **une seule chose échoue**, **tout est annulé** (rollback), comme si rien ne s'était passé.

---

## 🧱 Illustration simple

Imagine que tu veux exécuter ceci :

```ts
await sql`INSERT INTO users ...`
await sql`INSERT INTO customers ...`
await sql`INSERT INTO invoices ...`
```

Sans transaction, si `users` est inséré mais que `customers` échoue, la base est **partiellement remplie** → ❌ incohérence possible.

Mais avec transaction :

```ts
await sql.begin(async (tx) => {
  await tx`INSERT INTO users ...`
  await tx`INSERT INTO customers ...`
  await tx`INSERT INTO invoices ...`
})
```

Si une étape échoue :

* 💥 **TOUT est annulé**
* ✅ La base reste **dans son état initial**

---

## 📦 Donc `tx` c’est quoi concrètement ?

| Élément       | Signification                                                               |
| ------------- | --------------------------------------------------------------------------- |
| `sql`         | Le client global de la base Postgres                                        |
| `sql.begin()` | Démarre une transaction                                                     |
| `tx`          | Une **version locale de `sql`**, mais **limitée à la transaction en cours** |

👉 Tu utilises `tx` pour faire tes requêtes SQL *dans la transaction*.

---

## 💡 Métaphore pour bien comprendre

Imagine que tu es dans un **magasin** (la base de données).

* Tu prends un **panier** (la transaction).
* Tu mets des objets dedans (requêtes).
* Tant que tu n'as pas payé (commité), **rien n’est validé**.
* Si tu changes d’avis (erreur), tu poses le panier (rollback), et le magasin reste inchangé.

➡️ Le `tx` c’est **le panier** : tu fais tes courses avec, mais ce n’est **pas encore définitif** tant que tu ne valides pas la transaction.

---

## ✅ Résumé

| Élément                  | Rôle                                                            |
| ------------------------ | --------------------------------------------------------------- |
| `sql`                    | Accès général à la base                                         |
| `sql.begin(...)`         | Lance une transaction                                           |
| `tx`                     | Le client de requêtes *dans* cette transaction                  |
| Pourquoi utiliser `tx` ? | Pour que toutes les opérations réussissent ou échouent ensemble |

---
*/

