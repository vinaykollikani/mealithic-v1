# MEALITHIC

## AI-Assisted Medical Nutrition Planning System

### Final Year Project Report

Submitted in partial fulfillment of the requirements for the degree of

**Bachelor of Technology / Bachelor of Engineering**

in

**Computer Science / Information Technology**

---

### Submitted By

```
Name: Vinay Kr
Roll Number:
Department:
```

---

### Under the Guidance of

```
Project Supervisor:
Department:
Institution:
```

---

### Institution Name

Department of Computer Science

Year

---

# DECLARATION

I hereby declare that the project titled **“Mealithic – AI-Assisted Medical Nutrition Planning System”** is my original work and has not been submitted previously for any degree or examination.

---

# CERTIFICATE

This is to certify that the project titled **“Mealithic – AI-Assisted Medical Nutrition Planning System”** submitted by **[Student Name]** has been carried out under my supervision and guidance.

Supervisor Signature

---

# ACKNOWLEDGEMENT

I would like to express my sincere gratitude to my project supervisor for providing guidance, support, and valuable feedback throughout the development of this project.

I also thank the faculty members of the department for their encouragement and assistance during the course of this work.

Finally, I acknowledge my peers and family members for their constant support.

---

# ABSTRACT

Personalized nutrition plays a crucial role in maintaining health and preventing lifestyle diseases. However, most diet planning applications provide generic meal recommendations that fail to consider individual medical conditions and nutritional requirements.

This project presents **Mealithic**, an AI-assisted medical nutrition planning system designed to generate personalized diet plans based on user health profiles, medical conditions, and lifestyle preferences.

The system integrates a **rule-based medical nutrition engine**, **machine learning meal recommendations**, and **AI-assisted recipe generation** to deliver adaptive and safe dietary plans.

The proposed platform includes a user-friendly web application that enables users to configure their health profile, receive personalized meal plans, explore recipes, and track nutritional intake.

The system demonstrates the potential of combining **artificial intelligence and medical nutrition guidelines** to improve dietary planning and promote healthier lifestyles.

---

# TABLE OF CONTENTS

```
Chapter 1  Introduction
Chapter 2  Literature Review
Chapter 3  Methodology
Chapter 4  System Design
Chapter 5  Implementation
Chapter 6  Evaluation
Chapter 7  Results and Discussion
Chapter 8  Conclusion and Future Work
References
Appendices
```

---

# LIST OF FIGURES

Example entries:

```
Figure 1 System Architecture Diagram
Figure 2 Rule Engine Workflow
Figure 3 Database ER Diagram
Figure 4 Onboarding User Interface
Figure 5 Dashboard Layout
Figure 6 Machine Learning Pipeline
```

---

# LIST OF TABLES

Example entries:

```
Table 1 Permanent Medical Conditions
Table 2 Temporary Conditions
Table 3 Food Dataset Example
Table 4 Nutrition Constraints
Table 5 Machine Learning Model Evaluation
```

---

# CHAPTER 1

# INTRODUCTION

## 1.1 Background

The increasing prevalence of lifestyle-related diseases such as diabetes, obesity, and cardiovascular disorders has highlighted the importance of personalized nutrition.

Diet planning plays a significant role in maintaining health, preventing chronic illnesses, and improving quality of life.

However, traditional diet planning methods often rely on generalized guidelines that may not be suitable for individuals with specific medical conditions.

Advancements in artificial intelligence and data-driven systems provide new opportunities to develop intelligent platforms capable of generating personalized diet plans based on health profiles and nutritional needs.

---

## 1.2 Problem Statement

Many existing diet planning applications focus primarily on calorie tracking and generic meal recommendations.

These systems fail to consider critical factors such as:

```
medical conditions
nutritional deficiencies
individual lifestyle patterns
food preferences
```

As a result, users often receive diet plans that are unsuitable for their health conditions or difficult to maintain over time.

---

## 1.3 Objectives

The primary objectives of this project are:

```
Design a rule-based nutrition planning system
Generate diet plans based on medical conditions
Integrate AI-assisted recipe generation
Apply machine learning for meal recommendations
Develop a user-friendly web application
```

---

## 1.4 Scope of the Project

The scope of this system includes:

```
personalized nutrition planning
medical-condition-aware diet recommendations
AI-generated recipes
interactive meal planning interface
```

The system does not aim to replace professional medical advice but rather to provide supportive dietary guidance.

---

## 1.5 Organization of the Report

This report is organized as follows:

```
Chapter 1 Introduction
Chapter 2 Literature Review
Chapter 3 Methodology
Chapter 4 System Design
Chapter 5 Implementation
Chapter 6 Evaluation
Chapter 7 Results
Chapter 8 Conclusion
```

---

# CHAPTER 2

# LITERATURE REVIEW

## 2.1 Existing Diet Planning Applications

Modern diet applications such as:

* MyFitnessPal
* Noom

provide calorie tracking and dietary recommendations.

However, these applications primarily focus on calorie management rather than medical-condition-based diet planning.

---

## 2.2 Medical Nutrition Guidelines

Medical nutrition guidelines emphasize the importance of dietary modifications for managing chronic diseases.

Examples include:

```
low sodium diet for hypertension
controlled carbohydrate intake for diabetes
high fiber diets for digestive health
```

These guidelines form the basis of the rule engine implemented in the proposed system.

---

## 2.3 AI in Nutrition Systems

Artificial intelligence techniques such as machine learning and recommendation systems are increasingly used in healthcare and nutrition applications.

AI-driven systems can analyze user behavior, preferences, and health data to generate personalized recommendations.

---

## 2.4 Limitations of Existing Systems

Despite technological advancements, many existing solutions still lack:

```
medical-condition-aware diet generation
dynamic meal personalization
AI-powered recipe generation
```

The proposed system addresses these limitations.

---

# CHAPTER 3

# METHODOLOGY

## 3.1 System Development Approach

The system was developed using an iterative design approach, focusing on modular architecture and incremental improvements.

---

## 3.2 Data Collection

Data sources include:

```
nutrition datasets
food composition tables
medical diet guidelines
```

---

## 3.3 System Modules

The system consists of several modules:

```
user onboarding module
rule engine module
food filtering module
meal generation module
AI components
```

---

## 3.4 Decision Framework

The system combines:

```
rule-based expert system
machine learning model
AI-powered services
```

---

# CHAPTER 4

# SYSTEM DESIGN

## 4.1 System Architecture

(Insert system architecture diagram)

---

## 4.2 Database Architecture

(Insert ER diagram)

Tables include:

```
users
foods
conditions
meal_plans
user_preferences
nutrition_constraints
```

---

## 4.3 Backend Architecture

The backend system exposes REST APIs for:

```
user authentication
meal generation
recipe generation
nutrition insights
```

---

## 4.4 User Interface Design

Main UI components include:

```
landing page
onboarding screens
dashboard
meal plan page
recipe page
```

---

# CHAPTER 5

# IMPLEMENTATION

## 5.1 Onboarding System

The onboarding module collects user health data including body metrics, medical conditions, and dietary preferences.

---

## 5.2 Rule Engine

The rule engine converts medical conditions into nutrition constraints.

Example:

```
diabetes → carbohydrate limits
hypertension → sodium restriction
```

---

## 5.3 Food Filtering Algorithm

Food items are filtered according to:

```
nutrition constraints
diet style
allergies
temporary conditions
```

---

## 5.4 Meal Generation System

Meals are constructed using predefined templates such as:

```
protein + carbohydrate + vegetable
```

---

## 5.5 AI Components

AI modules include:

```
recipe generation
nutrition chatbot
meal recommendation system
```

---

## 5.6 Machine Learning Model

The machine learning model predicts user meal preferences based on historical interactions.

---

# CHAPTER 6

# EVALUATION

## 6.1 Functional Testing

Test cases include:

```
meal plan generation
rule engine validation
recipe generation
```

---

## 6.2 Performance Analysis

Performance metrics include:

```
response time
system scalability
```

---

## 6.3 ML Model Evaluation

Evaluation metrics:

```
accuracy
precision
recall
F1 score
```

---

# CHAPTER 7

# RESULTS AND DISCUSSION

Results demonstrate that the system successfully generates personalized diet plans while maintaining nutritional safety constraints.

---

# CHAPTER 8

# CONCLUSION AND FUTURE WORK

## Conclusion

The project demonstrates the feasibility of combining medical nutrition rules, machine learning, and artificial intelligence to generate personalized diet plans.

---

## Future Work

Potential future improvements include:

```
mobile application development
integration with wearable devices
real-time health monitoring
larger training datasets
```

---

# REFERENCES

Include references to:

```
nutrition research papers
machine learning literature
healthcare AI studies
```

---

# APPENDICES

Examples:

```
Food dataset
API documentation
Rule engine configuration
Sample meal plans
```