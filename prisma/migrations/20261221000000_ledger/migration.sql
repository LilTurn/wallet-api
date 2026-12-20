BEGIN;
SELECT setval('users_id_seq', max(id)) FROM users;
SELECT setval('accounts_id_seq', max(id)) FROM accounts;
SELECT setval('transactions_id_seq', max(id)) FROM transactions;

ALTER TABLE transactions
  ALTER COLUMN amount TYPE numeric(18,2) USING amount::numeric(18,2),
  ADD COLUMN request_id uuid,
  ADD CONSTRAINT positive_amount CHECK (amount > 0 AND amount <> 'NaN'),
  ADD CONSTRAINT distinct_endpoints CHECK (account_from IS DISTINCT FROM account_to);

CREATE UNIQUE INDEX users_name_key ON users(name);
CREATE UNIQUE INDEX transactions_request_id_key ON transactions(request_id);
CREATE INDEX accounts_user_id_idx ON accounts(user_id);
CREATE INDEX transactions_account_from_idx ON transactions(account_from);
CREATE INDEX transactions_account_to_idx ON transactions(account_to);
CREATE INDEX transactions_parent_id_idx ON transactions(parent_id);

CREATE VIEW postings AS
SELECT id, account_from AS account_id, account_to AS peer, -amount AS delta, created_at
FROM transactions WHERE status = 'COMPLETED' AND account_from IS NOT NULL
UNION ALL
SELECT id, account_to, account_from, amount, created_at
FROM transactions WHERE status = 'COMPLETED' AND account_to IS NOT NULL;

CREATE VIEW balances AS
SELECT a.id, a.currency, a.user_id, b.total AS balance, b.total - h.reserved AS available
FROM accounts a
CROSS JOIN LATERAL (
  SELECT coalesce(sum(delta), 0) AS total FROM postings WHERE account_id = a.id
) b
CROSS JOIN LATERAL (
  SELECT coalesce(sum(t.amount), 0) AS reserved
  FROM transactions t
  WHERE t.account_from = a.id AND t.status = 'HELD'
    AND NOT EXISTS (
      SELECT FROM transactions c WHERE c.parent_id = t.id AND c.status IN ('COMPLETED','FAILED')
    )
) h;
COMMIT;
