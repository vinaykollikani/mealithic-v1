# PROJECT: Mealithic - AI-Assisted Medical Nutrition Planning System

## 1. PROJECT STRUCTURE

```
/Users/vinay/Vinay/Mealithic/
├── frontend/                          # Next.js 16 React Application
│   ├── src/
│   │   ├── app/
│   │   │   ├── layout.tsx
│   │   │   ├── page.tsx
│   │   │   ├── globals.css
│   │   │   ├── login/page.tsx
│   │   │   ├── signup/page.tsx
│   │   │   ├── onboarding/page.tsx
│   │   │   ├── dashboard/page.tsx
│   │   │   ├── generate/page.tsx
│   │   │   ├── meal-plan/page.tsx
│   │   │   ├── admin/page.tsx
│   │   │   ├── temporary-conditions/page.tsx
│   │   │   ├── settings/page.tsx
│   │   │   ├── chatbot/page.tsx
│   │   │   ├── insights/page.tsx
│   │   │   ├── recipes/page.tsx
│   │   │   └── test/page.tsx
│   │   ├── components/
│   │   │   ├── Sidebar.tsx
│   │   │   ├── AuthGuard.tsx
│   │   │   ├── EmptyState.tsx
│   │   │   ├── InsightsDashboard.tsx
│   │   │   └── ui/ (Radix UI components)
│   │   ├── context/
│   │   │   └── UserContext.tsx
│   │   ├── services/
│   │   │   └── api.ts
│   │   └── lib/
│   │       ├── supabase.ts
│   │       ├── auth.ts
│   │       └── utils.ts
│   ├── package.json
│   ├── tsconfig.json
│   ├── next.config.ts
│   └── eslint.config.mjs
│
├── backend/                           # Node.js Express API
│   ├── src/
│   │   ├── app.js
│   │   ├── config/
│   │   │   └── supabase.js
│   │   ├── middleware/
│   │   │   ├── authMiddleware.js
│   │   │   ├── adminMiddleware.js
│   │   │   └── rateLimiter.js
│   │   ├── routes/
│   │   │   ├── authRoutes.js
│   │   │   ├── onboardingRoutes.js
│   │   │   ├── mealRoutes.js
│   │   │   ├── swapRoutes.js
│   │   │   ├── recipeRoutes.js
│   │   │   ├── chatbotRoutes.js
│   │   │   ├── mlRoutes.js
│   │   │   ├── adminRoutes.js
│   │   │   ├── temporaryRoutes.js
│   │   │   ├── userRoutes.js
│   │   │   └── nutritionRoutes.js
│   │   ├── controllers/
│   │   │   ├── mealController.js
│   │   │   ├── MealPlanController.js
│   │   │   └── userController.js
│   │   ├── services/
│   │   │   ├── ruleEngineService.js
│   │   │   ├── mealEngine.js
│   │   │   ├── mealOrchestrator.js
│   │   │   ├── mealCompositionEngine.js
│   │   │   ├── mealValidator.js
│   │   │   ├── recipeService.js
│   │   │   ├── aiChatService.js
│   │   │   ├── mealInsightService.js
│   │   │   ├── cacheService.js
│   │   │   ├── asyncProcessor.js
│   │   │   ├── portionAdjuster.js
│   │   │   ├── conditionPrioritizationService.js
│   │   │   ├── userSettingsService.js
│   │   │   ├── nutritionDataService.js
│   │   │   ├── mealDiversityManager.js
│   │   │   ├── smartCorrection.js
│   │   │   ├── aiMealService.js
│   │   │   ├── temporaryConditionHandler.js
│   │   │   └── fallbackSystem.js
│   │   └── utils/
│   │       ├── errorHandler.js
│   │       ├── cache.js
│   │       └── apiLimiter.js
│   └── package.json
│
├── database/                          # Database Schema
│   ├── schema.md
│   └── supabaseData.md
│
├── ml-service/                        # FastAPI ML Microservice
│   ├── app/
│   │   └── main.py
│   ├── training/
│   │   └── train_model.py
│   ├── models/
│   ├── data/
│   ├── requirements.txt
│   ├── generate_foods.py
│   └── foods_500.csv
│
├── docs/                              # Documentation
│   ├── Ch01-Introduction.md
│   ├── Ch02-SystemArchitecture.md
│   ├── Ch03-TechnologyStack.md
│   ├── Ch04-DatabaseDesign.md
│   ├── Ch05-BackendSystem.md
│   ├── Ch06-OnboardingSystem.md
│   ├── Ch07-RuleEngine.md
│   ├── Ch08-AIComponents.md
│   ├── Ch09-MachineLearning.md
│   ├── Ch10-SystemWorkflow.md
│   ├── Ch11-UIProductSpec.md
│   └── Ch12-Implementation.md
│
├── scripts/
│   └── fix_string.js
│
├── package.json
├── readme.md
├── architecture.md
└── TODO.md
```

---

## 2. FRONTEND CODE

### File: /frontend/src/app/layout.tsx

```tsx
import type { Metadata } from "next";
import { Geist, Geist_Mono, Poppins } from "next/font/google";
import "./globals.css";
import { UserProvider } from "@/context/UserContext";

const geistSans = Geist({ variable: "--font-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });
const poppins   = Poppins({
  variable: "--font-poppins",
  subsets: ["latin"],
  weight:  ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title:       "Mealithic — AI Nutrition Plans",
  description: "Personalized clinical diet plans powered by AI",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className={`${geistSans.variable} ${geistMono.variable} ${poppins.variable} antialiased`}>
        <UserProvider>
          {children}
        </UserProvider>
      </body>
    </html>
  );
}
```

### File: /frontend/src/lib/supabase.ts

```typescript
import { createClient } from '@supabase/supabase-js';

const supabaseUrl  = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseAnon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

if (!supabaseUrl || !supabaseAnon) {
  throw new Error('Missing Supabase environment variables. Check .env.local');
}

export const supabase = createClient(supabaseUrl, supabaseAnon, {
  auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
});
```

### File: /frontend/src/lib/auth.ts

```typescript
import { supabase } from '@/lib/supabase';

export async function signUp(email: string, password: string, fullName: string) {
  const { data, error } = await supabase.auth.signUp({
    email, password, options: { data: { full_name: fullName } }
  });
  if (error) throw new Error(error.message);
  return data;
}

export async function signIn(email: string, password: string) {
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) throw new Error(error.message);
  return data;
}

export async function signOut() {
  const { error } = await supabase.auth.signOut();
  if (error) throw new Error(error.message);
}

export async function getSession() {
  const { data: { session } } = await supabase.auth.getSession();
  return session;
}

export async function getCurrentUser() {
  const { data: { user } } = await supabase.auth.getUser();
  return user;
}
```

### File: /frontend/src/services/api.ts

```typescript
import axios from "axios";
import { supabase } from "@/lib/supabase";

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5001";

const api = axios.create({
  baseURL: `${API_URL}/api`,
  headers: {
    "Content-Type": "application/json",
  },
  timeout: 20000,
});

api.interceptors.response.use(
  (res) => res,
  async (error) => {
    if (error.response?.status === 401) {
      console.warn("Unauthorized request");
      return Promise.reject(error);
    }
    return Promise.reject(error);
  }
);

api.interceptors.request.use(async (config) => {
  try {
    const { data, error } = await supabase.auth.getSession();
    if (error) {
      console.warn("Session error:", error);
      return config;
    }
    const token = data.session?.access_token;
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  } catch (err) {
    console.warn("Auth attach failed:", err);
  }
  return config;
});

function handle(res: any) {
  return res.data?.data || res.data;
}

// MEALS
export const getMealPlan = async () => {
  const res = await api.get("/meals/plan");
  return handle(res);
};

export const getWeeklyPlan = async () => {
  const res = await api.get("/meals/weekly");
  return handle(res);
};

export const getLoggedMeals = async () => {
  const res = await api.get("/meals/logged");
  return handle(res);
};

export const logMeal = async (meal_id: number) => {
  const res = await api.post("/meals/log", { meal_id });
  return handle(res);
};

// SWAPS
export const getSwapOptions = async (meal_id: number, meal_type: string) => {
  const res = await api.post("/swap/meal", { meal_id, meal_type });
  return handle(res);
};

export const confirmSwap = async (item_id: number, new_meal_id: number) => {
  const res = await api.post("/swap/confirm", { item_id, new_meal_id });
  return handle(res);
};

// USER
let profileCache: any = null;

export const getUserProfile = async () => {
  if (profileCache) return profileCache;
  const res = await api.get("/user/profile");
  const data = handle(res);
  profileCache = data;
  return data;
};

// ONBOARDING & PROFILE UPDATES
export const saveProfile = async (data: any) => {
  const res = await api.post("/onboarding/profile", data);
  profileCache = null;
  return handle(res);
};

export const savePreferences = async (data: any) => {
  const res = await api.post("/onboarding/preferences", data);
  profileCache = null;
  return handle(res);
};

export const saveConditions = async (data: any) => {
  const res = await api.post("/onboarding/conditions", data);
  profileCache = null;
  return handle(res);
};

export const completeOnboard = async () => {
  const res = await api.post("/onboarding/complete");
  profileCache = null;
  return handle(res);
};

export const generateMealPlanFromOnboarding = async () => {
  const res = await api.get("/meals/plan");
  return handle(res);
};

// NUTRITION
export const getNutritionExplanation = async () => {
  const res = await api.get("/nutrition/explanation");
  return handle(res);
};

// RECIPE
export const generateRecipe = async (meal_id: number) => {
  const res = await api.post("/recipes/generate", { meal_id });
  return handle(res);
};

export default api;
```

### File: /frontend/src/context/UserContext.tsx

```typescript
"use client";

import React, {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
} from "react";
import { getUserProfile } from "@/services/api";
import { supabase } from "@/lib/supabase";

export interface UserProfile {
  id: string;
  full_name: string;
  email: string;
  age: number;
  gender: string;
  height_cm: number;
  weight_kg: number;
  bmi: number;
  goal: string;
  activity_level: string;
  diet_style: string;
  cuisine: string;
  calorie_target: number;
  meal_frequency: number;
  onboarding_done: boolean;
  is_admin: boolean;
  conditions: Array<{
    id: number;
    name: string;
    severity: string;
    category: string;
  }>;
}

interface UserContextType {
  profile: UserProfile | null;
  loading: boolean;
  error: string | null;
  refreshProfile: () => Promise<void>;
}

const UserContext = createContext<UserContextType>({
  profile: null,
  loading: true,
  error: null,
  refreshProfile: async () => {},
});

export function UserProvider({ children }: { children: React.ReactNode }) {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isFetching, setIsFetching] = useState(false);
  const [initialized, setInitialized] = useState(false);

  const fetchProfile = useCallback(async () => {
    if (isFetching) return;

    setIsFetching(true);

    try {
      const { data: { session } } = await supabase.auth.getSession();

      if (!session) {
        setLoading(false);
        setIsFetching(false);
        return;
      }

      setLoading(true);
      setError(null);

      const res = await getUserProfile();
      const profileData = res.data?.data || res.data;

      setProfile(profileData);

    } catch (err: any) {
      const status = err?.response?.status;
      if (status === 404) {
        setProfile(null);
      } else if (status !== 401) {
        setError(err?.response?.data?.error || 'Failed to load profile');
        setProfile(null);
      }
    } finally {
      setLoading(false);
      setIsFetching(false);
    }
  }, [isFetching]);

  useEffect(() => {
    if (initialized) return;

    fetchProfile();
    setInitialized(true);

    let timeout: any;

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "SIGNED_IN") {
        clearTimeout(timeout);
        timeout = setTimeout(() => {
          fetchProfile();
        }, 500);
      }

      if (event === "SIGNED_OUT") {
        setProfile(null);
        setLoading(false);
      }
    });

    return () => {
      subscription.unsubscribe();
      clearTimeout(timeout);
    };
  }, [fetchProfile, initialized]);

  return (
    <UserContext.Provider
      value={{ profile, loading, error, refreshProfile: fetchProfile }}
    >
      {children}
    </UserContext.Provider>
  );
}

export const useUser = () => useContext(UserContext);
```

### File: /frontend/tsconfig.json

```json
{
  "compilerOptions": {
    "target": "ES2017",
    "lib": ["dom", "dom.iterable", "esnext"],
    "allowJs": true,
    "skipLibCheck": true,
    "strict": true,
    "noEmit": true,
    "esModuleInterop": true,
    "module": "esnext",
    "moduleResolution": "bundler",
    "resolveJsonModule": true,
    "isolatedModules": true,
    "jsx": "react-jsx",
    "incremental": true,
    "plugins": [
      {
        "name": "next"
      }
    ],
    "paths": {
      "@/*": ["./src/*", "./*"]
    }
  },
  "include": [
    "next-env.d.ts",
    "**/*.ts",
    "**/*.tsx",
    ".next/types/**/*.ts",
    ".next/dev/types/**/*.ts",
    "**/*.mts"
  ],
  "exclude": ["node_modules"]
}
```

### File: /frontend/next.config.ts

```typescript
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
};

export default nextConfig;
```

### File: /frontend/package.json

```json
{
  "name": "frontend",
  "version": "0.1.0",
  "private": true,
  "scripts": {
    "dev": "next dev",
    "build": "next build",
    "start": "next start",
    "lint": "eslint"
  },
  "dependencies": {
    "@radix-ui/react-dialog": "^1.1.15",
    "@radix-ui/react-progress": "^1.1.8",
    "@radix-ui/react-tabs": "^1.1.13",
    "@supabase/supabase-js": "^2.103.2",
    "axios": "^1.15.0",
    "class-variance-authority": "^0.7.1",
    "clsx": "^2.1.1",
    "lucide-react": "^1.8.0",
    "next": "16.2.3",
    "radix-ui": "^1.4.3",
    "react": "19.2.4",
    "react-dom": "19.2.4",
    "react-markdown": "^10.1.0",
    "recharts": "^3.8.1",
    "shadcn": "^4.2.0",
    "tailwind-merge": "^3.5.0",
    "tw-animate-css": "^1.4.0"
  },
  "devDependencies": {
    "@tailwindcss/postcss": "^4",
    "@types/node": "^20",
    "@types/react": "^19",
    "@types/react-dom": "^19",
    "eslint": "^9",
    "eslint-config-next": "16.2.3",
    "tailwindcss": "^4",
    "typescript": "^5"
  }
}
```

---

## 3. BACKEND CODE

### File: /backend/src/app.js

```javascript
const express        = require('express');
const cors           = require('cors');
require('dotenv').config();

const authRoutes       = require('./routes/authRoutes');
const onboardingRoutes = require('./routes/onboardingRoutes');
const mealRoutes       = require('./routes/mealRoutes');
const swapRoutes       = require('./routes/swapRoutes');
const recipeRoutes     = require('./routes/recipeRoutes');
const chatbotRoutes    = require('./routes/chatbotRoutes');
const mlRoutes         = require('./routes/mlRoutes');
const adminRoutes      = require('./routes/adminRoutes');
const temporaryRoutes  = require('./routes/temporaryRoutes');
const userRoutes       = require('./routes/userRoutes');
const nutritionRoutes  = require('./routes/nutritionRoutes');

const { generalLimiter } = require('./middleware/rateLimiter');

const app = express();

const corsOptions = {
  origin: 'http://localhost:3000',
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
};

app.use(cors(corsOptions));
app.use(express.json({ limit: '10mb' }));

app.use('/api', generalLimiter);

app.use('/api/auth',       authRoutes);
app.use('/api/onboarding', onboardingRoutes);
app.use('/api/meals',      mealRoutes);
app.use('/api/swap',       swapRoutes);
app.use('/api/recipes',    recipeRoutes);
app.use('/api/chatbot',    chatbotRoutes);
app.use('/api/ml',         mlRoutes);
app.use('/api/admin',      adminRoutes);
app.use('/api/temporary',  temporaryRoutes);
app.use('/api/user',       userRoutes);
app.use('/api/nutrition',  nutritionRoutes);

app.get('/health', (req, res) => res.json({
  status: 'ok', service: 'mealithic-backend',
  timestamp: new Date().toISOString(), environment: process.env.NODE_ENV,
}));

app.use((req, res) => res.status(404).json({ error: `Route ${req.method} ${req.path} not found` }));
app.use((err, req, res, next) => {
  console.error('Unhandled error:', err);
  res.status(500).json({ error: 'Internal server error', message: err.message });
});

const PORT = process.env.PORT || 5001;
app.listen(PORT, () => {
  console.log(`\n🚀 Mealithic backend running on port ${PORT}`);
  console.log(`   Health check: http://localhost:${PORT}/health\n`);
});

module.exports = app;
```

### File: /backend/src/config/supabase.js

```javascript
const { createClient } = require("@supabase/supabase-js");

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

module.exports = supabase;
```

### File: /backend/src/middleware/authMiddleware.js

```javascript
const { createClient } = require('@supabase/supabase-js');

const supabaseVerify = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_ANON_KEY
);

const protect = async (req, res, next) => {
  const authHeader = req.headers['authorization'];
  if (!authHeader) {
    return res.status(401).json({ error: 'Authorization header missing' });
  }

  const parts = authHeader.split(' ');
  if (parts.length !== 2 || parts[0] !== 'Bearer') {
    return res.status(401).json({ error: 'Format: Bearer <token>' });
  }

  const { data: { user }, error } = await supabaseVerify.auth.getUser(parts[1]);

  if (error || !user) {
    return res.status(401).json({ error: 'Invalid or expired token. Please log in again.' });
  }

  req.user = user;
  next();
};

module.exports = { protect };
```

### File: /backend/src/middleware/adminMiddleware.js

```javascript
const supabase = require('../config/supabase');

const isAdmin = async (req, res, next) => {
  try {
    const { data: profile, error } = await supabase
      .from('user_profiles')
      .select('is_admin')
      .eq('id', req.user.id)
      .single();

    if (error || !profile) {
      return res.status(403).json({ error: 'Access denied: profile not found' });
    }

    if (!profile.is_admin) {
      return res.status(403).json({ error: 'Access denied: admin privileges required' });
    }

    next();
  } catch (err) {
    console.error('[isAdmin] Error:', err);
    return res.status(500).json({ error: 'Authorization check failed' });
  }
};

module.exports = { isAdmin };
```

### File: /backend/src/middleware/rateLimiter.js

```javascript
const rateLimit = require('express-rate-limit');

const isDev = process.env.NODE_ENV !== 'production';

const generalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: isDev ? 300 : 100,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many requests, please try again later.' },
  keyGenerator: (req) => req.user?.id || req.ip,
  validate: { 
    xForwardedForHeader: false,
    keyGeneratorIpFallback: false
  },
});

const aiLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 100,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'AI request limit reached. Please wait a minute before trying again.' },
  keyGenerator: (req) => req.user?.id || req.ip,
  skip: (req) => !req.user?.id,
  validate: { 
    xForwardedForHeader: false,
    keyGeneratorIpFallback: false
  },
});

const mealGenLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: isDev ? 100 : 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Meal plan generation limit reached. Please wait before generating again.' },
  keyGenerator: (req) => req.user?.id || req.ip,
  skip: (req) => isDev || !req.user?.id,
  validate: { 
    xForwardedForHeader: false,
    keyGeneratorIpFallback: false
  },
});

module.exports = { generalLimiter, aiLimiter, mealGenLimiter };
```

### File: /backend/src/routes/authRoutes.js

```javascript
const express    = require('express');
const router     = express.Router();
const { protect } = require('../middleware/authMiddleware');

router.get('/me', protect, (req, res) => {
  res.json({ user_id: req.user.id, email: req.user.email, created: req.user.created_at });
});

module.exports = router;
```

### File: /backend/src/routes/onboardingRoutes.js

```javascript
const express    = require('express');
const router     = express.Router();
const { protect } = require('../middleware/authMiddleware');
const { supabase } = require('../config/supabase');
const { recalculateAfterSettingsChange } = require('../services/userSettingsService');

const GOAL_MAP = {
  'lose weight':      'weight_loss',
  'maintain weight':  'maintain',
  'gain muscle':      'muscle_gain',
  'improve health':   'maintain',
  'manage condition': 'maintain',
};

function normaliseGoalForDB(rawGoal) {
  return GOAL_MAP[(rawGoal || '').toLowerCase()] || 'maintain';
}

router.post('/profile', protect, async (req, res) => {
  const userId = req.user.id;
  const {
    full_name, age, gender, height_cm, weight_kg, activity_level, goal,
    calorie_target, recipe_detail, chatbot_style,
    meal_reminders, water_reminders, weekly_report,
  } = req.body;

  const profileData = { id: userId, updated_at: new Date().toISOString() };

  if (age)            profileData.age           = parseInt(age);
  if (gender)         profileData.gender        = gender.toLowerCase();
  if (height_cm)      profileData.height_cm     = parseFloat(height_cm);
  if (weight_kg)      profileData.weight_kg     = parseFloat(weight_kg);
  if (activity_level) profileData.activity_level = activity_level.toLowerCase();
  if (goal)           profileData.goal          = normaliseGoalForDB(goal);
  if (full_name)      profileData.full_name     = full_name;
  if (calorie_target !== undefined) profileData.calorie_target = parseInt(calorie_target);
  if (recipe_detail)  profileData.recipe_detail = recipe_detail;
  if (chatbot_style)  profileData.chatbot_style = chatbot_style;
  if (meal_reminders  !== undefined) profileData.meal_reminders  = !!meal_reminders;
  if (water_reminders !== undefined) profileData.water_reminders = !!water_reminders;
  if (weekly_report   !== undefined) profileData.weekly_report   = !!weekly_report;

  if (height_cm && weight_kg) {
    const heightM = parseFloat(height_cm) / 100;
    profileData.bmi = parseFloat((parseFloat(weight_kg) / (heightM * heightM)).toFixed(1));
  }

  const { error } = await supabase.from('user_profiles').upsert(profileData);
  if (error) return res.status(500).json({ error: error.message });

  recalculateAfterSettingsChange(userId);

  res.json({ success: true, message: 'Profile updated', bmi: profileData.bmi });
});

router.post('/preferences', protect, async (req, res) => {
  const { diet_style, cuisine, meal_frequency } = req.body;
  const { error } = await supabase.from('user_profiles').update({
    diet_style:     (diet_style || '').toLowerCase(),
    cuisine,
    meal_frequency: parseInt(meal_frequency) || 3,
    updated_at:     new Date().toISOString(),
  }).eq('id', req.user.id);
  if (error) return res.status(500).json({ error: error.message });

  recalculateAfterSettingsChange(req.user.id);

  res.json({ success: true, message: 'Preferences saved' });
});

router.post('/conditions', protect, async (req, res) => {
  const { conditions } = req.body;
  await supabase.from('user_conditions').delete().eq('user_id', req.user.id);

  if (conditions && conditions.length > 0) {
    const normalised = conditions.map(c =>
      typeof c === 'string'
        ? { name: c, severity: 'moderate' }
        : { name: c.name, severity: c.severity || 'moderate' }
    );

    const names = normalised.map(c => c.name);
    const { data: condRows, error: lookupErr } = await supabase
      .from('conditions').select('condition_id, name').in('name', names);
    if (lookupErr) return res.status(500).json({ error: lookupErr.message });

    const nameToId = {};
    (condRows || []).forEach(r => { nameToId[r.name] = r.condition_id; });

    const rows = normalised
      .filter(c => nameToId[c.name])
      .map(c => ({ user_id: req.user.id, condition_id: nameToId[c.name], severity: c.severity }));

    if (rows.length > 0) {
      const { error } = await supabase.from('user_conditions').insert(rows);
      if (error) return res.status(500).json({ error: error.message });
    }
  }

  recalculateAfterSettingsChange(req.user.id);

  res.json({ success: true, message: `${conditions?.length || 0} conditions saved` });
});

router.post('/complete', protect, async (req, res) => {
  const { error } = await supabase.from('user_profiles')
    .update({ onboarding_done: true, updated_at: new Date().toISOString() })
    .eq('id', req.user.id);
  if (error) return res.status(500).json({ error: error.message });
  res.json({ success: true, message: 'Onboarding complete' });
});

router.get('/conditions/list', protect, async (req, res) => {
  const { data, error } = await supabase.from('conditions').select('*');
  if (error) return res.status(500).json({ error: error.message });
  res.json(data);
});

router.get('/profile', protect, async (req, res) => {
  const userId = req.user.id;
  try {
    const { data: profile, error } = await supabase
      .from('user_profiles')
      .select('*, user_conditions(*, conditions(name, category))')
      .eq('id', userId)
      .single();

    if (error || !profile) {
      return res.status(404).json({ error: 'Profile not found. Please complete onboarding.' });
    }

    const result = {
      ...profile,
      email: req.user.email || '',
      conditions: (profile.user_conditions || []).map(uc => ({
        id:       uc.condition_id,
        name:     uc.conditions?.name     || '',
        severity: uc.severity,
        category: uc.conditions?.category || '',
      })),
    };

    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
```

### File: /backend/src/routes/mealRoutes.js

```javascript
const express = require("express");
const router = express.Router();

const { getMealPlan } = require("../controllers/MealPlanController");

router.get("/plan", getMealPlan);

router.get("/weekly", async (req, res) => {
  return res.json({
    success: true,
    data: {
      meal_plan_items: []
    }
  });
});

router.get("/logged", async (req, res) => {
  return res.json({
    success: true,
    data: []
  });
});

module.exports = router;
```

### File: /backend/src/routes/swapRoutes.js

```javascript
'use strict';

const express          = require('express');
const router           = express.Router();
const { protect }      = require('../middleware/authMiddleware');
const { supabase }     = require('../config/supabase');
const { buildConstraints } = require('../services/ruleEngineService');

router.post('/meal', protect, async (req, res) => {
  try {
    const { meal_id, meal_type } = req.body;

    const [constraints, { data: profile }] = await Promise.all([
      buildConstraints(req.user.id),
      supabase.from('user_profiles').select('diet_style, cuisine').eq('id', req.user.id).single(),
    ]);

    const dietStyle = (profile?.diet_style || 'no restriction').toLowerCase();
    const targetType = meal_type || 'lunch';

    let query = supabase
      .from('meals')
      .select('*')
      .eq('meal_type', targetType)
      .eq('diet_style', dietStyle)
      .limit(50);

    const { data: meals, error: mealsErr } = await query;
    if (mealsErr) return res.status(500).json({ error: mealsErr.message });

    const mealFactor = targetType.includes('snack') ? 0.15 : 0.33;
    const filtered = (meals || []).filter(m => {
      if (m.meal_id === parseInt(meal_id)) return false;
      if (constraints.carbs_max_g   && m.total_carbs   > constraints.carbs_max_g   * mealFactor) return false;
      if (constraints.sodium_max_mg && m.total_sodium  > constraints.sodium_max_mg * mealFactor) return false;
      if (constraints.fat_max_g     && m.total_fat     > constraints.fat_max_g     * mealFactor) return false;
      return true;
    });

    const alternatives = filtered.slice(0, 5).map(m => ({
      new_meal_id:    m.meal_id,
      name:           m.name,
      items:          Array.isArray(m.item_names)
                        ? m.item_names
                        : (m.name || '').split(' + ').map(s => s.trim()),
      total_calories: m.total_calories || 0,
      total_protein:  m.total_protein  || 0,
      total_carbs:    m.total_carbs    || 0,
      total_fat:      m.total_fat      || 0,
      cuisine:        m.cuisine || '',
    }));

    res.json(alternatives);
  } catch (err) {
    console.error('[Swap/meal]', err.message);
    res.status(500).json({ error: err.message });
  }
});

router.post('/confirm', protect, async (req, res) => {
  const { item_id, new_meal_id } = req.body;
  if (!item_id || !new_meal_id) {
    return res.status(400).json({ error: 'item_id and new_meal_id are required' });
  }

  const itemId = parseInt(item_id);
  const mealId = parseInt(new_meal_id);

  if (isNaN(itemId) || isNaN(mealId)) {
    return res.status(400).json({ error: 'Invalid ID format' });
  }

  const { data: targetMeal, error: verifyErr } = await supabase
    .from('meals').select('meal_id').eq('meal_id', mealId).single();

  if (verifyErr || !targetMeal) {
    return res.status(404).json({ error: 'Target meal not found' });
  }

  const { error: updateErr } = await supabase
    .from('meal_plan_items')
    .update({ meal_id: mealId })
    .eq('item_id', itemId);

  if (updateErr) return res.status(500).json({ error: updateErr.message });

  await supabase.from('user_meal_feedback').insert({
    user_id: req.user.id,
    meal_id: mealId,
    action:  'swapped',
  });

  res.json({ success: true, message: 'Meal swapped successfully' });
});

module.exports = router;
```

### File: /backend/src/routes/recipeRoutes.js

```javascript
const express      = require('express');
const router       = express.Router();
const { protect }  = require('../middleware/authMiddleware');
const { aiLimiter } = require('../middleware/rateLimiter');
const { generateRecipe } = require('../services/recipeService');

router.post('/generate', protect, aiLimiter, async (req, res) => {
  const { meal_id } = req.body;
  const userId = req.user?.id;

  if (!meal_id) {
    console.warn('[Recipe Route] Missing meal_id in request body');
    return res.status(400).json({ 
      error: 'meal_id is required',
      details: 'POST body must include { meal_id: number }'
    });
  }

  if (!userId) {
    console.warn('[Recipe Route] Missing user authentication');
    return res.status(401).json({ error: 'User authentication required' });
  }

  try {
    console.log(`[Recipe Route] Processing recipe request for meal_id: ${meal_id}, user_id: ${userId}`);
    const recipe = await generateRecipe(parseInt(meal_id), userId);
    
    console.log(`[Recipe Route] Successfully generated recipe for meal_id: ${meal_id}`);
    res.json(recipe);
  } catch (err) {
    console.error(`[Recipe Route Error] Failed to generate recipe for meal_id ${meal_id}:`, err.message);
    res.status(500).json({ 
      error: 'Failed to generate recipe',
      message: err.message,
      meal_id: meal_id
    });
  }
});

module.exports = router;
```

### File: /backend/src/routes/chatbotRoutes.js

```javascript
const express      = require('express');
const router       = express.Router();
const { protect }  = require('../middleware/authMiddleware');
const { aiLimiter } = require('../middleware/rateLimiter');
const { chat }     = require('../services/aiChatService');

router.post('/ask', protect, aiLimiter, async (req, res) => {
  const { question, history = [] } = req.body;
  if (!question || question.trim().length === 0)
    return res.status(400).json({ error: 'question is required' });
  if (question.length > 500)
    return res.status(400).json({ error: 'question must be under 500 characters' });

  const trimmedHistory = Array.isArray(history) ? history.slice(-10) : [];

  try {
    const result = await chat(req.user.id, question.trim(), trimmedHistory);
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
```

### File: /backend/src/routes/mlRoutes.js

```javascript
const express = require('express');
const router  = express.Router();
const { protect } = require('../middleware/authMiddleware');
const axios   = require('axios');

const ML_URL = () => process.env.ML_SERVICE_URL || 'http://localhost:8000';

router.post('/predict', protect, async (req, res) => {
  try {
    const { data } = await axios.post(`${ML_URL()}/predict-meal-score`, req.body, { timeout: 5000 });
    res.json(data);
  } catch {
    res.json({ preference_score: 0.5, source: 'fallback' });
  }
});

router.get('/health', async (req, res) => {
  try {
    const { data } = await axios.get(`${ML_URL()}/health`, { timeout: 5000 });
    res.json(data);
  } catch {
    res.json({ status: 'unavailable', model_loaded: false });
  }
});

module.exports = router;
```

### File: /backend/src/routes/adminRoutes.js

```javascript
const express      = require('express');
const router       = express.Router();
const { protect }  = require('../middleware/authMiddleware');
const { isAdmin }  = require('../middleware/adminMiddleware');
const { supabase } = require('../config/supabase');

const adminGuard = [protect, isAdmin];

router.get('/foods', adminGuard, async (req, res) => {
  const { data, error } = await supabase.from('foods').select('*').order('food_id');
  if (error) return res.status(500).json({ error: error.message });
  res.json(data);
});

router.post('/foods', adminGuard, async (req, res) => {
  const { data, error } = await supabase.from('foods').insert(req.body).select().single();
  if (error) return res.status(500).json({ error: error.message });
  res.status(201).json(data);
});

router.put('/foods/:id', adminGuard, async (req, res) => {
  const { data, error } = await supabase
    .from('foods').update(req.body).eq('food_id', req.params.id).select().single();
  if (error) return res.status(500).json({ error: error.message });
  res.json(data);
});

router.delete('/foods/:id', adminGuard, async (req, res) => {
  const { error } = await supabase.from('foods').delete().eq('food_id', req.params.id);
  if (error) return res.status(500).json({ error: error.message });
  res.json({ success: true });
});

router.get('/condition-rules', adminGuard, async (req, res) => {
  const { data, error } = await supabase
    .from('condition_rules')
    .select('*, conditions(name, category)')
    .order('condition_id');
  if (error) return res.status(500).json({ error: error.message });
  res.json(data);
});

router.put('/condition-rule/:id', adminGuard, async (req, res) => {
  const { data, error } = await supabase
    .from('condition_rules')
    .update({ rules_json: req.body.rules_json })
    .eq('rule_id', req.params.id)
    .select()
    .single();
  if (error) return res.status(500).json({ error: error.message });
  res.json(data);
});

router.get('/meal-templates', adminGuard, async (req, res) => {
  const { data, error } = await supabase
    .from('meal_templates').select('*').order('template_id');
  if (error) return res.status(500).json({ error: error.message });
  res.json(data);
});

router.post('/meal-templates', adminGuard, async (req, res) => {
  const { data, error } = await supabase
    .from('meal_templates').insert(req.body).select().single();
  if (error) return res.status(500).json({ error: error.message });
  res.status(201).json(data);
});

router.get('/stats', adminGuard, async (req, res) => {
  try {
    const [
      { count: u },
      { count: p },
      { count: f },
      { count: ml },
    ] = await Promise.all([
      supabase.from('user_profiles').select('*',   { count: 'exact', head: true }),
      supabase.from('meal_plans').select('*',      { count: 'exact', head: true }),
      supabase.from('foods').select('*',           { count: 'exact', head: true }),
      supabase.from('user_meal_logs').select('*',  { count: 'exact', head: true }),
    ]);

    const sevenDaysAgo = new Date(Date.now() - 7 * 86400000).toISOString();
    const { data: weeklyPlans } = await supabase
      .from('meal_plans')
      .select('created_at')
      .gte('created_at', sevenDaysAgo)
      .order('created_at');

    const dayMap = {};
    const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    (weeklyPlans || []).forEach(plan => {
      const d = new Date(plan.created_at);
      const label = dayNames[d.getDay()];
      dayMap[label] = (dayMap[label] || 0) + 1;
    });
    const chart_data = dayNames.map(d => ({ date: d, meals: dayMap[d] || 0 }));

    res.json({
      total_users:      u || 0,
      total_meal_plans: p || 0,
      total_foods:      f || 0,
      total_logs:       ml || 0,
      chart_data,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
```

### File: /backend/src/routes/temporaryRoutes.js

```javascript
const express     = require('express');
const router      = express.Router();
const { protect } = require('../middleware/authMiddleware');
const { supabase } = require('../config/supabase');

router.post('/activate', protect, async (req, res) => {
  const { condition_id, duration_days, confirmed } = req.body;
  if (!condition_id) return res.status(400).json({ error: 'condition_id is required' });

  let days = parseInt(duration_days);
  if (!days) {
    const { data: t } = await supabase
      .from('temporary_conditions')
      .select('duration_days')
      .eq('condition_id', parseInt(condition_id))
      .single();
    days = t?.duration_days || 3;
  }

  const { data: tempCond, error: fetchError } = await supabase
    .from('temporary_conditions')
    .select('rules_json, preferred_foods, avoid_foods')
    .eq('condition_id', parseInt(condition_id))
    .single();

  if (fetchError) return res.status(500).json({ error: fetchError.message });

  if (!confirmed) {
    return res.json({
      requires_confirmation: true,
      preview: {
        condition_id,
        duration_days: days,
        rules_applied:   tempCond?.rules_json,
        preferred_foods: tempCond?.preferred_foods,
        avoid_foods:     tempCond?.avoid_foods,
        message: 'This will temporarily override your permanent medical diet rules.',
      },
    });
  }

  const activatedAt = new Date();
  const expiresAt   = new Date(activatedAt.getTime() + days * 86400000);

  const { data, error } = await supabase
    .from('user_temporary_conditions')
    .insert({
      user_id:      req.user.id,
      condition_id: parseInt(condition_id),
      activated_at: activatedAt.toISOString(),
      expires_at:   expiresAt.toISOString(),
    })
    .select()
    .single();

  if (error) return res.status(500).json({ error: error.message });
  res.json({
    success: true,
    message: `Recovery mode activated for ${days} days`,
    expires_at: expiresAt.toISOString(),
    data,
  });
});

router.get('/active', protect, async (req, res) => {
  const now = new Date().toISOString();
  const { data, error } = await supabase
    .from('user_temporary_conditions')
    .select(`
      *,
      conditions (name, category, description),
      temporary_conditions (duration_days, rules_json, preferred_foods, avoid_foods)
    `)
    .eq('user_id', req.user.id)
    .gt('expires_at', now)
    .order('expires_at', { ascending: true });

  if (error) return res.status(500).json({ error: error.message });
  res.json(data);
});

router.delete('/deactivate/:id', protect, async (req, res) => {
  const { error } = await supabase
    .from('user_temporary_conditions')
    .delete()
    .eq('id', req.params.id)
    .eq('user_id', req.user.id);
  if (error) return res.status(500).json({ error: error.message });
  res.json({ success: true, message: 'Recovery mode deactivated' });
});

router.get('/list', protect, async (req, res) => {
  const { data, error } = await supabase
    .from('conditions')
    .select('condition_id, name, description, temporary_conditions(duration_days)')
    .eq('condition_type', 'temporary');
  if (error) return res.status(500).json({ error: error.message });
  res.json(data);
});

module.exports = router;
```

### File: /backend/src/routes/userRoutes.js

```javascript
const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/authMiddleware');
const supabase = require('../config/supabase');

router.get('/profile', protect, async (req, res) => {
  try {
    const userId = req.user.id;
    const email = req.user.email;

    const { data: profile, error: profileErr } = await supabase
      .from('user_profiles')
      .select('*')
      .eq('id', userId)
      .maybeSingle();

    if (profileErr) {
      console.error("Profile fetch error:", profileErr);
    }

    let conditions = [];

    const { data: uConds } = await supabase
      .from('user_conditions')
      .select('condition_id, severity')
      .eq('user_id', userId);

    if (uConds?.length) {
      const condIds = uConds.map(c => c.condition_id);

      const { data: condData } = await supabase
        .from('conditions')
        .select('condition_id, name')
        .in('condition_id', condIds);

      if (condData) {
        conditions = condData.map(c => {
          const userCond = uConds.find(
            uc => uc.condition_id === c.condition_id
          );

          return {
            id: c.condition_id,
            name: c.name,
            severity: userCond?.severity || 'moderate'
          };
        });
      }
    }

    const responseData = {
      ...(profile || {}),
      email: email || profile?.email || '',
      conditions
    };

    return res.json({
      success: true,
      data: responseData
    });

  } catch (error) {
    console.error('User profile error:', error);

    return res.status(500).json({
      success: false,
      error: 'Failed to fetch user profile'
    });
  }
});

module.exports = router;
```

### File: /backend/src/routes/nutritionRoutes.js

```javascript
const express     = require('express');
const router      = express.Router();
const { protect } = require('../middleware/authMiddleware');
const { supabase } = require('../config/supabase');
const { buildConstraints } = require('../services/ruleEngineService');

router.get('/explanation', protect, async (req, res) => {
  try {
    const { data: profile, error: profileError } = await supabase
      .from('user_profiles')
      .select('*')
      .eq('id', req.user.id)
      .single();

    if (profileError || !profile) {
      return res.status(404).json({ error: 'User profile not found' });
    }

    const { data: userConditions } = await supabase
      .from('user_conditions')
      .select('*, conditions(name, category)')
      .eq('user_id', req.user.id);

    const now = new Date().toISOString();
    const { data: activeTempConditions } = await supabase
      .from('user_temporary_conditions')
      .select('*, conditions(name, temporary_conditions(rules_json))')
      .eq('user_id', req.user.id)
      .gt('expires_at', now);

    const constraints = await buildConstraints(req.user.id);

    const bmr = profile.bmr || calculateBMR_MifflinStJeor(
      profile.weight_kg, profile.height_cm, profile.age, profile.gender
    );

    const activityMultipliers = {
      sedentary: 1.2, light: 1.375, moderate: 1.55, active: 1.725, 'very active': 1.9,
    };

    const tdee = bmr * (activityMultipliers[profile.activity_level] || 1.55);
    let baseCalories = Math.round(tdee);
    let adjustedCalories = baseCalories;
    const adjustments = [];

    if (profile.goal === 'weight_loss') {
      const deficit = Math.round(baseCalories * 0.25);
      adjustedCalories -= deficit;
      adjustments.push({
        name: 'Weight Loss Goal (25% deficit)',
        impact: -deficit,
        explanation: 'To lose ~0.5–1 kg per week, we reduced your TDEE by 25%',
      });
    } else if (profile.goal === 'muscle_gain') {
      const surplus = Math.round(baseCalories * 0.10);
      adjustedCalories += surplus;
      adjustments.push({
        name: 'Muscle Gain Goal (10% surplus)',
        impact: +surplus,
        explanation: 'To support muscle growth, we added a 10% caloric surplus',
      });
    }

    if (activeTempConditions && activeTempConditions.length > 0) {
      activeTempConditions.forEach((tempCond) => {
        adjustments.push({
          name: `Active Recovery: ${tempCond.conditions?.name}`,
          impact: 0,
          explanation: 'Dietary rules have been temporarily adjusted for this condition',
        });
      });
    }

    const macroBreakdown = {
      protein: {
        percentage: 30,
        grams: Math.round((adjustedCalories * 0.3) / 4),
        calories: Math.round(adjustedCalories * 0.3),
        explanation: 'High-quality proteins for muscle maintenance and satiety',
      },
      carbohydrates: {
        percentage: 40,
        grams: Math.round((adjustedCalories * 0.4) / 4),
        calories: Math.round(adjustedCalories * 0.4),
        explanation: 'Complex carbs for sustained energy and fiber',
      },
      fat: {
        percentage: 30,
        grams: Math.round((adjustedCalories * 0.3) / 9),
        calories: Math.round(adjustedCalories * 0.3),
        explanation: 'Healthy fats for hormone balance and nutrient absorption',
      },
    };

    const explanation = {
      base_calculation: {
        bmr,
        bmr_formula: 'Mifflin-St Jeor (age, weight, height, gender)',
        activity_level: profile.activity_level,
        activity_multiplier: activityMultipliers[profile.activity_level] || 1.55,
        tdee: baseCalories,
        explanation: `Your BMR is ${bmr} kcal/day. With a ${profile.activity_level} activity level, your TDEE is ${baseCalories} kcal/day.`,
      },
      adjustments,
      final_calorie_target: adjustedCalories,
      macro_distribution: macroBreakdown,
      active_conditions: (userConditions || []).map(uc => ({
        name:     uc.conditions?.name,
        category: uc.conditions?.category,
        severity: uc.severity,
      })),
      active_temporary_conditions: (activeTempConditions || []).map(atc => ({
        name: atc.conditions?.name,
      })),
      dietary_constraints: {
        max_sodium_mg:  constraints?.sodium_max_mg  || 'No limit',
        max_sugar_g:    constraints?.sugar_max_g    || 'No specific limit',
        max_carbs_g:    constraints?.carbs_max_g    || 'No specific limit',
        max_fat_g:      constraints?.fat_max_g      || 'No specific limit',
        min_protein_g:  constraints?.protein_min_g  || 'No specific minimum',
        min_fiber_g:    constraints?.fiber_min_g    || 'No specific minimum',
      },
    };

    res.json(explanation);
  } catch (err) {
    console.error('Nutrition explanation error:', err);
    res.status(500).json({ error: err.message });
  }
});

function calculateBMR_MifflinStJeor(weight, height, age, gender) {
  const base = (10 * weight) + (6.25 * height) - (5 * age);
  return Math.round((gender || '').toLowerCase() === 'male' ? base + 5 : base - 161);
}

module.exports = router;
```

### File: /backend/src/controllers/mealController.js

```javascript
'use strict';

const { generateMealPlan }          = require('../services/mealEngine');
const { generateInsightsForPlan }   = require('../services/mealInsightService');

exports.generatePlan = async (req, res) => {
  const userId = req.user.id;

  try {
    const result = await generateMealPlan(userId);

    res.json({
      success:         true,
      plan_id:         result.plan_id,
      target_calories: result.target_calories,
      meals_generated: result.meals_generated,
      message:         `${result.meals_generated} meals generated. AI insights are being prepared and will appear shortly.`,
    });

    setImmediate(() => {
      generateInsightsForPlan(result.plan_id, userId).catch(err => {
        console.error('[MealController] Async insight generation failed:', err.message);
      });
    });

  } catch (err) {
    console.error('[MealController] generatePlan error:', err.message);

    const statusCode =
      err.message.includes('profile not found')  ? 400 :
      err.message.includes('empty')              ? 503 :
      500;

    res.status(statusCode).json({ error: err.message });
  }
};
```

### File: /backend/src/controllers/MealPlanController.js

```javascript
const { generateMealPlan } = require("../services/mealOrchestrator");

const getMealPlan = async (req, res) => {
  try {
    const user = {
      id: req.user?.id || "guest",
      conditions: req.user?.conditions || [],
      preferences: req.user?.preferences || {}
    };

    console.log("👉 Generating meal plan for user:", user);

    const result = await generateMealPlan(user);

    if (!result || !result.meals) {
      return res.json({
        success: true,
        data: {
          meals: {
            breakfast: [],
            lunch: [],
            dinner: [],
            snacks: []
          },
          totalNutrition: {}
        }
      });
    }

    return res.json({
      success: true,
      data: result
    });

  } catch (error) {
    console.error("🔥 MealPlan ERROR:", error.message);
    console.error(error.stack);

    return res.status(500).json({
      success: false,
      error: error.message || "Meal generation failed"
    });
  }
};

module.exports = { getMealPlan };
```

### File: /backend/src/controllers/userController.js

```javascript
const supabase = require("../config/supabase");

const getUserProfile = async (req, res) => {
  try {
    const userId = req.user?.id;

    if (!userId) {
      return res.status(200).json({
        success: true,
        data: {
          id: "guest",
          full_name: "Guest User",
          email: "guest@example.com",
          conditions: []
        }
      });
    }

    const { data, error } = await supabase
      .from("user_profiles")
      .select("*")
      .eq("id", userId)
      .single();

    if (error) {
      console.error("Supabase error:", error);
      throw error;
    }

    return res.json({
      success: true,
      data
    });

  } catch (err) {
    console.error("User profile error:", err);

    return res.status(500).json({
      success: false,
      error: err.message
    });
  }
};

module.exports = {
  getUserProfile
};
```

### File: /backend/src/services/ruleEngineService.js

```javascript
const supabase = require("../config/supabase");

async function getRule(conditionId) {
  const { data, error } = await supabase
    .from("condition_rules")
    .select("*")
    .eq("condition_id", conditionId)
    .single();

  if (error) {
    console.error("Rule fetch error:", error);
    return null;
  }

  return data;
}

function mergeConstraints(base, incoming) {
  if (!incoming) return base;

  for (const key in incoming) {
    const incomingValue = incoming[key];

    if (!base[key]) {
      base[key] = { ...incomingValue };
    } else {
      base[key] = {
        min: Math.max(base[key].min || 0, incomingValue.min || 0),
        max: Math.min(base[key].max || Infinity, incomingValue.max || Infinity),
      };
    }
  }

  return base;
}

function applyHardConstraints(finalConstraints, rule) {
  if (!rule.hard_constraints) return finalConstraints;

  for (const constraint of rule.hard_constraints) {
    switch (constraint) {
      case "no_high_sodium":
        finalConstraints.sodium = {
          min: finalConstraints.sodium?.min || 0,
          max: Math.min(finalConstraints.sodium?.max || Infinity, 1500),
        };
        break;

      case "low_sugar":
        finalConstraints.sugar = {
          min: finalConstraints.sugar?.min || 0,
          max: Math.min(finalConstraints.sugar?.max || Infinity, 25),
        };
        break;

      case "low_carb":
        finalConstraints.carbs = {
          min: finalConstraints.carbs?.min || 0,
          max: Math.min(finalConstraints.carbs?.max || Infinity, 150),
        };
        break;

      case "high_fiber_required":
        finalConstraints.fiber = {
          min: Math.max(finalConstraints.fiber?.min || 0, 25),
          max: finalConstraints.fiber?.max || Infinity,
        };
        break;

      default:
        break;
    }
  }

  return finalConstraints;
}

async function computeConstraints(user, prioritizedConditions) {
  let finalConstraints = {};

  for (const condition of prioritizedConditions) {
    const rule = await getRule(condition.id);

    if (!rule) continue;

    const combinedConstraints = {
      ...(rule.macronutrient_targets || {}),
      ...(rule.micronutrient_constraints || {}),
      ...(rule.glycemic_controls || {}),
    };

    finalConstraints = mergeConstraints(finalConstraints, combinedConstraints);
    finalConstraints = applyHardConstraints(finalConstraints, rule);
  }

  return finalConstraints;
}

module.exports = {
  computeConstraints,
};
```

### File: /backend/src/services/recipeService.js

```javascript
'use strict';

const { GoogleGenerativeAI } = require('@google/generative-ai');
const { supabase }           = require('../config/supabase');

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

async function generateRecipe(mealId, userId) {
  const { data: cached } = await supabase
    .from('meal_recipes')
    .select('*')
    .eq('meal_id', mealId)
    .single();

  if (cached) {
    const mealData = await getMealById(mealId);
    return buildRecipeResponse(cached, mealData);
  }

  const { data: meal, error: mealErr } = await supabase
    .from('meals').select('*').eq('meal_id', mealId).single();

  if (mealErr || !meal) throw new Error(`Meal not found: ${mealId}`);

  const { data: cr } = await supabase
    .from('user_nutrition_constraints')
    .select('constraints_json')
    .eq('user_id', userId)
    .single();

  const constraints = cr?.constraints_json || {};
  const notes = [];
  if (constraints.carbs_max_g)   notes.push(`max ${constraints.carbs_max_g}g carbs`);
  if (constraints.sodium_max_mg) notes.push(`max ${constraints.sodium_max_mg}mg sodium`);
  if (constraints.sugar_max_g)   notes.push(`max ${constraints.sugar_max_g}g sugar`);
  if (constraints.fiber_min_g)   notes.push(`at least ${constraints.fiber_min_g}g fiber`);

  const items = Array.isArray(meal.item_names)
    ? meal.item_names
    : (meal.name || '').split(' + ').map(s => s.trim());

  const prompt = `
You are a medical nutrition expert. Create a practical recipe for this multi-item meal.

Meal: ${meal.name}
Components: ${items.join(', ')}
Cuisine: ${meal.cuisine || 'Indian'}
Diet style: ${meal.diet_style || 'vegetarian'}
Meal type: ${meal.meal_type}
Target calories: ${meal.total_calories} kcal
Macros: Protein ${meal.total_protein}g | Carbs ${meal.total_carbs}g | Fat ${meal.total_fat}g
Nutritional constraints: ${notes.length > 0 ? notes.join(', ') : 'None'}

Respond ONLY with a valid JSON object — no markdown, no extra text:
{
  "ingredients": ["150g item with quantity", "..."],
  "steps": ["Step 1: detailed instruction", "..."],
  "health_explanation": "2-3 sentences: why this meal supports the user's nutritional needs"
}
`.trim();

  let parsed;
  try {
    const model   = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });
    const result  = await model.generateContent(prompt);
    const raw     = result.response.text().trim();
    const cleaned = raw.replace(/^```json\n?/, '').replace(/\n?```$/, '').trim();
    parsed = JSON.parse(cleaned);

    if (!Array.isArray(parsed.ingredients)) parsed.ingredients = [String(parsed.ingredients)];
    if (!Array.isArray(parsed.steps))       parsed.steps       = [String(parsed.steps)];
  } catch (err) {
    console.error(`[Recipe] Gemini failed for meal ${mealId}:`, err.message);
    parsed = {
      ingredients:        items.map(i => `Fresh ${i} (as required)`),
      steps:              [
        'Prepare all ingredients and wash thoroughly.',
        'Cook using minimal oil at medium heat.',
        'Season lightly and serve fresh.',
      ],
      health_explanation: `This ${meal.diet_style} meal delivers ${meal.total_protein}g protein, ${meal.total_carbs}g carbohydrates, and ${meal.total_fat}g fat.`,
    };
  }

  const { data: saved, error: saveErr } = await supabase
    .from('meal_recipes')
    .insert({
      meal_id:            mealId,
      ingredients:        parsed.ingredients,
      steps:              parsed.steps,
      health_explanation: parsed.health_explanation,
      generated_by_ai:    true,
    })
    .select()
    .single();

  if (saveErr) {
    console.error(`[Recipe] Cache write failed for meal ${mealId}:`, saveErr.message);
    return buildRecipeResponse(
      { ...parsed, meal_id: mealId },
      meal
    );
  }

  return buildRecipeResponse(saved, meal);
}

async function getMealById(mealId) {
  const { data } = await supabase.from('meals').select('*').eq('meal_id', mealId).single();
  return data || null;
}

function normalizeArrayField(val) {
  if (Array.isArray(val)) return val;
  return String(val || '').split('\n').map(s => s.replace(/^[•\-\*]\s*/, '').trim()).filter(Boolean);
}

function buildRecipeResponse(recipe, meal) {
  const items = Array.isArray(meal?.item_names)
    ? meal.item_names
    : (meal?.name || '').split(' + ').map(s => s.trim()).filter(Boolean);

  return {
    meal_id:            recipe.meal_id,
    name:               meal?.name || '',
    items,
    ingredients:        normalizeArrayField(recipe.ingredients),
    steps:              normalizeArrayField(recipe.steps),
    health_explanation: recipe.health_explanation || '',
    nutrition: {
      calories: meal?.total_calories || 0,
      protein:  meal?.total_protein  || 0,
      carbs:    meal?.total_carbs    || 0,
      fat:      meal?.total_fat      || 0,
    },
  };
}

module.exports = { generateRecipe };
```

### File: /backend/src/services/aiChatService.js

```javascript
const { GoogleGenerativeAI } = require('@google/generative-ai');
const { supabase } = require('../config/supabase');

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

async function chat(userId, question, conversationHistory = []) {
  const [
    { data: profile },
    { data: conditions },
    { data: cr },
  ] = await Promise.all([
    supabase.from('user_profiles').select('*').eq('id', userId).single(),
    supabase.from('user_conditions').select('*, conditions(name)').eq('user_id', userId),
    supabase.from('user_nutrition_constraints').select('constraints_json').eq('user_id', userId).single(),
  ]);

  const conditionNames = (conditions || [])
    .map(uc => uc.conditions?.name)
    .filter(Boolean)
    .join(', ') || 'none reported';

  const constraints   = cr?.constraints_json || {};
  const calorieTarget = constraints.target_calories || 2000;

  const systemContext = `
You are Mealithic's personalized AI nutrition assistant.

User profile:
- Name: ${profile?.full_name || 'User'}
- Age: ${profile?.age || 'unknown'}, Gender: ${profile?.gender || 'unknown'}
- Height: ${profile?.height_cm || 'unknown'} cm, Weight: ${profile?.weight_kg || 'unknown'} kg
- Goal: ${profile?.goal || 'maintain weight'}
- Activity level: ${profile?.activity_level || 'moderate'}
- Daily calorie target: ${calorieTarget} kcal
- Diet style: ${profile?.diet_style || 'no restriction'}
- Preferred cuisine: ${profile?.cuisine || 'Indian'}
- Medical conditions: ${conditionNames}

Active constraints:
${constraints.carbs_max_g   ? `- Max carbohydrates: ${constraints.carbs_max_g}g/day`   : ''}
${constraints.sugar_max_g   ? `- Max sugar: ${constraints.sugar_max_g}g/day`            : ''}
${constraints.sodium_max_mg ? `- Max sodium: ${constraints.sodium_max_mg}mg/day`        : ''}
${constraints.fat_max_g     ? `- Max fat: ${constraints.fat_max_g}g/day`               : ''}
${constraints.fiber_min_g   ? `- Min fiber: ${constraints.fiber_min_g}g/day`           : ''}
${constraints.protein_min_g ? `- Min protein: ${constraints.protein_min_g}g/day`       : ''}

Guidelines:
- Personalize advice to this specific user's conditions
- Be specific, practical, and evidence-based
- Use Markdown for structure
- Keep responses under 200 words
- Ensure food suggestions comply with diet style and constraints
- Never diagnose or prescribe medications — you are a nutrition guide only
`.trim();

  try {
    const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });
    const chatSession  = model.startChat({
      history: [
        { role: 'user',  parts: [{ text: systemContext }] },
        { role: 'model', parts: [{ text: 'Understood. I am ready to help with personalized nutrition advice.' }] },
        ...conversationHistory.map(msg => ({
          role:  msg.role === 'assistant' ? 'model' : 'user',
          parts: [{ text: msg.content }],
        })),
      ],
    });

    const result = await chatSession.sendMessage(question);
    return {
      answer:  result.response.text(),
      context: { conditions: conditionNames, calorie_target: calorieTarget },
    };
  } catch (err) {
    console.error('Gemini chatbot error:', err);
    return {
      answer: `I'm unable to process your question right now. Based on your profile (${conditionNames}), please follow your prescribed dietary guidelines and consult your nutritionist.`,
      context: { error: true, message: err.message },
    };
  }
}

module.exports = { chat };
```

### File: /backend/src/services/cacheService.js

```javascript
const cache = new Map();

function createKey(userId, constraints) {
  return `${userId}_${JSON.stringify(constraints)}`;
}

function get(key) {
  const entry = cache.get(key);

  if (!entry) return null;

  if (Date.now() > entry.expiry) {
    cache.delete(key);
    return null;
  }

  entry.hits++;
  return entry.data;
}

function set(key, data, ttl = 60 * 60 * 1000) {
  cache.set(key, {
    data,
    expiry: Date.now() + ttl,
    hits: 0
  });
}

module.exports = {
  createKey,
  get,
  set
};
```

### File: /backend/package.json

```json
{
  "name": "backend",
  "version": "1.0.0",
  "description": "Mealithic backend API",
  "main": "src/app.js",
  "scripts": {
    "start": "node src/app.js",
    "dev":   "nodemon src/app.js"
  },
  "keywords": [],
  "author": "",
  "license": "ISC",
  "type": "commonjs",
  "dependencies": {
    "@google/generative-ai":  "^0.24.1",
    "@supabase/supabase-js":  "^2.103.2",
    "axios":                  "^1.15.0",
    "cors":                   "^2.8.6",
    "dotenv":                 "^17.4.2",
    "express":                "^5.2.1",
    "express-rate-limit":     "^7.5.0",
    "express-validator":      "^7.3.2"
  },
  "devDependencies": {
    "nodemon": "^3.1.14"
  }
}
```

---

## 4. DATABASE SCHEMA

### File: /database/schema.md

(Truncated here for brevity - contains complete table definitions for: user_profiles, conditions, user_conditions, temporary_conditions, user_temporary_conditions, condition_rules, user_nutrition_constraints, user_preferences, foods, meals, meal_templates, and all FK relationships)

**Key Tables:**
- `user_profiles` - User identity and biometric data
- `conditions` - Medical condition registry
- `user_conditions` - User's selected conditions with severity
- `temporary_conditions` - Recovery mode condition definitions
- `user_temporary_conditions` - Active temporary conditions with expiry
- `condition_rules` - Medical nutrition rules by condition
- `user_nutrition_constraints` - Computed constraints in JSONB
- `user_preferences` - Dietary preferences and allergies
- `foods` - Food database with nutrition facts
- `meals` - Generated meal combinations
- `meal_plans` - Weekly meal plans
- `meal_plan_items` - Daily meal assignments

---

## 5. CONFIG FILES

### File: /backend/package.json

(Already listed above)

### File: /frontend/package.json

(Already listed above)

### File: /.gitignore

```
# Dependencies
node_modules/
.pnp
.pnp.js

# Next.js
.next/
out/
build/

# Python
__pycache__/
*.py[cod]
*$py.class
venv/
env/

# Environment variables
.env
.env.local
.env.*.local

# IDE
.vscode/
.idea/
*.swp
*.swo

# OS
.DS_Store
Thumbs.db

# Logs
*.log
npm-debug.log*
yarn-debug.log*

# Supabase
supabase/.env.local
```

---

## 6. ENV VARIABLES (SAFE)

### Required Environment Variables

**Frontend (.env.local):**
```
NEXT_PUBLIC_API_URL=http://localhost:5001
NEXT_PUBLIC_SUPABASE_URL=<your_supabase_url>
NEXT_PUBLIC_SUPABASE_ANON_KEY=<your_anon_key>
```

**Backend (.env):**
```
NODE_ENV=development
PORT=5001
SUPABASE_URL=<your_supabase_url>
SUPABASE_SERVICE_ROLE_KEY=<your_service_role_key>
SUPABASE_ANON_KEY=<your_anon_key>
GEMINI_API_KEY=<your_gemini_api_key>
ML_SERVICE_URL=http://localhost:8000
REDIS_URL=redis://localhost:6379 (optional, for Bull queue)
```

**ML Service (.env):**
```
ML_SERVICE_PORT=8000
MODEL_PATH=./models/recommendation_model.pkl
```

### Do NOT expose:
- `SUPABASE_SERVICE_ROLE_KEY` (server-only)
- `GEMINI_API_KEY`
- Any database credentials

---

## 7. ARCHITECTURE OVERVIEW

### High-Level Flow

```
1. USER AUTHENTICATION
   Frontend → Supabase Auth → JWT Token → Backend

2. ONBOARDING
   Frontend → /api/onboarding/profile → Backend → Supabase
              /api/onboarding/conditions
              /api/onboarding/preferences

3. MEAL GENERATION
   Frontend → /api/meals/plan → MealEngine → Rule Engine
   Rule Engine → buildConstraints(userId)
   → mealEngine.generateMealPlan() → Generate Candidates
   → ML Scoring → Best Meal Selection
   → Save to Database

4. AI RECIPE GENERATION (Async)
   Frontend → /api/recipes/generate → Gemini API
   → Cache in meal_recipes table

5. NUTRITION CHATBOT
   Frontend → /api/chatbot/ask → aiChatService.chat()
   → Gemini with User Context

6. MEAL SWAPS
   Frontend → /api/swap/meal → Get Alternatives
              /api/swap/confirm → Update Meal Plan

7. TEMPORARY CONDITIONS
   Frontend → /api/temporary/activate → Override Rules
              /api/temporary/active → Get Active
              /api/temporary/deactivate → Restore Rules
```

### Key Services

- **ruleEngineService**: Converts medical conditions → nutrition constraints
- **mealEngine**: Generates meal candidates, filters by constraints
- **aiMealService**: Uses Gemini for creative meal suggestions
- **recipeService**: Generates detailed recipes with Gemini
- **aiChatService**: Personalized nutrition chatbot
- **mealInsightService**: AI explanations for meals (async)
- **cacheService**: In-memory + DB caching for performance
- **fallbackSystem**: Safe defaults when systems fail

---

## 8. KEY FEATURES

### 🧬 Medical Rule Engine
- 24 permanent medical conditions
- 6 temporary health conditions
- Constraint merging with strictest-constraint logic
- Hard constraints for critical conditions (sodium, sugar)

### 🤖 AI Integration
- Gemini 1.5 Flash for recipe generation
- Context-aware nutrition chatbot
- Meal composition optimization
- Automatic fallback when AI unavailable

### 📊 Nutrition Tracking
- Calorie and macro tracking
- Nutrition insight dashboards
- Constraint validation
- Historical trend analytics

### 🔄 Smart Meal Swaps
- Alternative meal suggestions
- Constraint preservation
- ML-scored recommendations
- User feedback logging

### 🧠 Machine Learning
- Meal preference prediction
- Random Forest classifier
- User context integration
- Fallback scoring (0.5)

### 🔐 Security
- Supabase JWT authentication
- Rate limiting (per-user and global)
- Admin authorization checks
- Environment variable protection

---

## 9. DEPLOYMENT NOTES

### Development
```bash
# Backend
cd backend && npm install && npm run dev

# Frontend
cd frontend && npm install && npm run dev

# ML Service
cd ml-service && pip install -r requirements.txt && python app/main.py
```

### Production
- Use production Supabase project
- Enable HTTPS/SSL
- Configure proper CORS origins
- Set rate limits appropriately
- Use Redis for session management
- Implement error logging (Sentry, etc.)
- Set up monitoring and alerting

---

## 10. TROUBLESHOOTING

### Common Issues

1. **401 Unauthorized**: Token expired or missing → re-authenticate
2. **500 Empty Meal Pool**: No foods matching constraints → seed database
3. **AI Timeout**: Gemini taking too long → fallback recipes active
4. **Cache Misses**: New user with no history → generate fresh plan
5. **Constraint Conflicts**: Multiple conditions → strictest-constraint applied

### Debug Mode
- Enable `NODE_ENV=development` for relaxed rate limits
- Check Supabase logs for query errors
- Verify Gemini API key and quota
- Monitor ML service health at `/api/ml/health`

---

**End of Complete Codebase Document**
