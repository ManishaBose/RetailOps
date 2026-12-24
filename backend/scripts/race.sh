# Usage: ./scripts/race.sh [base-url]   (default: http://localhost:3000)
# ./scripts/race.sh https://retailops-api-ten.vercel.app 

BASE_URL="${1:-http://localhost:3000}"

for i in 1 2; do
  curl -s -w "  -> %{http_code}\n" -X POST "$BASE_URL/api/orders" \
    -H "Content-Type: application/json" \
    -d '{"items":[{"productId":"product-001","quantity":1}]}' &
done
wait
