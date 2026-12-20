# Wallet decisions

## Amounts and keys

The seed includes deposits of 0.10 and 0.20. With a JavaScript number their
sum can appear as 0.30000000000000004. PostgreSQL adds NUMERIC(18,2) values
exactly. GraphQL carries strings so a client can parse the result without
losing cents. Inputs with more than two decimal places fail before any
rounding can occur.

The seed supplies IDs explicitly. That leaves the SERIAL sequences at their
initial values, so the first insert would reuse ID 1. The ledger migration
advances all three sequences to the largest existing IDs. The first new
transaction gets ID 71 on a fresh database.

## Balances and holds

The postings view gives each completed transaction a debit, a credit or
both. Summing those entries gives the balance. Available funds also account
for outgoing holds that have no completed or failed child.

For example, transaction 23 reserves 80 USD. Transaction 24 settles 64.50
and releases the rest. The failed child of 25 releases all 25 USD.
Transaction 22 still reserves 300 USD. The incoming hold of 1000 USD
cannot be spent. History includes all of these events for reconciliation.

## Monthly totals

A row covers one UTC calendar month and one currency. No exchange rate is
available. Adding USD and EUR would give a misleading total. Rows are
ordered by month and currency. Months with no external postings are omitted.

Transfers between accounts belonging to the same user change the individual
balances and contribute nothing to monthly totals or count. Refunds and
chargebacks count in their actual direction on the date they post.
For Bob, entries 52 and 53 add 400 USD to both sides of April and count as
two events. Entry 45 falls in March after conversion to UTC.

## Concurrent writes

WalletService.post locks the request UUID in PostgreSQL for the duration
of the transaction. A retry sees the previous receipt. A different payload
with that UUID fails. A unique index enforces this rule on stored rows.

All writers lock the affected accounts in ascending ID order, including
both ends of a transfer. Opposite transfers therefore take locks in the
same order. At READ COMMITTED the separate balance query after the lock
sees any payment committed while the writer waited. One inserted row
represents both legs, so an error cannot leave a lone debit. Process-local
locks or cached balances would let a second replica spend stale funds.

## Reads

A repeatable-read transaction keeps the account list, totals and history
on one snapshot. The full query uses four data statements for an existing
user, regardless of account count. Without history it uses three. History
is fetched in one batch and grouped by account ID. The sample query
requests every event. For longer histories the next step would be cursor
pagination on creation time and ID.

## Deployment

The original Makefile removed the database volume on startup. The new
targets preserve it across restarts. Compose runs one migration job after
PostgreSQL becomes ready. Both processes wait for its successful exit.
Subsequent starts check the migration table and skip applied migrations.
Nginx resolves the app service through Docker DNS.

The runtime stage runs as the node user and contains compiled JavaScript
and production dependencies. The build toolchain and migration CLI stay
in earlier stages. Measure image size with `docker compose images` and
startup with `time docker compose up --wait` on the target host.

## Scope and verification

One Nest application keeps posting and reporting on the same ledger.
Separate network services would complicate snapshot reads for this workload.
The project keeps the template's code-first GraphQL schema and Prisma
migrations. Generated clients are rebuilt from the locked dependency versions.

The tests exercise two Node processes against PostgreSQL. Container startup
and image size still need verification on a Docker host.
