"use client";

import React, { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import Logo from "../../public/MealilthicLogoGreen.svg";
import {
  HeartPulse,
  Brain,
  RefreshCw,
  ChefHat,
  LineChart,
  AlertCircle,
  Stethoscope,
  Activity,
  Calendar,
  CheckCircle2,
  ArrowRight,
  Utensils,
  Menu,
  X,
} from "lucide-react";

export default function LandingPage() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  return (
    <div className="bg-transparent min-h-screen text-foreground font-sans selection:bg-muted selection:text-primary">
      {/* 1. Navbar */}
      <nav className="sticky top-0 z-50 w-full bg-card/80 backdrop-blur-md border-b border-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="shrink-0 flex items-center gap-2">
              <Link href="/">
                <Image src={Logo} alt="Logo" width={200} />
              </Link>
            </div>
            {/* Desktop Menu */}
            <div className="hidden md:flex items-center space-x-8">
              <Link
                href="/login"
                className="text-foreground-muted hover:text-secondary font-medium transition-colors"
              >
                Login
              </Link>
              <Link
                href="/signup"
                className="bg-primary hover:bg-primary/90 text-primary-foreground px-5 py-2 rounded-full font-medium transition-all shadow-md shadow-primary/20 hover:shadow-primary/40"
              >
                Get Started
              </Link>
            </div>
            {/* Mobile Menu Button - simple placeholder for visually accurate design */}
            <div className="md:hidden flex items-center">
              <button
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                className="text-foreground-muted hover:text-foreground focus:outline-none"
              >
                {mobileMenuOpen ? (
                  <X className="h-6 w-6" />
                ) : (
                  <Menu className="h-6 w-6" />
                )}
              </button>
            </div>
          </div>
        </div>
      </nav>

      {mobileMenuOpen && (
        <div className="md:hidden bg-card border-t border-border px-4 py-4 space-y-3">
          <Link
            href="/login"
            className="block text-foreground-muted hover:text-secondary font-medium py-2"
          >
            Login
          </Link>
          <Link
            href="/signup"
            className="block bg-secondary text-white px-5 py-2 rounded-full font-medium text-center"
          >
            Get Started
          </Link>
        </div>
      )}
      <main>
        {/* 2. Hero Section */}
        <section className="relative pt-20 pb-28 overflow-hidden bg-background">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="lg:grid lg:grid-cols-12 lg:gap-16 items-center">
              <div className="lg:col-span-6 text-center lg:text-left">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-muted text-secondary text-sm font-semibold mb-6">
                  <span className="relative flex h-2 w-2">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-secondary opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-primary"></span>
                  </span>
                  Platform v2.0 Live
                </div>

                <h1 className="font-poppins text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-foreground leading-[1.1] mb-6">
                  AI-Powered{" "}
                  <span className="text-primary">Nutrition Plans</span> Built
                  Around Your Health
                </h1>

                <p className="text-lg sm:text-xl text-foreground-muted mb-10 max-w-2xl mx-auto lg:mx-0 leading-relaxed">
                  Personalized diet plans designed precisely for your medical
                  conditions, lifestyle, and unique nutrition goals.
                </p>

                <div className="flex flex-col sm:flex-row gap-4 justify-center lg:justify-start">
                  <Link
                    href="/onboarding"
                    className="flex items-center justify-center gap-2 bg-primary hover:bg-primary/90 text-primary-foreground px-8 py-3.5 rounded-full font-semibold transition-all shadow-lg shadow-primary/30"
                  >
                    Get Started <ArrowRight className="h-5 w-5" />
                  </Link>
                  <Link
                    href="/login"
                    className="flex items-center justify-center bg-card hover:bg-transparent text-foreground-muted border border-border hover:border-border px-8 py-3.5 rounded-full font-semibold transition-all"
                  >
                    Sign In
                  </Link>
                </div>
              </div>

              <div className="mt-16 lg:mt-0 lg:col-span-6">
                <div className="relative rounded-2xl bg-card border border-border shadow-2xl overflow-hidden aspect-4/3 flex flex-col">
                  {/* Fake browser chrome */}
                  <div className="bg-muted border-b border-border px-4 py-3 flex items-center gap-2">
                    <div className="h-3 w-3 rounded-full bg-destructive"></div>
                    <div className="h-3 w-3 rounded-full bg-accent"></div>
                    <div className="h-3 w-3 rounded-full bg-secondary"></div>
                    <div className="ml-4 h-6 bg-card flex-1 rounded-md border border-border max-w-sm flex items-center px-3">
                      <span className="text-[10px] text-foreground-muted">
                        app.mealithic.com/dashboard
                      </span>
                    </div>
                  </div>

                  {/* Dashboard Mockup Content */}
                  <div className="flex-1 p-6 relative bg-transparent">
                    <div className="grid grid-cols-3 gap-4 mb-6">
                      <div className="bg-card p-4 rounded-xl shadow-sm border border-border">
                        <div className="text-xs text-foreground-muted font-medium mb-1">
                          Calories
                        </div>
                        <div className="text-lg font-bold text-foreground">
                          1,840 / 2,100
                        </div>
                        <div className="h-1.5 w-full bg-muted rounded-full mt-2 overflow-hidden">
                          <div className="h-full bg-secondary w-[85%] rounded-full"></div>
                        </div>
                      </div>
                      <div className="bg-card p-4 rounded-xl shadow-sm border border-border">
                        <div className="text-xs text-foreground-muted font-medium mb-1">
                          Protein
                        </div>
                        <div className="text-lg font-bold text-foreground">
                          110g
                        </div>
                      </div>
                      <div className="bg-card p-4 rounded-xl shadow-sm border border-border">
                        <div className="text-xs text-foreground-muted font-medium mb-1">
                          Sodium
                        </div>
                        <div className="text-lg font-bold text-amber-600">
                          Low
                        </div>
                      </div>
                    </div>

                    <div className="bg-card rounded-xl shadow-sm border border-border p-5 mb-4 border-l-4 border-l-primary">
                      <div className="flex items-center gap-3 mb-2">
                        <div className="bg-muted p-1.5 rounded-md text-secondary">
                          <Utensils className="h-4 w-4" />
                        </div>
                        <span className="font-semibold text-foreground">
                          Lunch
                        </span>
                        <span className="text-xs text-foreground-muted ml-auto">
                          12:30 PM
                        </span>
                      </div>
                      <div className="pl-9">
                        <h4 className="font-medium text-foreground-muted">
                          Grilled Salmon Quinoa Bowl
                        </h4>
                        <p className="text-xs text-foreground-muted mt-1">
                          Perfect for your Omega-3 requirements based on
                          selected hypertension profile.
                        </p>
                      </div>
                    </div>

                    {/* Floating notification */}
                    <div className="absolute bottom-6 right-6 bg-primary text-primary-foreground p-3 rounded-lg shadow-xl flex items-center gap-3 text-sm">
                      <CheckCircle2 className="h-5 w-5 text-accent" />
                      <div>
                        <span className="block font-semibold">
                          Meal Swap complete
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 3. Problem Section */}
        <section className="py-24 bg-card">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center max-w-3xl mx-auto mb-16">
              <h2 className="font-poppins text-3xl md:text-4xl font-bold text-foreground mb-4">
                Why Most Diet Apps Fail
              </h2>
              <p className="text-lg text-foreground-muted">
                Standard calorie counters treat everyone the same, leading to
                unsustainable habits or even negative health outcomes.
              </p>
            </div>

            <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
              {[
                {
                  title: "Ignore Medical Conditions",
                  desc: "Generic plans don't account for diabetes, hypertension, or kidney disease restrictions.",
                  icon: Stethoscope,
                },
                {
                  title: "No Nutritional Deficiency Check",
                  desc: "Focuses only on macros while ignoring essential vitamins and micronutrients.",
                  icon: Activity,
                },
                {
                  title: "Standardized Generic Plans",
                  desc: "Cookie-cutter PDFs that get boring, repetitive, and lack cultural foods.",
                  icon: AlertCircle,
                },
                {
                  title: "No Lifestyle Adaptation",
                  desc: "Plans fail the moment you have a busy day, travel, or eat out with friends.",
                  icon: Calendar,
                },
              ].map((item, idx) => (
                <div
                  key={idx}
                  className="bg-transparent rounded-2xl p-6 border border-border hover:border-red-100 hover:bg-card/30 transition-colors group"
                >
                  <div className="w-12 h-12 bg-card rounded-xl shadow-sm flex items-center justify-center mb-5 group-hover:text-destructive text-foreground-muted border border-border">
                    <item.icon className="h-6 w-6" />
                  </div>
                  <h3 className="font-poppins font-semibold text-foreground mb-2">
                    {item.title}
                  </h3>
                  <p className="text-foreground-muted text-sm leading-relaxed">
                    {item.desc}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 4. Solution Section */}
        <section className="py-24 bg-transparent">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center max-w-3xl mx-auto mb-16">
              <div className="text-secondary font-semibold tracking-wider text-sm uppercase mb-3">
                The Mealithic Difference
              </div>
              <h2 className="font-poppins text-3xl md:text-4xl font-bold text-foreground mb-4">
                Meet Mealithic
              </h2>
              <p className="text-lg text-foreground-muted">
                Clinical-grade nutrition rules perfectly balanced with
                AI-powered culinary intelligence.
              </p>
            </div>

            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
              {[
                {
                  title: "Medical Rule Engine",
                  desc: "Our engine rigorously filters all meal suggestions against clinical parameters for 30+ health conditions.",
                  icon: Stethoscope,
                  color: "text-primary",
                  bg: "bg-muted",
                },
                {
                  title: "AI Meal Recommendations",
                  desc: "Get highly personalized meal ideas based on flavor profile, time constraints, and macronutrient targets.",
                  icon: Brain,
                  color: "text-secondary",
                  bg: "bg-muted",
                },
                {
                  title: "Smart Meal Swapping",
                  desc: "Don't like a meal? Swap it instantly with an alternative that preserves exact macro and micro balances.",
                  icon: RefreshCw,
                  color: "text-accent-foreground",
                  bg: "bg-accent/20",
                },
                {
                  title: "AI Recipe Generator",
                  desc: "Generate complete step-by-step recipes customized to ingredients you currently have in your fridge.",
                  icon: ChefHat,
                  color: "text-primary",
                  bg: "bg-muted",
                },
                {
                  title: "Nutrition Insights",
                  desc: "Track how your diet directly correlates with improvements in biomarkers and subjective well-being.",
                  icon: LineChart,
                  color: "text-secondary",
                  bg: "bg-muted",
                },
                {
                  title: "Cultural Inclusivity",
                  desc: "Enjoy meals from around the world without compromising your health goals or specific medical needs.",
                  icon: HeartPulse,
                  color: "text-accent-foreground",
                  bg: "bg-accent/20",
                },
              ].map((feature, idx) => (
                <div
                  key={idx}
                  className="bg-card rounded-2xl p-8 shadow-sm border border-border hover:shadow-md transition-shadow"
                >
                  <div
                    className={`w-14 h-14 rounded-xl flex items-center justify-center mb-6 border border-border ${feature.bg} ${feature.color}`}
                  >
                    <feature.icon className="h-7 w-7" />
                  </div>
                  <h3 className="font-poppins font-semibold text-xl text-foreground mb-3">
                    {feature.title}
                  </h3>
                  <p className="text-foreground-muted leading-relaxed">
                    {feature.desc}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 5. How It Works Section */}
        <section className="py-24 bg-card overflow-hidden">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center max-w-3xl mx-auto mb-16">
              <h2 className="font-poppins text-3xl md:text-4xl font-bold text-foreground mb-4">
                How It Works
              </h2>
              <p className="text-lg text-foreground-muted">
                From setup to your next scientifically personalized meal in
                minutes.
              </p>
            </div>

            <div className="max-w-4xl mx-auto relative">
              {/* Connecting line hidden on mobile */}
              <div className="hidden md:block absolute left-1/2 top-0 bottom-0 w-0.5 bg-muted -translate-x-1/2 z-0"></div>

              {[
                {
                  step: "1",
                  title: "Create Your Health Profile",
                  desc: "Input your weight, age, metrics, and dietary preferences.",
                },
                {
                  step: "2",
                  title: "Select Medical Conditions",
                  desc: "Choose from our database of clinically recognized conditions (e.g., Hypertension, CKD, PCOS).",
                },
                {
                  step: "3",
                  title: "System Generates Rules",
                  desc: "Mealithic creates an invisible set of guardrails for sodium, sugar, macros, and specific micronutrients.",
                },
                {
                  step: "4",
                  title: "AI Creates Personalized Meals",
                  desc: "Using the guardrails, our engine builds optimal meal plans tailored specifically to your taste.",
                },
                {
                  step: "5",
                  title: "Smart Recommendations Adapt",
                  desc: "As your health improves or preferences change, the system dynamically shifts your plan.",
                },
              ].map((item, idx) => {
                const textAlignmentClass =
                  idx % 2 === 0
                    ? "text-center md:text-right md:pr-12"
                    : "text-center md:text-left md:pl-12";
                return (
                  <div
                    key={idx}
                    className={`relative z-10 flex flex-col md:flex-row items-center mb-12 ${idx % 2 === 0 ? "md:flex-row-reverse" : ""}`}
                  >
                    <div className="md:w-1/2 flex justify-center mb-6 md:mb-0">
                      <div className="w-16 h-16 rounded-full bg-primary text-primary-foreground flex items-center justify-center font-bold text-2xl shadow-lg ring-8 ring-card">
                        {item.step}
                      </div>
                    </div>
                    <div className={`md:w-1/2 ${textAlignmentClass}`}>
                      <h3 className="font-poppins text-2xl font-bold text-foreground mb-2">
                        {item.title}
                      </h3>
                      <p className="text-foreground-muted text-lg">
                        {item.desc}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* 6. Example Meal Plan Section */}
        <section className="py-24 bg-card border-y border-border text-foreground">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="lg:flex lg:items-center lg:justify-between mb-12">
              <div className="max-w-xl">
                <h2 className="font-poppins text-3xl md:text-4xl font-bold mb-4">
                  A Plan That Feels Natural
                </h2>
                <p className="text-foreground-muted text-lg">
                  Below is an example of what an AI-curated Monday could look
                  like for an Indian diet adapted for Type-2 Diabetes.
                </p>
              </div>
              <div className="mt-6 lg:mt-0 bg-muted/30 rounded-xl p-4 flex gap-4 text-sm font-medium border border-border">
                <div className="flex flex-col">
                  <span className="text-foreground-muted">Diet Type</span>
                  <span className="text-foreground">Indian / Vegetarian</span>
                </div>
                <div className="w-px bg-muted"></div>
                <div className="flex flex-col">
                  <span className="text-foreground-muted">Condition Focus</span>
                  <span className="text-foreground">Low Glycemic Index</span>
                </div>
              </div>
            </div>

            <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
              {[
                {
                  time: "Breakfast",
                  name: "Vegetable Oats Bowl",
                  cal: "350 kcal",
                  desc: "Rich in complex carbs to prevent early sugar spikes.",
                },
                {
                  time: "Lunch",
                  name: "Dal & Brown Rice",
                  cal: "480 kcal",
                  desc: "Optimized portion size and fiber-rich for sustained energy.",
                },
                {
                  time: "Snack",
                  name: "Greek Yogurt & Almonds",
                  cal: "210 kcal",
                  desc: "High protein, calcium, and good fats.",
                },
                {
                  time: "Dinner",
                  name: "Paneer Spinach Chapati",
                  cal: "420 kcal",
                  desc: "Light meal with complete proteins for overnight recovery.",
                },
              ].map((meal, idx) => (
                <div
                  key={idx}
                  className="bg-card rounded-2xl p-6 border shadow-sm border-border hover:border-primary transition-colors relative overflow-hidden group shadow-sm"
                >
                  <div className="absolute top-0 right-0 w-24 h-24 bg-accent/20 rounded-bl-full -mr-4 -mt-4 transition-transform group-hover:scale-110"></div>
                  <div className="text-sm font-semibold text-primary mb-1">
                    {meal.time}
                  </div>
                  <h3 className="font-poppins text-xl font-bold mb-2 pr-4 text-foreground">
                    {meal.name}
                  </h3>
                  <div className="inline-block bg-muted/50 px-3 py-1 rounded-full text-xs font-medium mb-4 text-foreground">
                    {meal.cal}
                  </div>
                  <p className="text-foreground-muted text-sm">{meal.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 7. CTA Section */}
        <section className="py-24 relative overflow-hidden bg-primary text-primary-foreground">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
            <h2 className="font-poppins text-3xl md:text-5xl font-bold text-primary-foreground mb-6">
              Start Your Personalized Nutrition Journey
            </h2>
            <p className="text-primary-foreground/80 text-xl mb-10 max-w-2xl mx-auto">
              Stop guessing what works for your body. Let our clinical
              intelligence map out your perfect diet today.
            </p>
            <button className="bg-accent text-primary hover:bg-accent/90 px-10 py-4 rounded-full font-bold text-lg transition-transform hover:scale-105 shadow-xl">
              Get Started for Free
            </button>
          </div>
        </section>
      </main>

      {/* 8. Footer */}
      <footer className="bg-card border-t border-border pb-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 border-t border-border flex flex-col md:flex-row justify-between items-center gap-4">
          <p className="text-foreground-muted text-sm">
            &copy; {new Date().getFullYear()} Mealithic Inc. All rights
            reserved.
          </p>
          <div className="text-foreground-muted text-xs text-center md:text-left max-w-xl">
            Not medical advice. Always consult a healthcare professional
              before making significant changes to your diet, especially if you
              have existing health conditions.
            </div>
          </div>
      </footer>
    </div>
  );
}
