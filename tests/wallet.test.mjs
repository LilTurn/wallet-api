import { before, after, test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn, execFileSync } from 'node:child_process';
import { once } from 'node:events';
import { randomUUID } from 'node:crypto';
import { setTimeout as delay } from 'node:timers/promises';
import { readFileSync } from 'node:fs';
import pg from 'pg';
import { query, graphql } from './query.mjs';

const admin = new pg.Client({ connectionString: process.env.DATABASE_URL });
const db = 'wallet_test_' + randomUUID().replaceAll('-', '');
const apps = [];
const ports = [17301, 17302];
let created = false;

before(async () => {
  const url = new URL(process.env.DATABASE_URL);
  await admin.connect();
  await admin.query('CREATE DATABASE ' + db);
  created = true;
  url.pathname = '/' + db;
  const env = { ...process.env, DATABASE_URL: url.href, WALLET_API_KEY: '' };
  execFileSync(
    process.execPath,
    ['node_modules/prisma/build/index.js', 'migrate', 'deploy'],
    { env },
  );
  for (const port of ports) {
    const app = spawn(process.execPath, ['dist/main.js'], {
      env: { ...env, PORT: String(port) },
      stdio: ['ignore', 'ignore', 'inherit'],
    });
    apps.push(app);
    for (let i = 0; i < 100; i++) {
      await delay(100);
      if (app.exitCode !== null) throw Error('App stopped');
      const res = await fetch('http://127.0.0.1:' + port + '/health').catch(
        () => null,
      );
      if (res?.ok) break;
      if (i === 99) throw Error('Startup timeout');
    }
  }
});
after(async () => {
  await Promise.all(
    apps.map(async (app) => {
      if (app.exitCode !== null) return;
      const done = once(app, 'exit');
      app.kill();
      await done;
    }),
  );
  if (created) await admin.query('DROP DATABASE ' + db);
  await admin.end();
});

function pay(op, args, amount, key = randomUUID(), port = ports[0]) {
  return graphql(
    port,
    `mutation { result:${op}(${args}, amount:"${amount}", requestId:"${key}"){id amount status} }`,
  );
}
async function account(name, id) {
  const result = await graphql(
    ports[1],
    `{user(name:"${name}"){accounts{id balance available}}}`,
  );
  return result.data.user.accounts.find((a) => a.id === id);
}

test('README responses match the seed on both replicas', async () => {
  const samples = [
    ...readFileSync('README.md', 'utf8').matchAll(/```json\n([\s\S]*?)\n```/g),
  ];
  assert.equal(samples.length, 3);
  for (const [, sample] of samples) {
    const expected = JSON.parse(sample);
    for (const port of ports)
      assert.deepEqual(
        await graphql(port, query, { name: expected.data.user.name }),
        expected,
      );
  }
});

test('case-sensitive users, aliases, fragments and empty accounts', async () => {
  const r = await graphql(
    17301,
    '{user(name:"alice"){accounts{...History}} d:user(name:"Dave"){accounts{id}} x:user(name:"ALICE"){name}} fragment History on Account {h:transactions{id}}',
  );
  assert.equal(r.data.user.accounts.length, 1);
  assert.ok(r.data.user.accounts[0].h.length);
  assert.deepEqual(r.data.d.accounts, []);
  assert.equal(r.data.x, null);
});

test('invalid payments and held funds', async () => {
  for (const amount of ['0', '-1', '1.001', '1e2', 'NaN', '10000000000000000'])
    assert.equal(
      (await pay('deposit', 'accountId:101', amount)).errors[0].extensions.code,
      'BAD_USER_INPUT',
    );
  for (const args of [
    'fromId:101,toId:103',
    'fromId:101,toId:101',
    'fromId:101,toId:9999',
  ])
    assert.ok((await pay('transfer', args, '1')).errors);
  assert.equal(
    (await pay('withdraw', 'accountId:102', '301.24')).errors[0].extensions
      .code,
    'INSUFFICIENT_FUNDS',
  );
});

test('duplicate deposits have one effect across processes', async () => {
  const key = randomUUID();
  const replies = await Promise.all(
    ports.map((p) => pay('deposit', 'accountId:104', '1.20', key, p)),
  );
  assert.ok(replies[0].data?.result.id > 70, JSON.stringify(replies));
  assert.deepEqual(replies[0], replies[1]);
  assert.equal(
    (await pay('deposit', 'accountId:104', '2', key)).errors[0].extensions.code,
    'CONFLICT',
  );
  assert.equal((await account('Alice', 104)).balance, '1.20');
});

test('only twelve ten-cent withdrawals can spend 1.20', async () => {
  const results = await Promise.all(
    Array.from({ length: 24 }, (_, i) =>
      pay('withdraw', 'accountId:104', '0.10', randomUUID(), ports[i % 2]),
    ),
  );
  assert.equal(results.filter((r) => r.data).length, 12);
  assert.equal(
    results.filter(
      (r) => r.errors?.[0].extensions.code === 'INSUFFICIENT_FUNDS',
    ).length,
    12,
  );
  assert.equal((await account('Alice', 104)).available, '0.00');
});

test('competing transfers post one matching debit and credit', async () => {
  const results = await Promise.all(
    ports.map((p) =>
      pay('transfer', 'fromId:102,toId:201', '301.23', randomUUID(), p),
    ),
  );
  assert.equal(results.filter((r) => r.data).length, 1);
  assert.deepEqual(await account('Alice', 102), {
    id: 102,
    balance: '200.00',
    available: '0.00',
  });
  assert.equal((await account('Bob', 201)).balance, '921.80');
});
