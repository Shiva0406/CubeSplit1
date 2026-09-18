# Splittoes — Deployment Guide

## 1. AWS Amplify Backend Setup

### Prerequisites
- AWS account with Amplify CLI installed (`npm install -g @aws-amplify/cli`)
- Node.js 18+

### Initialize Amplify
```bash
# In your project root
amplify init

# Follow the prompts:
# - Project name: splittoes
# - Environment: dev
# - Default editor: VS Code
# - App type: javascript
# - Framework: react
# - Source: src
# - Build command: npm run build
# - Output: dist
```

### Add Auth (Cognito)
```bash
amplify add auth

# Choose:
# - Default configuration with Social Provider
# - Sign in with: Email
# - Add Google OAuth (optional)
```

### Add API (AppSync GraphQL)
```bash
amplify add api

# Choose:
# - GraphQL
# - Auth mode: Amazon Cognito User Pool
# - Edit schema: Yes
```

**GraphQL Schema** (`amplify/backend/api/splittoes/schema.graphql`):
```graphql
type Group @model @auth(rules: [{ allow: owner }, { allow: groups, groups: ["members"] }]) {
  id: ID!
  name: String!
  members: [Member] @hasMany
  bills: [Bill] @hasMany
}

type Member @model @auth(rules: [{ allow: owner }, { allow: groups, groups: ["members"] }]) {
  id: ID!
  name: String!
  email: String!
  groupID: ID! @index(name: "byGroup")
  group: Group @belongsTo
}

type Bill @model @auth(rules: [{ allow: owner }, { allow: groups, groups: ["members"] }]) {
  id: ID!
  amount: Float!
  desc: String!
  date: String!
  paidBy: String!
  shares: AWSJSON!
  groupID: ID! @index(name: "byGroup")
  group: Group @belongsTo
}
```

### Add Storage (S3)
```bash
amplify add storage

# Choose:
# - Content (Images, audio, video, etc.)
# - Auth users only: create/update, read
```

### Push to AWS
```bash
amplify push
```

This generates `src/aws-exports.js`. Then update `src/config/amplify.ts` to import it:
```typescript
import awsExports from '../aws-exports';
export const amplifyConfig = awsExports;
```

---

## 2. Configure the App

Update `src/main.tsx`:
```typescript
import { Amplify } from 'aws-amplify';
import { amplifyConfig } from './config/amplify';
Amplify.configure(amplifyConfig);
```

Uncomment the Amplify service functions in:
- `src/services/amplify-auth.ts`
- `src/services/amplify-api.ts`
- `src/services/amplify-storage.ts`

---

## 3. Amplify Hosting (CI/CD)

### Option A: Amplify Console (Recommended)
```bash
amplify add hosting
# Choose: Amplify Console (Managed hosting)
amplify publish
```

### Option B: Connect via GitHub
1. Go to **AWS Amplify Console** → **New App** → **Host web app**
2. Connect your GitHub repo
3. Amplify auto-detects the build settings:
   ```yaml
   version: 1
   frontend:
     phases:
       preBuild:
         commands:
           - npm ci
       build:
         commands:
           - npm run build
     artifacts:
       baseDirectory: dist
       files:
         - '**/*'
     cache:
       paths:
         - node_modules/**/*
   ```

---

## 4. Capacitor (Native Mobile)

### Build for Android/iOS
```bash
# Export from Lovable to GitHub, then clone locally
git pull

# Install dependencies
npm install

# Add platforms
npx cap add android
npx cap add ios

# Build and sync
npm run build
npx cap sync

# Run on device/emulator
npx cap run android   # Requires Android Studio
npx cap run ios       # Requires Xcode (macOS only)
```

### For production builds:
- **Android**: Open in Android Studio → Build → Generate Signed Bundle
- **iOS**: Open in Xcode → Product → Archive → Distribute

---

## 5. PWA (Installable Web App)

The app is already configured as a PWA. Users can:
- **Android**: Chrome → Menu → "Add to Home Screen"
- **iOS**: Safari → Share → "Add to Home Screen"

The service worker caches assets for offline support automatically.

---

## Environment Variables

For Amplify Hosting, set these in the Amplify Console:
| Variable | Description |
|----------|-------------|
| `VITE_AWS_REGION` | AWS region (e.g., `us-east-1`) |
| `VITE_COGNITO_POOL_ID` | Cognito User Pool ID |
| `VITE_COGNITO_CLIENT_ID` | Cognito App Client ID |

---

## Security Best Practices
- Enable MFA in Cognito
- Use least-privilege IAM roles
- Enable WAF on AppSync
- Enable CloudWatch logging
- Use environment-specific Amplify backends (`amplify env add prod`)
