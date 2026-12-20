export const query = `query Wallet($name: String!) {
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
}`;

export async function graphql(port, query, variables = {}) {
  const response = await fetch(`http://127.0.0.1:${port}/graphql`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ query, variables }),
  });
  return response.json();
}
