# Splittoes — AWS Production Architecture Guide

> **Target**: 10,000 users · Serverless · Low-cost MVP

---

## 1. Cloud Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                         FRONTEND                                │
│                                                                 │
│   React App (S3 Static Hosting) ──► CloudFront CDN              │
│        ↕ HTTPS                                                  │
│   AWS Cognito (Auth)  ←── JWT tokens ──►  User Browser          │
└──────────────────────────────┬──────────────────────────────────┘
                               │ REST API calls (JWT in header)
                               ▼
┌─────────────────────────────────────────────────────────────────┐
│                      API GATEWAY (REST)                         │
│                                                                 │
│   POST /auth/signup          POST /groups                       │
│   POST /auth/login           POST /groups/{id}/members          │
│   GET  /auth/me              POST /groups/{id}/expenses         │
│   PUT  /users/{id}           GET  /groups/{id}/balances          │
│   POST /upload/avatar-url    DELETE /groups/{id}                │
│                              POST /invites                      │
│                              GET  /notifications/poll           │
│                                                                 │
│   Cognito Authorizer (validates JWT on every request)           │
└──────────────────────────────┬──────────────────────────────────┘
                               │
                               ▼
┌─────────────────────────────────────────────────────────────────┐
│                     LAMBDA FUNCTIONS                             │
│                                                                 │
│   auth-handler     │  group-handler    │  expense-handler        │
│   user-handler     │  invite-handler   │  balance-handler        │
│   notification-handler │  polling-handler                        │
│                                                                 │
│   Runtime: Node.js 20.x (TypeScript compiled)                   │
│   Memory: 128–256 MB                                            │
│   Timeout: 10–30 seconds                                        │
└────────┬──────────────────┬─────────────────┬───────────────────┘
         │                  │                 │
         ▼                  ▼                 ▼
┌────────────────┐ ┌────────────────┐ ┌───────────────────────────┐
│ MongoDB Atlas  │ │   Amazon S3    │ │   Amazon SES              │
│ (M0 Free Tier) │ │ (Avatar Store) │ │   (Transactional Email)   │
│                │ │                │ │                           │
│ Collections:   │ │ Presigned URLs │ │   - Group invites         │
│ - users        │ │ for uploads    │ │   - Weekly summaries      │
│ - groups       │ │                │ │                           │
│ - expenses     │ └────────────────┘ └───────────────────────────┘
│ - notifications│
└────────────────┘         ┌───────────────────────────┐
                           │  Firebase Cloud Messaging  │
                           │  (Push Notifications)      │
                           │                           │
                           │  - New expense added       │
                           │  - New group joined        │
                           │  - Balance reminder        │
                           └───────────────────────────┘
```

### Why This Architecture Is Low-Cost

| Service | Why Cheap |
|---------|-----------|
| **S3 + CloudFront** | Static hosting ~$0.50/mo for 10K users |
| **API Gateway** | Pay per request. 10K users ≈ $3.50/mo |
| **Lambda** | 1M free requests/mo. Typical: $0–2/mo |
| **Cognito** | First 50K MAUs free |
| **MongoDB Atlas** | M0 free tier (512MB). Upgrade to M2 ($9/mo) when needed |
| **SES** | $0.10 per 1,000 emails. First 62K/mo free from EC2 |
| **FCM** | Completely free, unlimited |

**Estimated Total: $5–15/month** for 10,000 users.

---

## 2. Database Design (MongoDB Schemas)

### users
```javascript
{
  _id: ObjectId,
  cognitoSub: String,        // Cognito user ID (indexed, unique)
  email: String,             // unique, indexed
  name: String,
  avatar: String,            // S3 URL
  fcmTokens: [String],       // push notification tokens (multiple devices)
  notificationPrefs: {
    push: { newExpense: true, newGroup: true, reminder: true },
    email: { invites: true, weeklySummary: true }
  },
  createdAt: Date,
  updatedAt: Date
}
```

### groups
```javascript
{
  _id: ObjectId,
  name: String,
  createdBy: ObjectId,       // ref → users._id
  members: [{
    userId: ObjectId,        // ref → users._id
    role: String,            // "admin" | "member"
    joinedAt: Date
  }],
  createdAt: Date,
  updatedAt: Date
}
// Index: { "members.userId": 1 }
```

### expenses
```javascript
{
  _id: ObjectId,
  groupId: ObjectId,         // ref → groups._id (indexed)
  description: String,
  amount: Number,            // total amount in cents (avoid floating point)
  paidBy: ObjectId,          // ref → users._id
  splits: [{
    userId: ObjectId,        // ref → users._id
    amount: Number           // amount owed in cents
  }],
  date: Date,
  createdBy: ObjectId,
  createdAt: Date
}
// Index: { groupId: 1, date: -1 }
```

### notifications
```javascript
{
  _id: ObjectId,
  userId: ObjectId,          // ref → users._id (indexed)
  type: String,              // "new_expense" | "new_group" | "reminder" | "invite"
  title: String,
  body: String,
  data: Object,              // { groupId, expenseId, etc. }
  read: Boolean,
  createdAt: Date
}
// Index: { userId: 1, read: 1, createdAt: -1 }
// TTL Index: { createdAt: 1 }, expireAfterSeconds: 2592000 (30 days)
```

### invites (for non-registered users)
```javascript
{
  _id: ObjectId,
  email: String,             // indexed
  groupId: ObjectId,
  invitedBy: ObjectId,
  status: String,            // "pending" | "accepted" | "expired"
  createdAt: Date
}
// TTL Index: { createdAt: 1 }, expireAfterSeconds: 604800 (7 days)
```

---

## 3. Backend Implementation

### Project Structure
```
backend/
├── src/
│   ├── handlers/
│   │   ├── auth.ts          # Cognito JWT middleware
│   │   ├── groups.ts        # CRUD groups
│   │   ├── expenses.ts      # CRUD expenses + splitting
│   │   ├── balances.ts      # Calculate balances
│   │   ├── invites.ts       # Invite users
│   │   ├── notifications.ts # Send push/email
│   │   ├── polling.ts       # Poll for updates
│   │   └── users.ts         # Profile management
│   ├── lib/
│   │   ├── db.ts            # MongoDB connection (cached)
│   │   ├── cognito.ts       # JWT verification
│   │   ├── ses.ts           # Email sender
│   │   ├── fcm.ts           # Push notification sender
│   │   └── s3.ts            # Presigned URL generator
│   └── types/
│       └── index.ts
├── serverless.yml           # or SAM template
├── package.json
└── tsconfig.json
```

### Environment Variables
```bash
# .env (for local dev) / Lambda Environment Variables
MONGODB_URI=mongodb+srv://user:pass@cluster.mongodb.net/splittoes
MONGODB_DB_NAME=splittoes

# Cognito
COGNITO_USER_POOL_ID=us-east-1_XXXXXXXX
COGNITO_CLIENT_ID=xxxxxxxxxxxxxxxxxxxxxxxxxx
COGNITO_REGION=us-east-1

# S3
S3_BUCKET_NAME=splittoes-avatars
S3_REGION=us-east-1

# SES
SES_FROM_EMAIL=noreply@splittoes.com
SES_REGION=us-east-1

# Firebase (for FCM)
FIREBASE_PROJECT_ID=splittoes-xxxxx
FIREBASE_SERVICE_ACCOUNT_JSON={"type":"service_account",...}

# App
FRONTEND_URL=https://app.splittoes.com
```

### Key Lambda Code

#### db.ts — MongoDB Connection (Cached for Lambda)
```typescript
import { MongoClient, Db } from 'mongodb';

let cachedDb: Db | null = null;
let cachedClient: MongoClient | null = null;

export async function getDb(): Promise<Db> {
  if (cachedDb) return cachedDb;

  const client = new MongoClient(process.env.MONGODB_URI!, {
    maxPoolSize: 1,        // Lambda = 1 connection per instance
    minPoolSize: 0,
    maxIdleTimeMS: 10000,
  });

  cachedClient = await client.connect();
  cachedDb = cachedClient.db(process.env.MONGODB_DB_NAME);
  return cachedDb;
}
```

#### cognito.ts — JWT Verification Middleware
```typescript
import { CognitoJwtVerifier } from 'aws-jwt-verify';

const verifier = CognitoJwtVerifier.create({
  userPoolId: process.env.COGNITO_USER_POOL_ID!,
  tokenUse: 'access',
  clientId: process.env.COGNITO_CLIENT_ID!,
});

export interface AuthUser {
  sub: string;
  email: string;
}

export async function verifyToken(token: string): Promise<AuthUser> {
  const payload = await verifier.verify(token);
  return { sub: payload.sub, email: payload['email'] as string };
}

// Middleware wrapper for Lambda handlers
export function withAuth(handler: (event: any, user: AuthUser) => Promise<any>) {
  return async (event: any) => {
    try {
      const token = event.headers?.Authorization?.replace('Bearer ', '')
                 || event.headers?.authorization?.replace('Bearer ', '');
      if (!token) return response(401, { error: 'No token provided' });

      const user = await verifyToken(token);
      return handler(event, user);
    } catch (err) {
      return response(401, { error: 'Invalid token' });
    }
  };
}

function response(statusCode: number, body: any) {
  return {
    statusCode,
    headers: {
      'Content-Type': 'application/json',
      'Access-Control-Allow-Origin': process.env.FRONTEND_URL || '*',
      'Access-Control-Allow-Headers': 'Content-Type,Authorization',
    },
    body: JSON.stringify(body),
  };
}
```

#### groups.ts — Group CRUD
```typescript
import { ObjectId } from 'mongodb';
import { getDb } from '../lib/db';
import { withAuth, AuthUser } from '../lib/cognito';
import { sendPushToUser } from '../lib/fcm';

const res = (code: number, body: any) => ({
  statusCode: code,
  headers: {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': process.env.FRONTEND_URL || '*',
    'Access-Control-Allow-Headers': 'Content-Type,Authorization',
  },
  body: JSON.stringify(body),
});

// POST /groups
export const createGroup = withAuth(async (event, user: AuthUser) => {
  const db = await getDb();
  const { name } = JSON.parse(event.body);

  const userDoc = await db.collection('users').findOne({ cognitoSub: user.sub });
  if (!userDoc) return res(404, { error: 'User not found' });

  const group = {
    name,
    createdBy: userDoc._id,
    members: [{ userId: userDoc._id, role: 'admin', joinedAt: new Date() }],
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const result = await db.collection('groups').insertOne(group);
  return res(201, { ...group, _id: result.insertedId });
});

// GET /groups
export const listGroups = withAuth(async (event, user: AuthUser) => {
  const db = await getDb();
  const userDoc = await db.collection('users').findOne({ cognitoSub: user.sub });
  if (!userDoc) return res(404, { error: 'User not found' });

  const groups = await db.collection('groups')
    .find({ 'members.userId': userDoc._id })
    .sort({ updatedAt: -1 })
    .toArray();

  return res(200, groups);
});

// POST /groups/{id}/members
export const addMember = withAuth(async (event, user: AuthUser) => {
  const db = await getDb();
  const groupId = new ObjectId(event.pathParameters.id);
  const { email } = JSON.parse(event.body);

  // Check if user exists
  const targetUser = await db.collection('users').findOne({ email });

  if (targetUser) {
    // Add directly to group
    await db.collection('groups').updateOne(
      { _id: groupId },
      {
        $addToSet: {
          members: { userId: targetUser._id, role: 'member', joinedAt: new Date() }
        },
        $set: { updatedAt: new Date() }
      }
    );

    // Send push notification
    await sendPushToUser(targetUser._id.toString(), {
      title: 'New Group',
      body: `You were added to a group`,
      data: { type: 'new_group', groupId: groupId.toString() }
    });

    // Create in-app notification
    await db.collection('notifications').insertOne({
      userId: targetUser._id,
      type: 'new_group',
      title: 'Added to group',
      body: `You were added to a new group`,
      data: { groupId: groupId.toString() },
      read: false,
      createdAt: new Date(),
    });

    return res(200, { status: 'added' });
  } else {
    // Create invite and send email
    const { sendInviteEmail } = await import('../lib/ses');

    await db.collection('invites').insertOne({
      email,
      groupId,
      invitedBy: (await db.collection('users').findOne({ cognitoSub: user.sub }))?._id,
      status: 'pending',
      createdAt: new Date(),
    });

    await sendInviteEmail(email, groupId.toString());
    return res(200, { status: 'invited' });
  }
});
```

#### expenses.ts — Create Expense + Split
```typescript
import { ObjectId } from 'mongodb';
import { getDb } from '../lib/db';
import { withAuth, AuthUser } from '../lib/cognito';
import { sendPushToGroupMembers } from '../lib/fcm';

const res = (code: number, body: any) => ({
  statusCode: code,
  headers: {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': process.env.FRONTEND_URL || '*',
    'Access-Control-Allow-Headers': 'Content-Type,Authorization',
  },
  body: JSON.stringify(body),
});

// POST /groups/{id}/expenses
export const createExpense = withAuth(async (event, user: AuthUser) => {
  const db = await getDb();
  const groupId = new ObjectId(event.pathParameters.id);
  const { description, amount, paidBy, splits } = JSON.parse(event.body);

  const userDoc = await db.collection('users').findOne({ cognitoSub: user.sub });
  if (!userDoc) return res(404, { error: 'User not found' });

  // Validate: sum of splits must equal amount
  const splitTotal = splits.reduce((sum: number, s: any) => sum + s.amount, 0);
  if (Math.abs(splitTotal - amount) > 1) {
    return res(400, { error: 'Split amounts must equal total' });
  }

  const expense = {
    groupId,
    description,
    amount,        // Store in cents!
    paidBy: new ObjectId(paidBy),
    splits: splits.map((s: any) => ({
      userId: new ObjectId(s.userId),
      amount: s.amount,
    })),
    date: new Date(),
    createdBy: userDoc._id,
    createdAt: new Date(),
  };

  const result = await db.collection('expenses').insertOne(expense);

  // Notify group members
  const group = await db.collection('groups').findOne({ _id: groupId });
  if (group) {
    const memberIds = group.members
      .map((m: any) => m.userId.toString())
      .filter((id: string) => id !== userDoc._id.toString());

    await sendPushToGroupMembers(memberIds, {
      title: 'New Expense',
      body: `${userDoc.name} added "${description}" — $${(amount / 100).toFixed(2)}`,
      data: { type: 'new_expense', groupId: groupId.toString() },
    });

    // Create notifications for each member
    const notifications = memberIds.map((userId: string) => ({
      userId: new ObjectId(userId),
      type: 'new_expense',
      title: 'New Expense',
      body: `${userDoc.name} added "${description}"`,
      data: { groupId: groupId.toString(), expenseId: result.insertedId.toString() },
      read: false,
      createdAt: new Date(),
    }));
    if (notifications.length) {
      await db.collection('notifications').insertMany(notifications);
    }
  }

  return res(201, { ...expense, _id: result.insertedId });
});
```

#### balances.ts — Calculate Who Owes Whom
```typescript
import { ObjectId } from 'mongodb';
import { getDb } from '../lib/db';
import { withAuth } from '../lib/cognito';

const res = (code: number, body: any) => ({
  statusCode: code,
  headers: {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': process.env.FRONTEND_URL || '*',
    'Access-Control-Allow-Headers': 'Content-Type,Authorization',
  },
  body: JSON.stringify(body),
});

// GET /groups/{id}/balances
export const getBalances = withAuth(async (event) => {
  const db = await getDb();
  const groupId = new ObjectId(event.pathParameters.id);

  const expenses = await db.collection('expenses')
    .find({ groupId })
    .toArray();

  // Calculate net balance per user (positive = owed money, negative = owes money)
  const balances: Record<string, number> = {};

  for (const expense of expenses) {
    const payerId = expense.paidBy.toString();
    balances[payerId] = (balances[payerId] || 0) + expense.amount;

    for (const split of expense.splits) {
      const debtorId = split.userId.toString();
      balances[debtorId] = (balances[debtorId] || 0) - split.amount;
    }
  }

  // Minimize transactions (greedy algorithm)
  const creditors: { id: string; amount: number }[] = [];
  const debtors: { id: string; amount: number }[] = [];

  for (const [id, amount] of Object.entries(balances)) {
    if (amount > 1) creditors.push({ id, amount });
    if (amount < -1) debtors.push({ id, amount: -amount });
  }

  creditors.sort((a, b) => b.amount - a.amount);
  debtors.sort((a, b) => b.amount - a.amount);

  const settlements: { from: string; to: string; amount: number }[] = [];
  let i = 0, j = 0;
  while (i < debtors.length && j < creditors.length) {
    const pay = Math.min(debtors[i].amount, creditors[j].amount);
    settlements.push({ from: debtors[i].id, to: creditors[j].id, amount: pay });
    debtors[i].amount -= pay;
    creditors[j].amount -= pay;
    if (debtors[i].amount < 1) i++;
    if (creditors[j].amount < 1) j++;
  }

  // Enrich with user names
  const userIds = [...new Set([
    ...settlements.map(s => s.from),
    ...settlements.map(s => s.to),
  ])].map(id => new ObjectId(id));

  const users = await db.collection('users')
    .find({ _id: { $in: userIds } })
    .project({ name: 1 })
    .toArray();

  const nameMap = Object.fromEntries(users.map(u => [u._id.toString(), u.name]));

  return res(200, {
    balances,
    settlements: settlements.map(s => ({
      ...s,
      fromName: nameMap[s.from] || 'Unknown',
      toName: nameMap[s.to] || 'Unknown',
      amountFormatted: `$${(s.amount / 100).toFixed(2)}`,
    })),
  });
});
```

#### polling.ts — Client Polling Endpoint
```typescript
import { ObjectId } from 'mongodb';
import { getDb } from '../lib/db';
import { withAuth, AuthUser } from '../lib/cognito';

const res = (code: number, body: any) => ({
  statusCode: code,
  headers: {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': process.env.FRONTEND_URL || '*',
    'Access-Control-Allow-Headers': 'Content-Type,Authorization',
  },
  body: JSON.stringify(body),
});

// GET /notifications/poll?since=ISO_DATE
export const pollNotifications = withAuth(async (event, user: AuthUser) => {
  const db = await getDb();
  const userDoc = await db.collection('users').findOne({ cognitoSub: user.sub });
  if (!userDoc) return res(404, { error: 'User not found' });

  const since = event.queryStringParameters?.since
    ? new Date(event.queryStringParameters.since)
    : new Date(Date.now() - 60000); // Default: last 60s

  const notifications = await db.collection('notifications')
    .find({
      userId: userDoc._id,
      createdAt: { $gt: since },
    })
    .sort({ createdAt: -1 })
    .limit(50)
    .toArray();

  return res(200, {
    notifications,
    timestamp: new Date().toISOString(),
  });
});
```

### IAM Permissions (Lambda Execution Role)
```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Action": ["logs:CreateLogGroup", "logs:CreateLogStream", "logs:PutLogEvents"],
      "Resource": "arn:aws:logs:*:*:*"
    },
    {
      "Effect": "Allow",
      "Action": ["s3:PutObject", "s3:GetObject"],
      "Resource": "arn:aws:s3:::splittoes-avatars/*"
    },
    {
      "Effect": "Allow",
      "Action": ["ses:SendEmail", "ses:SendTemplatedEmail"],
      "Resource": "*"
    },
    {
      "Effect": "Allow",
      "Action": ["cognito-idp:AdminGetUser"],
      "Resource": "arn:aws:cognito-idp:*:*:userpool/*"
    }
  ]
}
```

### REST API Routes (API Gateway)
```
POST   /auth/signup              → Cognito (handled client-side)
POST   /auth/login               → Cognito (handled client-side)

GET    /users/me                 → users.getMe
PUT    /users/me                 → users.updateProfile
POST   /users/me/avatar-url     → users.getAvatarUploadUrl
POST   /users/me/fcm-token      → users.registerFcmToken

GET    /groups                   → groups.listGroups
POST   /groups                   → groups.createGroup
PUT    /groups/{id}              → groups.updateGroup
DELETE /groups/{id}              → groups.deleteGroup
POST   /groups/{id}/members     → groups.addMember
DELETE /groups/{id}/members/{uid}→ groups.removeMember

GET    /groups/{id}/expenses    → expenses.listExpenses
POST   /groups/{id}/expenses    → expenses.createExpense
PUT    /groups/{id}/expenses/{eid} → expenses.updateExpense
DELETE /groups/{id}/expenses/{eid} → expenses.deleteExpense

GET    /groups/{id}/balances    → balances.getBalances

GET    /notifications/poll      → polling.pollNotifications
PUT    /notifications/{id}/read → notifications.markRead

POST   /invites                 → invites.createInvite
```

---

## 4. Notifications

### FCM Setup Steps

1. Go to [Firebase Console](https://console.firebase.google.com)
2. Create project "splittoes"
3. Go to **Project Settings → Service Accounts → Generate new private key**
4. Save as `firebase-service-account.json`
5. In Lambda env vars, set `FIREBASE_SERVICE_ACCOUNT_JSON` to the JSON string
6. Enable **Cloud Messaging** in Firebase Console
7. In your React app, add Firebase SDK and request notification permission

#### fcm.ts — Send Push Notifications
```typescript
import admin from 'firebase-admin';
import { getDb } from './db';
import { ObjectId } from 'mongodb';

if (!admin.apps.length) {
  admin.initializeApp({
    credential: admin.credential.cert(
      JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_JSON!)
    ),
  });
}

interface PushPayload {
  title: string;
  body: string;
  data?: Record<string, string>;
}

export async function sendPushToUser(userId: string, payload: PushPayload) {
  const db = await getDb();
  const user = await db.collection('users').findOne({ _id: new ObjectId(userId) });
  if (!user?.fcmTokens?.length) return;

  const message = {
    notification: { title: payload.title, body: payload.body },
    data: payload.data || {},
  };

  // Send to all user devices
  const results = await Promise.allSettled(
    user.fcmTokens.map((token: string) =>
      admin.messaging().send({ ...message, token })
    )
  );

  // Remove invalid tokens
  const invalidTokens: string[] = [];
  results.forEach((result, i) => {
    if (result.status === 'rejected') {
      invalidTokens.push(user.fcmTokens[i]);
    }
  });

  if (invalidTokens.length) {
    await db.collection('users').updateOne(
      { _id: user._id },
      { $pull: { fcmTokens: { $in: invalidTokens } } }
    );
  }
}

export async function sendPushToGroupMembers(userIds: string[], payload: PushPayload) {
  await Promise.allSettled(userIds.map(id => sendPushToUser(id, payload)));
}
```

### SES Setup Steps

1. Go to **AWS Console → SES**
2. **Verify your domain** (add DNS records) or verify individual email
3. While in sandbox: verify recipient emails too
4. Request **production access** when ready (takes 24h)
5. Set `SES_FROM_EMAIL` in Lambda env vars

#### ses.ts — Send Emails
```typescript
import { SESClient, SendEmailCommand } from '@aws-sdk/client-ses';

const ses = new SESClient({ region: process.env.SES_REGION || 'us-east-1' });

export async function sendInviteEmail(toEmail: string, groupId: string) {
  const inviteUrl = `${process.env.FRONTEND_URL}/signup?invite=${groupId}`;

  await ses.send(new SendEmailCommand({
    Source: process.env.SES_FROM_EMAIL!,
    Destination: { ToAddresses: [toEmail] },
    Message: {
      Subject: { Data: 'You\'re invited to Splittoes!' },
      Body: {
        Html: {
          Data: `
            <h2>You've been invited to split expenses!</h2>
            <p>Someone invited you to join their group on Splittoes.</p>
            <a href="${inviteUrl}" style="
              display:inline-block;
              padding:12px 24px;
              background:#2563eb;
              color:white;
              text-decoration:none;
              border-radius:8px;
            ">Join Now</a>
          `,
        },
      },
    },
  }));
}

export async function sendWeeklySummary(toEmail: string, userName: string, summaryHtml: string) {
  await ses.send(new SendEmailCommand({
    Source: process.env.SES_FROM_EMAIL!,
    Destination: { ToAddresses: [toEmail] },
    Message: {
      Subject: { Data: `Splittoes Weekly Summary for ${userName}` },
      Body: { Html: { Data: summaryHtml } },
    },
  }));
}
```

---

## 5. Frontend Integration Points

### Where to change in the React app:

**File: `src/services/api.ts`** — This is your ONLY file to modify for backend connection.

1. Set `API_BASE_URL` to your API Gateway URL
2. Replace `localStorage` mock logic with `fetch()` calls
3. Auth uses Cognito SDK (client-side) — tokens stored in memory/localStorage

### Cognito Client-Side Auth (install `amazon-cognito-identity-js`)
```typescript
// src/services/cognito.ts
import {
  CognitoUserPool,
  CognitoUser,
  AuthenticationDetails,
  CognitoUserAttribute,
} from 'amazon-cognito-identity-js';

const userPool = new CognitoUserPool({
  UserPoolId: 'us-east-1_XXXXXXXX',    // ← Your Cognito User Pool ID
  ClientId: 'xxxxxxxxxxxxxxxxxxxxxxxxxx', // ← Your Cognito App Client ID
});

export function signUp(email: string, password: string, name: string): Promise<any> {
  return new Promise((resolve, reject) => {
    const attributes = [
      new CognitoUserAttribute({ Name: 'email', Value: email }),
      new CognitoUserAttribute({ Name: 'name', Value: name }),
    ];
    userPool.signUp(email, password, attributes, [], (err, result) => {
      if (err) reject(err);
      else resolve(result);
    });
  });
}

export function signIn(email: string, password: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const user = new CognitoUser({ Username: email, Pool: userPool });
    user.authenticateUser(
      new AuthenticationDetails({ Username: email, Password: password }),
      {
        onSuccess: (session) => resolve(session.getIdToken().getJwtToken()),
        onFailure: (err) => reject(err),
      }
    );
  });
}

export function signOut() {
  const user = userPool.getCurrentUser();
  user?.signOut();
}

export function getToken(): Promise<string | null> {
  return new Promise((resolve) => {
    const user = userPool.getCurrentUser();
    if (!user) return resolve(null);
    user.getSession((err: any, session: any) => {
      if (err || !session?.isValid()) return resolve(null);
      resolve(session.getIdToken().getJwtToken());
    });
  });
}
```

### Polling Hook
```typescript
// src/hooks/usePolling.ts
import { useEffect, useRef, useCallback } from 'react';

export function usePolling(
  fetchFn: () => Promise<void>,
  intervalMs: number = 30000,
  enabled: boolean = true
) {
  const savedFn = useRef(fetchFn);
  savedFn.current = fetchFn;

  useEffect(() => {
    if (!enabled) return;
    savedFn.current(); // Initial fetch
    const id = setInterval(() => savedFn.current(), intervalMs);
    return () => clearInterval(id);
  }, [intervalMs, enabled]);
}
```

### FCM Client Setup (install `firebase`)
```typescript
// src/services/fcm.ts
import { initializeApp } from 'firebase/app';
import { getMessaging, getToken, onMessage } from 'firebase/messaging';

const firebaseConfig = {
  apiKey: "...",                // ← From Firebase Console
  authDomain: "...",
  projectId: "splittoes-xxxxx",
  messagingSenderId: "...",
  appId: "...",
};

const app = initializeApp(firebaseConfig);
const messaging = getMessaging(app);

export async function requestNotificationPermission(): Promise<string | null> {
  const permission = await Notification.requestPermission();
  if (permission !== 'granted') return null;

  const token = await getToken(messaging, {
    vapidKey: '...',           // ← From Firebase Console → Cloud Messaging → Web Push
  });

  // Send token to backend: POST /users/me/fcm-token
  await fetch(`${API_BASE_URL}/users/me/fcm-token`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${jwt}` },
    body: JSON.stringify({ token }),
  });

  return token;
}

export function onForegroundMessage(callback: (payload: any) => void) {
  onMessage(messaging, callback);
}
```

---

## 6. Deployment Guide

### Step 1: Deploy React to S3 + CloudFront

```bash
# Build
npm run build

# Create S3 bucket
aws s3 mb s3://splittoes-frontend --region us-east-1

# Upload build
aws s3 sync dist/ s3://splittoes-frontend --delete

# Create CloudFront distribution
aws cloudfront create-distribution \
  --origin-domain-name splittoes-frontend.s3.amazonaws.com \
  --default-root-object index.html

# IMPORTANT: Add error page rule for SPA routing:
# Error code 403 → /index.html → 200
# Error code 404 → /index.html → 200
```

### Step 2: Setup Cognito

```bash
# Create User Pool
aws cognito-idp create-user-pool \
  --pool-name splittoes-users \
  --auto-verified-attributes email \
  --username-attributes email \
  --policies '{"PasswordPolicy":{"MinimumLength":8,"RequireUppercase":true,"RequireLowercase":true,"RequireNumbers":true,"RequireSymbols":false}}'

# Create App Client (no secret for SPA)
aws cognito-idp create-user-pool-client \
  --user-pool-id YOUR_POOL_ID \
  --client-name splittoes-web \
  --no-generate-secret \
  --explicit-auth-flows ALLOW_USER_PASSWORD_AUTH ALLOW_REFRESH_TOKEN_AUTH
```

### Step 3: Setup MongoDB Atlas

1. Go to [mongodb.com/atlas](https://www.mongodb.com/atlas)
2. Create free M0 cluster
3. Create database user + password
4. Whitelist `0.0.0.0/0` (for Lambda — or use VPC peering for production)
5. Get connection string → set as `MONGODB_URI`
6. Create indexes:
```javascript
db.users.createIndex({ cognitoSub: 1 }, { unique: true });
db.users.createIndex({ email: 1 }, { unique: true });
db.groups.createIndex({ "members.userId": 1 });
db.expenses.createIndex({ groupId: 1, date: -1 });
db.notifications.createIndex({ userId: 1, read: 1, createdAt: -1 });
db.notifications.createIndex({ createdAt: 1 }, { expireAfterSeconds: 2592000 });
db.invites.createIndex({ email: 1 });
db.invites.createIndex({ createdAt: 1 }, { expireAfterSeconds: 604800 });
```

### Step 4: Deploy Lambda + API Gateway (using Serverless Framework)

```yaml
# serverless.yml
service: splittoes-api
frameworkVersion: '3'

provider:
  name: aws
  runtime: nodejs20.x
  region: us-east-1
  memorySize: 256
  timeout: 10
  environment:
    MONGODB_URI: ${ssm:/splittoes/mongodb-uri}
    MONGODB_DB_NAME: splittoes
    COGNITO_USER_POOL_ID: ${ssm:/splittoes/cognito-pool-id}
    COGNITO_CLIENT_ID: ${ssm:/splittoes/cognito-client-id}
    S3_BUCKET_NAME: splittoes-avatars
    SES_FROM_EMAIL: noreply@splittoes.com
    FIREBASE_SERVICE_ACCOUNT_JSON: ${ssm:/splittoes/firebase-sa}
    FRONTEND_URL: https://your-cloudfront-domain.com
  iam:
    role:
      statements:
        - Effect: Allow
          Action: [s3:PutObject, s3:GetObject]
          Resource: arn:aws:s3:::splittoes-avatars/*
        - Effect: Allow
          Action: [ses:SendEmail]
          Resource: '*'

functions:
  getMe:
    handler: dist/handlers/users.getMe
    events:
      - http:
          path: users/me
          method: get
          cors: true
          authorizer:
            type: COGNITO_USER_POOLS
            authorizerId: !Ref ApiGatewayAuthorizer

  updateProfile:
    handler: dist/handlers/users.updateProfile
    events:
      - http: { path: users/me, method: put, cors: true }

  listGroups:
    handler: dist/handlers/groups.listGroups
    events:
      - http: { path: groups, method: get, cors: true }

  createGroup:
    handler: dist/handlers/groups.createGroup
    events:
      - http: { path: groups, method: post, cors: true }

  addMember:
    handler: dist/handlers/groups.addMember
    events:
      - http: { path: groups/{id}/members, method: post, cors: true }

  createExpense:
    handler: dist/handlers/expenses.createExpense
    events:
      - http: { path: groups/{id}/expenses, method: post, cors: true }

  getBalances:
    handler: dist/handlers/balances.getBalances
    events:
      - http: { path: groups/{id}/balances, method: get, cors: true }

  pollNotifications:
    handler: dist/handlers/polling.pollNotifications
    events:
      - http: { path: notifications/poll, method: get, cors: true }

resources:
  Resources:
    ApiGatewayAuthorizer:
      Type: AWS::ApiGateway::Authorizer
      Properties:
        Name: CognitoAuthorizer
        RestApiId: !Ref ApiGatewayRestApi
        Type: COGNITO_USER_POOLS
        IdentitySource: method.request.header.Authorization
        ProviderARNs:
          - arn:aws:cognito-idp:us-east-1:ACCOUNT_ID:userpool/POOL_ID

plugins:
  - serverless-offline   # for local dev
```

```bash
# Deploy
npm run build           # compile TypeScript
npx serverless deploy   # deploy to AWS
```

### Step 5: Configure SES

```bash
# Verify email identity
aws ses verify-email-identity --email-address noreply@splittoes.com

# Or verify domain (recommended for production)
aws ses verify-domain-identity --domain splittoes.com
# Add the TXT record to your DNS

# Request production access (exit sandbox)
# AWS Console → SES → Account dashboard → Request production access
```

### Step 6: Configure FCM

1. Firebase Console → Project Settings → Cloud Messaging
2. Enable Cloud Messaging API (V1)
3. Generate Web Push certificate → copy VAPID key
4. Download service account JSON → store in AWS SSM Parameter Store

---

## 7. Cost Estimation (10,000 users)

| Service | Usage Estimate | Monthly Cost |
|---------|---------------|--------------|
| **S3** (frontend) | 50MB storage, 100K requests | **$0.05** |
| **CloudFront** | 50GB transfer | **$4.25** |
| **API Gateway** | 1M requests | **$3.50** |
| **Lambda** | 1M invocations, 256MB, 200ms avg | **$0.00** (free tier) |
| **Cognito** | 10K MAUs | **$0.00** (first 50K free) |
| **MongoDB Atlas** | M0 free / M2 shared | **$0–9.00** |
| **SES** | 50K emails/mo | **$5.00** |
| **FCM** | Unlimited | **$0.00** |
| **S3** (avatars) | 1GB, 10K PUTs | **$0.05** |
| **CloudWatch** | Basic logs | **$0.00** (free tier) |
| | | |
| **TOTAL** | | **$5–22/month** |

### Cost Optimization Tips
- Use Lambda ARM64 (Graviton) for 20% cost reduction
- Enable API Gateway caching for read-heavy endpoints ($0.02/hr for 0.5GB)
- Use MongoDB Atlas M0 as long as possible (512MB free)
- Set CloudWatch log retention to 7 days
- Use S3 Intelligent-Tiering for avatars

---

## 8. Multi-User Synchronization (Core Feature)

> **Goal**: When User A adds User B to a group/expense by email, the data automatically
> appears in User B's app — without WebSockets, using polling + push notifications.

### Sync Architecture Diagram

```
 User A (browser)                     User B (browser)
      │                                     │
      │  POST /groups/{id}/members          │
      │  { email: "userB@email.com" }       │
      │──────────────────┐                  │
      │                  ▼                  │
      │         ┌──────────────┐            │
      │         │ API Gateway  │            │
      │         └──────┬───────┘            │
      │                ▼                    │
      │         ┌──────────────┐            │
      │         │   Lambda     │            │
      │         │  addMember() │            │
      │         └──┬───┬───┬───┘            │
      │            │   │   │                │
      │   ┌────────┘   │   └────────┐       │
      │   ▼            ▼            ▼       │
      │ MongoDB     FCM Push     SES Email  │
      │ (write)   (notify B)   (if B not    │
      │                         registered) │
      │                │                    │
      │                ▼                    │
      │         Push Notification ──────────►│ "You were added to Trip Group!"
      │                                     │
      │                              ┌──────┤ Polling (every 30s)
      │                              │      │ GET /notifications/poll?since=...
      │                              ▼      │
      │                           MongoDB   │
      │                           (read)    │
      │                              │      │
      │                              └──────►│ UI updates with new group data
```

### How Multi-User Sync Works (Step by Step)

#### Flow 1: Add Existing User to Group
```
1. User A clicks "Add Member" → enters userB@email.com
2. Frontend: POST /groups/{groupId}/members { email: "userB@email.com" }
3. Lambda checks MongoDB: does this email exist in `users` collection?
4. YES → User exists:
   a. Add userB to group.members[] in MongoDB
   b. Create notification in `notifications` collection for userB
   c. Send FCM push to userB's registered devices
   d. Return { status: "added" } to User A
5. User B's app:
   a. Receives push notification → shows toast "Added to Trip Group"
   b. Next polling cycle (≤30s) → GET /notifications/poll
   c. Fetches updated group list → GET /groups
   d. UI re-renders with the new group visible
```

#### Flow 2: Invite Non-Registered User
```
1. User A enters unknown@email.com
2. Lambda checks MongoDB: email NOT found
3. Lambda:
   a. Creates record in `invites` collection { email, groupId, status: "pending" }
   b. Sends invite email via SES with signup link
   c. Return { status: "invited" } to User A
4. Unknown user receives email → clicks "Join Now"
5. Signs up via Cognito → Lambda post-signup hook:
   a. Creates user in MongoDB `users` collection
   b. Checks `invites` collection for pending invites with this email
   c. Auto-adds user to the group
   d. Marks invite as "accepted"
6. New user sees the group immediately on first login
```

#### Flow 3: New Expense Syncs to All Members
```
1. User A creates expense in "Trip Group"
2. POST /groups/{groupId}/expenses { description, amount, paidBy, splits }
3. Lambda:
   a. Validates split amounts = total
   b. Inserts expense in MongoDB
   c. For each group member (except creator):
      - Creates notification in `notifications` collection
      - Sends FCM push notification
4. All other group members:
   a. Push notification: "Alice added 'Dinner' — $85.00"
   b. Polling picks up new notification → triggers data refresh
   c. GET /groups/{id}/expenses → updated expense list
   d. GET /groups/{id}/balances → recalculated balances
   e. UI re-renders everywhere
```

### Frontend Sync Implementation

#### Sync-Aware API Service (`src/services/api.ts`)
```typescript
// When AWS backend is connected, these functions replace localStorage mocks:

// Fetch all groups the current user belongs to (including shared ones)
// GET /groups → returns groups where current user is a member
export async function fetchGroups(token: string) {
  const res = await fetch(`${API_BASE_URL}/groups`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  return res.json(); // All groups this user belongs to
}

// Add member by email — triggers sync on their end
// POST /groups/{id}/members { email }
export async function addMemberByEmail(groupId: string, email: string, token: string) {
  const res = await fetch(`${API_BASE_URL}/groups/${groupId}/members`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({ email }),
  });
  return res.json(); // { status: "added" } or { status: "invited" }
}

// Poll for new notifications since last check
// GET /notifications/poll?since=ISO_DATE
export async function pollNotifications(since: string, token: string) {
  const res = await fetch(
    `${API_BASE_URL}/notifications/poll?since=${encodeURIComponent(since)}`,
    { headers: { Authorization: `Bearer ${token}` } }
  );
  return res.json(); // { notifications: [...], timestamp: ISO }
}
```

#### Polling + Auto-Refresh Hook
```typescript
// src/hooks/useSyncPolling.ts
// This hook polls for notifications and refreshes data when changes are detected

import { useEffect, useRef, useCallback, useState } from 'react';

export function useSyncPolling(
  onNewNotifications: (notifications: any[]) => void,
  token: string | null,
  intervalMs = 30000
) {
  const [lastPoll, setLastPoll] = useState(new Date().toISOString());
  const savedCallback = useRef(onNewNotifications);
  savedCallback.current = onNewNotifications;

  const poll = useCallback(async () => {
    if (!token) return;
    try {
      const res = await fetch(
        `${API_BASE_URL}/notifications/poll?since=${encodeURIComponent(lastPoll)}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      const data = await res.json();
      if (data.notifications?.length > 0) {
        savedCallback.current(data.notifications);
        // Trigger data refresh — re-fetch groups, expenses, balances
      }
      setLastPoll(data.timestamp);
    } catch (err) {
      console.error('Polling failed:', err);
    }
  }, [token, lastPoll]);

  useEffect(() => {
    if (!token) return;
    poll(); // Initial
    const id = setInterval(poll, intervalMs);
    return () => clearInterval(id);
  }, [poll, intervalMs, token]);
}
```

#### Data Refresh Strategy
```typescript
// In your main app hook (useSplittoes.ts), when backend is connected:

// 1. On mount: fetch groups from MongoDB (not localStorage)
// 2. Polling detects new notification → based on type:
//    - "new_group"   → re-fetch GET /groups
//    - "new_expense" → re-fetch GET /groups/{id}/expenses
//    - "new_member"  → re-fetch GET /groups/{id} (member list)
// 3. All state comes from MongoDB — localStorage becomes just a cache

// The key principle:
// MongoDB = source of truth (shared across all users)
// localStorage = offline cache (optional, for faster initial load)
// Polling = sync mechanism (detects changes made by other users)
// Push = instant alert (tells user something changed before polling)
```

### Cognito Post-Signup Trigger (Auto-Accept Invites)
```typescript
// Lambda: cognito-post-confirmation-trigger
// This runs automatically after a new user confirms their email

export const handler = async (event: any) => {
  const db = await getDb();
  const { email, sub, name } = event.request.userAttributes;

  // Create user in MongoDB
  const user = await db.collection('users').insertOne({
    cognitoSub: sub,
    email,
    name: name || email.split('@')[0],
    fcmTokens: [],
    createdAt: new Date(),
    updatedAt: new Date(),
  });

  // Auto-accept pending invites
  const pendingInvites = await db.collection('invites')
    .find({ email, status: 'pending' })
    .toArray();

  for (const invite of pendingInvites) {
    // Add to group
    await db.collection('groups').updateOne(
      { _id: invite.groupId },
      {
        $addToSet: {
          members: { userId: user.insertedId, role: 'member', joinedAt: new Date() }
        }
      }
    );
    // Mark invite accepted
    await db.collection('invites').updateOne(
      { _id: invite._id },
      { $set: { status: 'accepted' } }
    );
  }

  return event; // Must return event for Cognito
};
```

---

## Quick Start Checklist

- [ ] Create AWS account
- [ ] Setup MongoDB Atlas (M0 free)
- [ ] Create Cognito User Pool + App Client
- [ ] Add Cognito Post-Confirmation trigger (auto-accept invites)
- [ ] Create S3 buckets (frontend + avatars)
- [ ] Setup Firebase project + FCM
- [ ] Verify SES email/domain
- [ ] Install Serverless Framework: `npm i -g serverless`
- [ ] Create backend project with handlers
- [ ] Deploy: `serverless deploy`
- [ ] Build React: `npm run build`
- [ ] Upload to S3: `aws s3 sync dist/ s3://bucket`
- [ ] Create CloudFront distribution
- [ ] Update `API_BASE_URL` in React app
- [ ] Test multi-user sync: add a member by email and verify it appears on their app
- [ ] Test end-to-end!
