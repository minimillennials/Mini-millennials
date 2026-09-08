# Auth Testing Playbook

## Credentials

- Admin credentials are configured in `backend/.env` and must not be stored in documentation.

## Step 1: MongoDB Verification

```
mongosh
use test_database
db.users.find({role: "admin"}).pretty()
db.users.findOne({role: "admin"}, {password_hash: 1})
```

Verify: bcrypt hash starts with `$2b$`, unique index on users.email.

## Step 2: API Testing

```
TOKEN=$(curl -s -X POST "$API/api/auth/login" -H "Content-Type: application/json" -d "{\"email\":\"$ADMIN_EMAIL\",\"password\":\"$ADMIN_PASSWORD\"}" | python3 -c "import sys,json;print(json.load(sys.stdin)['token'])")
curl -s $API/api/auth/me -H "Authorization: Bearer $TOKEN"
curl -s $API/api/enquiries -H "Authorization: Bearer $TOKEN"
```

Login returns {"token","user"}; /auth/me returns the admin user; protected routes reject requests without the Bearer token (401).
