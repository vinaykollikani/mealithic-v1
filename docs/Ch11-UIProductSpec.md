# UI_PRODUCT_SPEC\

This document contains:

* Product design philosophy
* Design system
* Full website structure
* Wireframes
* Page-by-page content
* Dashboard UI
* Documentation UI
* Component library
* Motivation quotes

---

# Mealithic — Product UI & Content Specification

## Vision

Mealithic is designed as a **health-tech SaaS platform** that delivers medically aware personalized nutrition plans.

Unlike traditional diet apps, the system combines:

* medical nutrition rules
* machine learning personalization
* AI-generated recipes
* interactive meal planning

The UI must reflect a **modern, trustworthy, and intelligent product**.

> “Take care of your body. It’s the only place you have to live.”
> — Jim Rohn

---

# Product Design Philosophy

The UI should communicate **clarity, trust, and intelligence**.

Core UX principles:

```
simple guided onboarding
data-driven insights
clear meal visualization
minimal cognitive load
medical-grade credibility
```

Product experience goals:

```
feel like a real startup product
professional health-tech design
clean and modern layouts
fast interactions
intelligent recommendations
```

---

# Product Website Structure

Public website structure:

```
/
├ Home
├ Product
│ ├ Features
│ ├ How It Works
│ ├ Technology
│ └ AI Engine
├ Conditions
├ Recipes
├ Research
├ Documentation
├ Blog
├ About
├ Contact
├ Login
└ App
```

---

# Navigation Structure

Navbar layout:

```
Logo

Product
Conditions
Recipes
Research
Docs
Blog

Login
Get Started
```

Dropdown example:

```
Product
  Features
  How it Works
  AI Engine
  Technology
```

---

# Design System

## Typography

```
Headings: Poppins
Body: Inter
Monospace: JetBrains Mono
```

Hierarchy:

```
H1 — 48px
H2 — 36px
H3 — 28px
Body — 16px
Small — 14px
```

---

## Color Palette

Primary

```
Green: #22C55E
```

Secondary

```
Blue: #0EA5E9
```

Neutral

```
Background: #F8FAFC
Card: #FFFFFF
Text: #1F2937
Muted: #6B7280
```

Accent

```
Highlight: #84CC16
```

---

## Spacing System

Use an **8px grid system**

Spacing scale:

```
4
8
16
24
32
48
64
```

---

# Landing Page UI

## Hero Section

Wireframe

```
----------------------------------------
Logo      Product Docs Blog Login
----------------------------------------

AI-Powered Nutrition Plans
Built Around Your Health

Personalized diet plans designed for
your medical conditions, lifestyle,
and nutrition goals.

[ Get Started ]
[ View Demo ]

Dashboard Screenshot
----------------------------------------
```

Content

**Headline**

AI-Powered Nutrition Plans
Built Around Your Health

**Description**

Mealithic creates personalized nutrition plans using medical guidelines, intelligent algorithms, and AI-powered meal generation.

Your health profile becomes the foundation of a diet plan designed specifically for your body.

---

> “Health is not valued till sickness comes.”
> — Thomas Fuller

---

# Problem Section

```
Why Most Diet Apps Fail
```

Content:

Most diet apps focus only on calorie counting.

They ignore critical factors such as:

```
medical conditions
nutritional deficiencies
lifestyle patterns
food preferences
```

Generic meal plans often fail because they treat everyone the same.

---

# Solution Section

```
Meet Mealithic
```

Mealithic combines nutrition science, rule-based medical guidelines, and machine learning to generate personalized meal plans that adapt to each individual.

Feature cards:

```
Medical Rule Engine
AI Meal Recommendations
Smart Meal Swapping
AI Recipe Generation
Nutrition Insights
```

---

# How It Works

Step layout

```
1 Create your health profile
2 Select medical conditions
3 System generates nutrition rules
4 AI creates personalized meals
5 Smart recommendations adapt over time
```

---

# Example Meal Plan Section

```
Example Personalized Meal Plan
```

Monday

```
Breakfast
Vegetable Oats Bowl

Lunch
Dal Brown Rice

Dinner
Paneer Spinach Chapati

Snack
Greek Yogurt
```

---

# CTA Section

```
Start Your Personalized Nutrition Journey
```

Button

```
Get Started
```

---

> “A healthy outside starts from the inside.”
> — Robert Urich

---

# Features Page

## Page Title

Product Features

Description

Mealithic integrates medical knowledge, intelligent algorithms, and modern AI technologies to build personalized nutrition plans.

---

## Feature 1

Medical Condition Based Diet

Content

The rule engine analyzes medical conditions and applies evidence-based nutrition guidelines to create safe diet plans.

Supported conditions include:

```
Diabetes
Hypertension
PCOS
Kidney Disease
Digestive Disorders
Nutrient Deficiencies
```

---

## Feature 2

AI Meal Recommendations

Machine learning models analyze meal preferences and continuously improve diet suggestions.

The system learns:

```
user eating behavior
meal swaps
favorite foods
diet patterns
```

---

## Feature 3

Smart Meal Swapping

Users can replace meals while preserving nutritional balance.

The system ensures replacements remain compatible with:

```
health conditions
calorie targets
diet style
```

---

## Feature 4

AI Recipe Generator

AI automatically generates cooking instructions for every meal.

Each recipe includes:

```
ingredients
cooking steps
nutrition explanation
```

---

# Conditions Page

Purpose

Provide educational information about diet recommendations for specific health conditions.

Example page:

```
/conditions/diabetes
```

Sections

```
Understanding Diabetes
Recommended Foods
Foods to Avoid
Example Diet Plan
How Mealithic Helps
```

Content example:

A diabetes-friendly diet focuses on managing carbohydrate intake, maintaining fiber levels, and stabilizing blood sugar.

---

# Recipes Page

Recipe library layout

Grid layout

```
Recipe Card
Image
Title
Calories
Protein
View Recipe
```

Example recipe

Rajma Brown Rice Bowl

```
Calories: 520
Protein: 25g
Carbs: 70g
```

---

> “Your diet is a bank account. Good food choices are good investments.”
> — Bethenny Frankel

---

# Documentation Page

Layout

```
Sidebar | Content Area
```

Sidebar navigation

```
Overview
System Architecture
Rule Engine
Algorithms
Database Schema
API Documentation
AI Components
Machine Learning Model
```

Content area includes:

```
technical diagrams
algorithm explanations
code blocks
data models
```

---

# Dashboard UI

Layout

```
Sidebar | Main Dashboard
```

Sidebar

```
Dashboard
Meal Plan
Recipes
Insights
Profile
Settings
```

---

## Dashboard Content

Welcome section

```
Welcome back, Vinay
```

Cards

```
Calorie Target
1900 kcal

Protein Intake
85g

Carbohydrates
210g

Fat
60g
```

---

## Today's Meal Plan

Meal cards

```
Breakfast
Vegetable Upma
[ View Recipe ] [ Swap ]

Lunch
Dal Brown Rice
[ View Recipe ] [ Swap ]

Dinner
Paneer Chapati
[ View Recipe ] [ Swap ]

Snack
Greek Yogurt
```

---

# Nutrition Insights Page

Charts

```
Calories Trend
Protein Intake
Carbohydrate Distribution
Fat Intake
```

Insight example

```
Your protein intake increased by 18% this week.
Great progress toward muscle maintenance.
```

---

# AI Nutrition Assistant

Chat UI

```
User
Can I eat rice with diabetes?

Assistant
Yes, but brown rice is recommended because
it has a lower glycemic index and higher fiber content.
```

Input field

```
Ask anything about nutrition...
```

---

# Admin Dashboard

Admin sections

```
Food Database
Condition Rules
Meal Templates
Users
Analytics
```

Food table

```
Food Name | Calories | Protein

Vegetable Upma | 250 | 8
Dal Tadka | 320 | 18
```

Actions

```
Add Food
Edit
Delete
```

---

# Component Library

Reusable components

```
Navbar
Sidebar
HeroSection
FeatureCard
MealCard
RecipeCard
ChartCard
SwapModal
ChatWidget
ProgressBar
ConditionSelector
```

---

# Mobile Responsiveness

Desktop

```
sidebar + content layout
```

Tablet

```
collapsed sidebar
```

Mobile

```
single column layout
bottom navigation
```

---

# UI Technology Stack

Frontend built using:

* Next.js
* Tailwind CSS
* Shadcn UI
* Recharts

---

# Inspiration Quotes

These can be placed across the product UI.

```
“Health is the greatest gift.” — Buddha

“Let food be thy medicine.” — Hippocrates

“Every meal is a chance to nourish your body.”

“Small changes in diet create big changes in health.”

“Your health is an investment, not an expense.”
```

---

# Final Product Vision

Mealithic is not just a diet planner.

It is a **personalized nutrition intelligence platform** powered by:

```
medical science
data analysis
machine learning
AI assistance
```

The UI should communicate **confidence, clarity, and trust** so users feel they are using a **professional health technology product**.

---
