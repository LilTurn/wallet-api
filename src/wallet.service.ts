import { Injectable } from '@nestjs/common';
import { GraphQLError } from 'graphql';
import { Prisma } from './generated/prisma/client.js';
import { PrismaService } from './prisma/prisma.service.js';
import type {
  Account,
  MonthlyStat,
  Payment,
  Transaction,
} from './wallet.types.js';

function reject(message: string, code = 'BAD_USER_INPUT'): never {
  throw new GraphQLError(message, { extensions: { code } });
}

@Injectable()
export class WalletService {
  constructor(private readonly db: PrismaService) {}

  async user(name: string, withHistory: boolean) {
    return this.db.$transaction(
      async (tx) => {
        const user = await tx.user.findUnique({ where: { name } });
        if (!user) return null;
        const accounts = await tx.$queryRaw<Omit<Account, 'transactions'>[]>`
          SELECT id, currency, balance::numeric(30,2)::text,
                 available::numeric(30,2)::text
          FROM balances
          WHERE user_id = ${user.id}
          ORDER BY id
        `;
        const monthlyStats = await tx.$queryRaw<MonthlyStat[]>`
          SELECT to_char(p.created_at AT TIME ZONE 'UTC', 'YYYY-MM') AS month,
                 a.currency,
                 sum(greatest(delta, 0))::numeric(30,2)::text AS income,
                 sum(greatest(-delta, 0))::numeric(30,2)::text AS expense,
                 count(*)::int AS count
          FROM postings p
          JOIN accounts a ON p.account_id = a.id
          LEFT JOIN accounts other ON other.id = p.peer
          WHERE a.user_id = ${user.id} AND other.user_id IS DISTINCT FROM a.user_id
          GROUP BY 1, 2 ORDER BY 1, 2
        `;
        const history = new Map<number, Transaction[]>();
        if (withHistory) {
          const rows = await tx.$queryRaw<
            (Transaction & { accountId: number })[]
          >`
            SELECT a.id AS "accountId", t.id, t.status::text,
                   (CASE WHEN t.account_from = a.id THEN -t.amount ELSE t.amount END)::text AS amount,
                   t.created_at AS "createdAt"
            FROM accounts a
            JOIN transactions t ON a.id = t.account_from OR a.id = t.account_to
            WHERE a.user_id = ${user.id}
            ORDER BY t.created_at, t.id
          `;
          for (const row of rows) {
            const list = history.get(row.accountId) ?? [];
            list.push(row);
            history.set(row.accountId, list);
          }
        }
        return {
          name,
          monthlyStats,
          accounts: accounts.map((a) => ({
            ...a,
            transactions: history.get(a.id) ?? [],
          })),
        };
      },
      { isolationLevel: 'RepeatableRead' },
    );
  }

  async post(
    from: number | null,
    to: number | null,
    { amount, requestId }: Payment,
  ) {
    if (from === to) reject('Choose two different accounts');
    if (!/^(0|[1-9]\d{0,15})(\.\d{1,2})?$/.test(amount))
      reject('Expected a decimal amount with at most two fractional digits');
    const value = new Prisma.Decimal(amount);
    if (value.isZero()) reject('Amount must be positive');
    if (!/^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(requestId))
      reject('Expected a UUID');
    const ids = [from, to].filter((id) => id !== null);
    return this.db.$transaction(
      async (tx) => {
        await tx.$queryRaw`SELECT 1 FROM pg_advisory_xact_lock(hashtextextended(${requestId.toLowerCase()},0))`;
        const existing = await tx.transaction.findUnique({
          where: { requestId },
        });
        if (existing) {
          if (
            existing.accountFromId !== from ||
            existing.accountToId !== to ||
            !existing.amount.equals(value)
          )
            reject('Request ID already used', 'CONFLICT');
          return { ...existing, amount: existing.amount.toFixed(2) };
        }
        const accounts = await tx.$queryRaw<{ currency: string }[]>`
          SELECT currency FROM accounts
          WHERE id IN (${Prisma.join(ids)})
          ORDER BY id FOR UPDATE
        `;
        if (accounts.length !== ids.length)
          reject('Unknown account', 'NOT_FOUND');
        if (accounts.some((a) => a.currency !== accounts[0].currency))
          reject('Currencies must match');
        if (from !== null) {
          const [source] = await tx.$queryRaw<
            { available: Prisma.Decimal }[]
          >`SELECT available FROM balances WHERE id=${from}`;
          if (source.available.lt(value))
            reject('Insufficient funds', 'INSUFFICIENT_FUNDS');
        }
        const row = await tx.transaction.create({
          data: {
            requestId,
            accountFromId: from,
            accountToId: to,
            amount: value,
            status: 'COMPLETED',
            createdAt: new Date(),
          },
        });
        return { ...row, amount: value.toFixed(2) };
      },
      { isolationLevel: 'ReadCommitted' },
    );
  }
}
