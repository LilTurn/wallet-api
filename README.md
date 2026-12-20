# Wallet

Run `make up` or `docker compose up --build` with Docker Compose v2.
Send GraphQL requests to http://127.0.0.1:3000/graphql. The health endpoint
at /health returns 200 after a successful database query. Use
`docker compose ps` to check both app instances. `make down` keeps the data.

The default setup is a local demo with the template fixtures. To require
a shared service credential, set WALLET_API_KEY in .env before startup
and send an Authorization header with the Bearer scheme. Keep the API
behind a trusted service that authorizes account access. Do not expose
the demo database credentials or seed data in a live deployment.

## Posting transactions

Use account IDs, since one person can have several accounts in the same currency.
Pass a positive decimal string with up to two fractional digits. Use a fresh
UUID for each operation and reuse it only when retrying that operation.

```graphql
mutation {
  deposit(accountId: 101, amount: "20.00", requestId: "a4758447-3f53-4a46-86fb-c66c8b7e5042") {
    id amount status
  }
  withdraw(accountId: 101, amount: "2.50", requestId: "481d6aed-919c-4062-a3af-bbd35656f623") {
    id amount status
  }
  transfer(fromId: 101, toId: 201, amount: "5.00", requestId: "ba4421a0-923b-4909-8cda-312bf8d89660") {
    id amount status
  }
}
```

Each field commits independently. A successful mutation returns a positive
amount. In account history a debit has a minus sign. Select status to tell
failed attempts and holds apart from posted entries. Select currency on
monthlyStats to distinguish rows for the same month. For example, Alice's
February rows are EUR followed by USD.

## Tests

Use Node 24 and set DATABASE_URL in the shell to a local PostgreSQL instance
with permission to create a database. Run `npm ci`, `npm run lint` and
`npm test`. The suite creates a temporary database, deploys the migrations,
starts two processes on ports 17301 and 17302 and compares their responses
with the JSON below. It drops the temporary database on exit.

## Seed responses

```graphql
query Wallet($name: String!) {
 user(name: $name) {
   name
   accounts {
     currency
     balance
     available
     transactions { amount createdAt }
   }
   monthlyStats { month income expense count }
 }
}
```

### Alice

```json
{
  "data": {
    "user": {
      "name": "Alice",
      "accounts": [
        {
          "currency": "USD",
          "balance": "5723.68",
          "available": "5423.68",
          "transactions": [
            {
              "amount": "2500.10",
              "createdAt": "2025-12-15T10:00:00.000Z"
            },
            {
              "amount": "0.10",
              "createdAt": "2026-01-02T11:00:00.000Z"
            },
            {
              "amount": "0.20",
              "createdAt": "2026-01-02T11:05:00.000Z"
            },
            {
              "amount": "-45.67",
              "createdAt": "2026-01-05T19:00:00.000Z"
            },
            {
              "amount": "-45.67",
              "createdAt": "2026-01-06T04:00:00.000Z"
            },
            {
              "amount": "-1000.00",
              "createdAt": "2026-01-10T13:00:00.000Z"
            },
            {
              "amount": "2500.10",
              "createdAt": "2026-01-15T10:00:00.000Z"
            },
            {
              "amount": "-199.99",
              "createdAt": "2026-01-20T15:00:00.000Z"
            },
            {
              "amount": "50.00",
              "createdAt": "2026-01-25T12:00:00.000Z"
            },
            {
              "amount": "-20.00",
              "createdAt": "2026-02-01T00:59:59.999Z"
            },
            {
              "amount": "0.30",
              "createdAt": "2026-02-01T01:00:00.000Z"
            },
            {
              "amount": "-12.34",
              "createdAt": "2026-02-01T05:30:00.000Z"
            },
            {
              "amount": "49.99",
              "createdAt": "2026-02-03T12:00:00.000Z"
            },
            {
              "amount": "-33.33",
              "createdAt": "2026-02-10T11:00:00.000Z"
            },
            {
              "amount": "-33.33",
              "createdAt": "2026-02-11T11:00:00.000Z"
            },
            {
              "amount": "-33.33",
              "createdAt": "2026-02-12T11:00:00.000Z"
            },
            {
              "amount": "-150.00",
              "createdAt": "2026-02-14T11:00:00.000Z"
            },
            {
              "amount": "75.25",
              "createdAt": "2026-02-15T11:00:00.000Z"
            },
            {
              "amount": "-1100.00",
              "createdAt": "2026-02-20T13:00:00.000Z"
            },
            {
              "amount": "100.00",
              "createdAt": "2026-02-28T23:00:00.000Z"
            },
            {
              "amount": "-300.00",
              "createdAt": "2026-03-05T11:00:00.000Z"
            },
            {
              "amount": "-80.00",
              "createdAt": "2026-03-06T11:00:00.000Z"
            },
            {
              "amount": "-64.50",
              "createdAt": "2026-03-07T11:00:00.000Z"
            },
            {
              "amount": "-25.00",
              "createdAt": "2026-03-08T11:00:00.000Z"
            },
            {
              "amount": "-25.00",
              "createdAt": "2026-03-09T11:00:00.000Z"
            },
            {
              "amount": "1000.00",
              "createdAt": "2026-03-10T11:00:00.000Z"
            },
            {
              "amount": "2500.10",
              "createdAt": "2026-03-12T10:00:00.000Z"
            },
            {
              "amount": "500.00",
              "createdAt": "2026-03-20T13:00:00.000Z"
            },
            {
              "amount": "200.00",
              "createdAt": "2026-04-01T14:00:00.000Z"
            },
            {
              "amount": "-9.97",
              "createdAt": "2026-12-01T09:00:00.000Z"
            }
          ]
        },
        {
          "currency": "USD",
          "balance": "501.23",
          "available": "301.23",
          "transactions": [
            {
              "amount": "1000.00",
              "createdAt": "2026-01-10T13:00:00.000Z"
            },
            {
              "amount": "1.23",
              "createdAt": "2026-02-01T01:00:01.000Z"
            },
            {
              "amount": "-500.00",
              "createdAt": "2026-03-20T13:00:00.000Z"
            },
            {
              "amount": "-200.00",
              "createdAt": "2026-04-01T14:00:00.000Z"
            }
          ]
        },
        {
          "currency": "EUR",
          "balance": "972.62",
          "available": "972.62",
          "transactions": [
            {
              "amount": "1012.00",
              "createdAt": "2026-02-20T13:00:00.000Z"
            },
            {
              "amount": "-19.99",
              "createdAt": "2026-02-22T11:00:00.000Z"
            },
            {
              "amount": "-19.99",
              "createdAt": "2026-02-23T11:00:00.000Z"
            },
            {
              "amount": "-19.99",
              "createdAt": "2026-02-24T11:00:00.000Z"
            },
            {
              "amount": "19.99",
              "createdAt": "2026-03-03T11:00:00.000Z"
            },
            {
              "amount": "0.70",
              "createdAt": "2026-03-25T11:00:00.000Z"
            },
            {
              "amount": "-0.10",
              "createdAt": "2026-03-26T11:00:00.000Z"
            },
            {
              "amount": "-500.00",
              "createdAt": "2026-04-02T12:00:00.000Z"
            }
          ]
        },
        {
          "currency": "GBP",
          "balance": "0.00",
          "available": "0.00",
          "transactions": []
        }
      ],
      "monthlyStats": [
        {
          "month": "2025-12",
          "income": "2500.10",
          "expense": "0.00",
          "count": 1
        },
        {
          "month": "2026-01",
          "income": "2550.40",
          "expense": "265.66",
          "count": 7
        },
        {
          "month": "2026-02",
          "income": "1012.00",
          "expense": "59.97",
          "count": 4
        },
        {
          "month": "2026-02",
          "income": "226.77",
          "expense": "1212.33",
          "count": 10
        },
        {
          "month": "2026-03",
          "income": "20.69",
          "expense": "0.10",
          "count": 3
        },
        {
          "month": "2026-03",
          "income": "2500.10",
          "expense": "64.50",
          "count": 2
        },
        {
          "month": "2026-12",
          "income": "0.00",
          "expense": "9.97",
          "count": 1
        }
      ]
    }
  }
}
```

### Bob

```json
{
  "data": {
    "user": {
      "name": "Bob",
      "accounts": [
        {
          "currency": "USD",
          "balance": "620.57",
          "available": "560.57",
          "transactions": [
            {
              "amount": "1800.00",
              "createdAt": "2026-01-15T10:00:00.000Z"
            },
            {
              "amount": "-250.00",
              "createdAt": "2026-01-20T11:00:00.000Z"
            },
            {
              "amount": "125.00",
              "createdAt": "2026-02-02T11:00:00.000Z"
            },
            {
              "amount": "150.00",
              "createdAt": "2026-02-14T11:00:00.000Z"
            },
            {
              "amount": "-75.25",
              "createdAt": "2026-02-15T11:00:00.000Z"
            },
            {
              "amount": "-500.00",
              "createdAt": "2026-02-18T13:00:00.000Z"
            },
            {
              "amount": "-88.88",
              "createdAt": "2026-03-01T08:59:59.999Z"
            },
            {
              "amount": "-400.00",
              "createdAt": "2026-03-10T11:00:00.000Z"
            },
            {
              "amount": "-0.10",
              "createdAt": "2026-03-15T11:00:00.000Z"
            },
            {
              "amount": "-0.10",
              "createdAt": "2026-03-16T11:00:00.000Z"
            },
            {
              "amount": "-0.10",
              "createdAt": "2026-03-17T11:00:00.000Z"
            },
            {
              "amount": "-60.00",
              "createdAt": "2026-03-18T11:00:00.000Z"
            },
            {
              "amount": "10.00",
              "createdAt": "2026-03-19T11:00:00.000Z"
            },
            {
              "amount": "400.00",
              "createdAt": "2026-04-05T12:00:00.000Z"
            },
            {
              "amount": "-400.00",
              "createdAt": "2026-04-20T12:00:00.000Z"
            }
          ]
        },
        {
          "currency": "EUR",
          "balance": "309.40",
          "available": "309.40",
          "transactions": [
            {
              "amount": "460.00",
              "createdAt": "2026-02-18T13:00:00.000Z"
            },
            {
              "amount": "-200.00",
              "createdAt": "2026-02-19T11:00:00.000Z"
            },
            {
              "amount": "50.00",
              "createdAt": "2026-03-01T11:00:00.000Z"
            },
            {
              "amount": "-0.70",
              "createdAt": "2026-03-25T11:00:00.000Z"
            },
            {
              "amount": "0.10",
              "createdAt": "2026-03-26T11:00:00.000Z"
            }
          ]
        },
        {
          "currency": "EUR",
          "balance": "150.00",
          "available": "116.67",
          "transactions": [
            {
              "amount": "200.00",
              "createdAt": "2026-02-19T11:00:00.000Z"
            },
            {
              "amount": "-50.00",
              "createdAt": "2026-03-01T11:00:00.000Z"
            },
            {
              "amount": "-33.33",
              "createdAt": "2026-03-02T11:00:00.000Z"
            },
            {
              "amount": "100.00",
              "createdAt": "2026-03-04T11:00:00.000Z"
            }
          ]
        }
      ],
      "monthlyStats": [
        {
          "month": "2026-01",
          "income": "1800.00",
          "expense": "250.00",
          "count": 2
        },
        {
          "month": "2026-02",
          "income": "460.00",
          "expense": "0.00",
          "count": 1
        },
        {
          "month": "2026-02",
          "income": "125.00",
          "expense": "575.25",
          "count": 3
        },
        {
          "month": "2026-03",
          "income": "0.10",
          "expense": "0.70",
          "count": 2
        },
        {
          "month": "2026-03",
          "income": "10.00",
          "expense": "489.18",
          "count": 6
        },
        {
          "month": "2026-04",
          "income": "400.00",
          "expense": "400.00",
          "count": 2
        }
      ]
    }
  }
}
```

### Charlie

```json
{
  "data": {
    "user": {
      "name": "Charlie",
      "accounts": [
        {
          "currency": "USD",
          "balance": "1047.23",
          "available": "1047.23",
          "transactions": [
            {
              "amount": "1000.00",
              "createdAt": "2026-01-01T02:00:00.000Z"
            },
            {
              "amount": "250.00",
              "createdAt": "2026-01-20T11:00:00.000Z"
            },
            {
              "amount": "-77.77",
              "createdAt": "2026-01-22T11:00:00.000Z"
            },
            {
              "amount": "-125.00",
              "createdAt": "2026-02-02T11:00:00.000Z"
            },
            {
              "amount": "-120.00",
              "createdAt": "2026-02-05T11:00:00.000Z"
            },
            {
              "amount": "-120.00",
              "createdAt": "2026-02-06T11:00:00.000Z"
            },
            {
              "amount": "120.00",
              "createdAt": "2026-03-02T11:00:00.000Z"
            },
            {
              "amount": "-5000.00",
              "createdAt": "2026-03-03T11:00:00.000Z"
            }
          ]
        },
        {
          "currency": "GBP",
          "balance": "0.00",
          "available": "0.00",
          "transactions": [
            {
              "amount": "300.00",
              "createdAt": "2026-03-04T11:00:00.000Z"
            },
            {
              "amount": "300.00",
              "createdAt": "2026-03-05T11:00:00.000Z"
            }
          ]
        }
      ],
      "monthlyStats": [
        {
          "month": "2026-01",
          "income": "1250.00",
          "expense": "77.77",
          "count": 3
        },
        {
          "month": "2026-02",
          "income": "0.00",
          "expense": "245.00",
          "count": 2
        },
        {
          "month": "2026-03",
          "income": "120.00",
          "expense": "0.00",
          "count": 1
        }
      ]
    }
  }
}
```
