# RinSetu — Quasar 5.0 PPT Submission Content Blueprint

Yes. I have now gone through **both PDFs properly**:

1.  **Quasar 5.0 Idea Submission Template** --- the exact 6-slide
    structure (Slide 0 team details + 5 mandatory slides).
2.  **FINTECH Problem Statement PDF** --- the original Recover-IQ
    requirements, including the essential features and expected outcome.

The previous recommendations were too generic. We need to structure the
PPT around what the judges are actually evaluating, and ensure that the
**first 2--3 slides communicate the product, its workflow, and technical
innovation immediately.**

## First: What the template actually requires

The template has exactly these slides. We cannot add separate slides for
research, references, APIs, or screenshots unless we fit them into these
five.

  -----------------------------------------------------------------------
  Slide                   Template heading        What judges should
                                                  understand
  ----------------------- ----------------------- -----------------------
  0                       Team Information        Who we are and which PS
                                                  we selected

  1                       Proposed Solution       What RinSetu does,
                                                  how it solves the
                                                  problem, and its USP

  2                       Technical Approach      How we are building it,
                                                  architecture,
                                                  technologies,
                                                  implementation

  3                       Feasibility & Viability Can it actually work?
                                                  Risks, limitations,
                                                  resources, scale,
                                                  security

  4                       Impact & Benefits       Who benefits, why it
                                                  matters, measurable
                                                  outcomes

  5                       Business Model & Market Who will pay,
                          Analysis                competitors, advantage,
                                                  revenue, pitch video
  -----------------------------------------------------------------------

The original PS specifically demands a demonstrable mobile-first
recovery application, a shared case record, explainable prioritisation,
field/digital recovery, visibility, compliance, and a credible path from
pilot to scale.

------------------------------------------------------------------------

# Slide 0 --- Team Information

### Keep this page simple

Display only:

-   Team name
-   Project title: **RinSetu — AI-Powered, Transparent Loan Recovery & Resolution Platform**
-   Problem Statement ID
-   PS Domain: Fintech
-   Country: India
-   Team leader's name
-   All team members' names

**Do not add:** problem explanation, features, technology, or abstract
AI graphics filling the slide. This is only the identification page.

------------------------------------------------------------------------

# Slide 1 --- Proposed Solution

This is the **most important slide in the entire PPT**. A judge should
understand the product in 15--20 seconds without you speaking.

### Recommended layout

-   **LEFT --- 40%**
    -   Problem understanding
    -   What RinSetu is
    -   How we solve it
    -   Our innovation
    -   Key features
-   **RIGHT --- 60%**
    -   Vertical end-to-end workflow
    -   Account → Risk → Route → Action → Verification → Resolution
-   **BOTTOM STRIP**
    -   Prototype link
    -   Demo video link
    -   USP tagline

## Left side --- Exactly what it needs to communicate

Divide the left side into these five content blocks:

### 1. Problem understanding --- 2--3 bullets

Mention the actual operational problems, not generic "financial
institutions need AI":

-   Overdue accounts managed through disconnected spreadsheets and
    delayed updates.
-   Field visits lack trustworthy, verifiable records.
-   Uniform recovery strategies waste time and resources.
-   Promises, disputes and payments are not tracked consistently across
    teams.
-   Compliance and borrower interactions are difficult to audit.

These directly correspond to the problem description in the PS.

### 2. What RinSetu actually is

Explain the product concept in a small paragraph:

-   A unified debt-recovery management platform.
-   Each overdue account has one persistent case record.
-   Agents, managers and executives operate on the same record through
    different role-based portals.
-   Every action, visit, promise, dispute and payment status is
    connected to that case.

This is crucial: **don't describe it as merely an AI debt prediction
website.** The product is a recovery execution and coordination
platform, with AI supporting its decisions.

### 3. Our approach --- 4 steps

Use numbered blocks:

1.  **Understand** --- Import overdue accounts and consolidate them into
    unique cases.
2.  **Prioritise** --- Calculate risk, explain the factors and determine
    the appropriate recovery channel.
3.  **Execute** --- Assign cases, perform field visits, send digital
    reminders and record borrower responses.
4.  **Resolve** --- Verify payments, track promises, resolve disputes
    and update recovery intelligence.

### 4. USP --- Give it its own highlighted block

Your strongest differentiator should be:

## Two-sided verification of field activity

The borrower receives a summary of the agent's recorded interaction and
can:

-   Confirm the record
-   Correct inaccurate information
-   Deny the interaction details
-   Report that cash was already paid

A disputed or mismatched record is sent for manager review instead of
being blindly accepted.

**Important:** This is the feature that deserves visual emphasis. GPS
alone, AI risk scoring alone, or dashboards alone are not sufficiently
distinctive.

### 5. Key features --- compact icon strip

Include 6--8 features, not the entire requirement list:

-   Explainable risk prioritisation
-   Intelligent case allocation
-   GPS-verified field visits
-   Voice-based multilingual notes
-   Borrower verification
-   Promise-to-pay tracking
-   Secure payment confirmation
-   Offline-first agent workflow

These are your product's visible capabilities.

## Right side --- Exact diagram to display

The diagram should be **vertical, large and central**. Don't squeeze a
tiny horizontal flowchart into the slide.

``` text
┌─────────────────────────────────────────────┐
│ 1 · ACCOUNT INTAKE                          │
│ CSV upload → validation → duplicate check   │
│ → unique case                               │
└─────────────────────────────────────────────┘
                     ↓
┌─────────────────────────────────────────────┐
│ 2 · INTELLIGENT PRIORITISATION              │
│ Risk score + explanation + overdue bucket   │
│ + priority queue                            │
└─────────────────────────────────────────────┘
                     ↓
       ┌──────────────────┬──────────────────┐
       │   LOWER RISK     │   HIGHER RISK    │
       │ Digital self-cure│  Field recovery  │
       │ Reminder         │  Allocate        │
       │ Payment link     │  Visit           │
       └──────────────────┴──────────────────┘
                     ↓
┌─────────────────────────────────────────────┐
│ 3 · FIELD INTERACTION                       │
│ GPS + timestamp + voice/text note           │
│ + borrower statement                        │
└─────────────────────────────────────────────┘
                     ↓
┌─────────────────────────────────────────────┐
│ 4 · BORROWER VERIFICATION                   │
│ Confirm / Correct / Deny / Cash Paid        │
└─────────────────────────────────────────────┘
                     ↓
       ┌──────────────────┬──────────────────┐
       │      MATCH       │    MISMATCH      │
       │ Promise tracking │ Case paused      │
       │ Payment check    │ Manager review  │
       └──────────────────┴──────────────────┘
                     ↓
┌─────────────────────────────────────────────┐
│ 5 · VERIFIED RESOLUTION                     │
│ Gateway-confirmed payment / promise         │
│ fulfilled / dispute resolved                │
└─────────────────────────────────────────────┘
                     ↓
┌─────────────────────────────────────────────┐
│ AUDIT TRAIL + REVIEWED LEARNING             │
│ Outcome updates the case; approved outcomes │
│ inform future prioritisation                │
└─────────────────────────────────────────────┘
```

**This flow must be the visual centerpiece, rather than generic
illustrations.**

### Bottom of Slide 1

Leave a narrow strip for:

-   `LIVE PROTOTYPE: [short link / QR]`
-   `DEMO VIDEO: [short link / QR]`
-   One short product tagline.

Don't put API keys, reference papers or competitor pricing here.

------------------------------------------------------------------------

# Slide 2 --- Technical Approach

This slide should answer:

> How are we technically building RinSetu, what technologies power it,
> and where exactly are ML, NLP and Explainable AI used?

This should be your **architecture-heavy slide**. Avoid lengthy
paragraphs explaining technology names. Show where each technology sits
in the product and what it does.

## Layout

``` text
┌──────────────────────────────────────────────────────┐
│                    USER INTERFACES                    │
│ Agent PWA | L2 Manager | L1 Manager | Executive       │
│ | Borrower verification                               │
└──────────────────────────────────────────────────────┘
                           ↓
┌──────────────────────────────────────────────────────┐
│                 APPLICATION BACKEND                  │
│                  Node.js + Express                    │
│ Auth | Roles | Cases | Allocation | Visits | Payments │
│ Disputes | Compliance | Audit                         │
└──────────────────────────────────────────────────────┘
                           ↓
          ┌────────────────┴────────────────┐
          ↓                                 ↓
┌────────────────────────┐     ┌────────────────────────┐
│      RULE ENGINE       │     │    AI INTELLIGENCE     │
│ DPD buckets            │     │ ML risk prediction     │
│ Compliance restrictions│     │ NLP note extraction   │
│ Channel decisions      │     │ SHAP explanations      │
│ Allocation rules       │     │ Sentiment analysis     │
└────────────────────────┘     └────────────────────────┘
          └────────────────┬────────────────┘
                           ↓
          ┌────────────────┴────────────────┐
          ↓                                 ↓
┌────────────────────────┐     ┌────────────────────────┐
│       DATABASE         │     │   EXTERNAL SERVICES    │
│ SQLite → PostgreSQL    │     │ Gemini API             │
│ Cases and users        │     │ Razorpay test mode     │
│ Notes, promises        │     │ Browser speech + GPS   │
│ Disputes, audit        │     │ OpenStreetMap          │
└────────────────────────┘     └────────────────────────┘

┌──────────────────────────────────────────────────────┐
│ MOBILE OFFLINE LAYER                                  │
│ Local cache → queued actions → safe synchronisation  │
└──────────────────────────────────────────────────────┘
```

This is the architecture you should visually redraw, but your actual
diagram should be more detailed, with arrows showing which service sends
data to which other service.

## What to show around the architecture

I recommend dividing the remaining space into three small sections.

### A. AI/ML innovation --- clearly explain the actual use

Don't just put "AI / ML / NLP / RAG" logos.

Display a compact table that shows **input → technology → output → how
it is used**.

  -----------------------------------------------------------------------
  AI technique      Input             Output            Product usage
  ----------------- ----------------- ----------------- -----------------
  Machine Learning  Historical        Probability /     Prioritise cases
                    repayment         risk estimate     
                    features                            

  Explainable AI    Model             Contributing      Explain why a
                    prediction +      factors           case is
                    features                            prioritised

  NLP               Agent's           Reason, promised  Structured case
                    voice/text note   date, summary     updates

  Sentiment         Borrower          Sentiment         Aggregate
  analysis          statements        indicator         recovery
                                                        sentiment

  RAG *(optional)*  Lender policies   Source-grounded   Policy assistance
                    and recovery      answer            
                    guidelines                          
  -----------------------------------------------------------------------

### The ML part needs to be credible

Show this process as a mini-pipeline:

``` text
Historical / synthetic repayment dataset
                  ↓
Feature engineering → Train / validation split
                  ↓
Logistic Regression + model comparison
                  ↓
Payment probability / risk estimate
                  ↓
SHAP → explainable factors → human review
```

**Features to consider for the model:**

-   Days past due
-   Number of missed instalments
-   Outstanding amount / overdue amount
-   Previous repayment behaviour
-   Previous promise-to-pay outcomes
-   Case history

Do not use caste, religion, gender, or other inappropriate
discriminatory characteristics.

Use synthetic data initially and explicitly identify it as synthetic.
Don't claim that a synthetic model has achieved real-world predictive
accuracy.

### B. Development technology stack

Display logos or a compact tech stack row:

  Layer               Technology
  ------------------- ---------------------------------
  Frontend            React + Vite + Tailwind CSS
  Mobile/offline      PWA + IndexedDB/Dexie
  Backend             Node.js + Express
  Main prototype DB   SQLite
  Scalable DB         PostgreSQL
  ML service          Python + FastAPI + scikit-learn
  Explainability      SHAP
  NLP                 Gemini API
  Maps                Leaflet + OpenStreetMap
  Location            Browser Geolocation API
  Voice input         Web Speech API
  Authentication      JWT + bcrypt
  Payment             Razorpay Test Mode
  Charts              Recharts
  Validation          Zod
  Testing             Playwright

These technologies should only be displayed as planned components if you
intend to implement them.

### C. Technical innovation

Highlight these 4 innovations:

1.  **Explainable prioritisation** --- scores accompanied by
    interpretable contributing factors.
2.  **Human-verified AI extraction** --- AI converts statements into
    structured information, but agents verify it.
3.  **Two-sided case integrity** --- borrower verification affects
    dispute handling and the reliability of field records.
4.  **Outcome-based learning** --- reviewed recovery outcomes can
    improve future prioritisation, rather than blindly retraining on
    unverified records.

------------------------------------------------------------------------

## Where to put API tools and research references?

Don't display API keys. API keys are credentials, and should never
appear in the PPT or demo screenshots.

Show the services you intend to integrate:

**External integrations**

-   Gemini --- note understanding and NLP
-   Razorpay --- payment links and payment confirmation
-   Web Speech API --- voice-to-text
-   Geolocation API --- visit location capture
-   Leaflet / OpenStreetMap --- mapping
-   Email service --- borrower/manager notifications

Add a small references line at the bottom of Slide 2 for the research
underpinning your technical design. For example, the ML methodology,
explainability method, speech technology and any technical architecture
papers you actually read.

The full reference URLs can be included as clickable hyperlinks, or
placed on the relevant slide as compact source citations. Do not create
a sixth references slide.

------------------------------------------------------------------------

# Slide 3 --- Feasibility & Viability

The purpose of this slide is to convince judges that this isn't just an
attractive idea with unrealistic AI promises.

Organise it into **four quadrants**, plus a bottom risk strip.

## Quadrant 1 --- Technical feasibility

Show why each component is implementable:

-   Web-based role portals with a mobile-first agent PWA.
-   Rule-based prioritisation can work before an ML model is trained.
-   ML risk prediction can be introduced using a structured repayment
    dataset.
-   NLP can convert voice/text statements into structured information.
-   Maps and GPS use browser capabilities and open mapping libraries.
-   Payment workflow can be demonstrated using sandbox/test
    transactions.
-   Offline actions can be queued and synchronised.

## Quadrant 2 --- Economic feasibility

Display a simple cost model:

  Component   Prototype cost approach
  ----------- -------------------------------------------
  Hosting     Free-tier deployment
  Database    Local SQLite initially
  Mapping     OpenStreetMap + Leaflet
  AI          Free-tier API limits / limited test usage
  Voice       Browser speech API
  Payment     Sandbox/test mode
  Messaging   Simulated messages initially

The point is not claiming production is free. The point is showing that
you can build and demonstrate the complete core workflow with low
initial infrastructure cost.

## Quadrant 3 --- Operational feasibility

Show a small flow:

**One lender → one branch → limited agents → pilot portfolio → feedback
→ expansion**

Mention the initial requirements:

-   CSV-based onboarding
-   Minimal staff training
-   Agent mobile access
-   Manager-controlled case assignment
-   Standardised notes and visit records
-   Simple escalation workflow

## Quadrant 4 --- Security and scalability

This deserves a separate visual box.

### Security

Display these security controls:

-   Role-based access control
-   Password hashing
-   Backend permission enforcement
-   Masked borrower information
-   HTTPS
-   Protected/expiring borrower verification links
-   Audit logging
-   Data retention and deletion policy
-   Encryption for sensitive information
-   Secure API key management

### Scalability

Use a small architecture transition:

``` text
┌────────────────────────────────────┐
│ PROTOTYPE                           │
│ Single deployment · SQLite          │
│ Synthetic portfolio                 │
└────────────────────────────────────┘
                  ↓
┌────────────────────────────────────┐
│ PILOT                               │
│ PostgreSQL · Cloud deployment       │
│ One branch · Real authorised data   │
└────────────────────────────────────┘
                  ↓
┌────────────────────────────────────┐
│ SCALE                               │
│ Multi-branch · Multi-region         │
│ Multiple portfolios · Integrations  │
│ Distributed services where required │
└────────────────────────────────────┘
```

Do not claim the current SQLite prototype is already
enterprise-scalable. Explain the migration path.

## Bottom strip --- Challenges and mitigation

Use a 4-column table:

  -----------------------------------------------------------------------
  Challenge                           Mitigation
  ----------------------------------- -----------------------------------
  Poor connectivity                   Offline queue + safe sync

  AI inaccuracies                     Agent confirmation + rule fallback

  Location spoofing/inaccuracy        GPS capture + timestamp +
                                      verification safeguards

  Incorrect payment state             Gateway verification + idempotency

  Borrower disputes                   Pause case + manager review

  Synthetic training data             Pilot validation before real
                                      deployment
  -----------------------------------------------------------------------

This slide directly covers the template's technical, economic,
operational feasibility, risks, limitations and resources.

------------------------------------------------------------------------

# Slide 4 --- Impact & Benefits

This slide shouldn't repeat the technical features.

It should answer:

> Who will benefit from RinSetu, and what measurable difference can it
> make?

## Layout: Four stakeholders

### FIELD AGENTS

-   Prioritised daily worklist
-   Reduced unnecessary visits
-   Complete borrower history
-   Faster note recording
-   Better offline access

### MANAGERS

-   Live case visibility
-   Allocation control
-   Verified field activity
-   Dispute management
-   Promise tracking

### BORROWERS

-   Clear interaction records
-   Payment options
-   Ability to correct records
-   Dispute channel
-   More accountable interactions

### LENDERS / EXECUTIVES

-   Portfolio-wide visibility
-   Better allocation decisions
-   Recovery performance insights
-   Lower operational wastage potential
-   Audit-ready records

## Underneath --- Social, Economic, Environmental impact

Use three horizontal cards.

### Social

-   Transparent borrower interactions
-   Fairer and more accountable recovery process
-   Recorded disputes and borrower corrections
-   Better access to digital resolution

### Economic

-   Potential reduction in unnecessary field visits
-   Improved agent productivity
-   Faster tracking of promises and overdue cases
-   Better operational decision-making

### Environmental

-   Fewer unnecessary travel journeys
-   Reduced fuel consumption
-   Digital documentation instead of paper-based workflows

## The most important section: measurable expected outcomes

Instead of writing unsupported claims such as "40% better recovery",
create a KPI strip:

  KPI                  How we measure it
  -------------------- ------------------------------------------------
  Recovery rate        Amount recovered / overdue amount
  Cost per recovery    Recovery operational cost / recovered accounts
  Field productivity   Cases handled / agent
  Visit verification   Verified visits / recorded visits
  Promise fulfilment   Kept promises / total promises
  Dispute resolution   Resolved disputes / total disputes
  Digital self-cure    Digital-channel repayments / digital cases
  Contact efficiency   Successful resolution / total contacts

Label these as **pilot evaluation metrics**, not results.

The original PS specifically asks for collection rate, ageing, cost per
recovery, agent performance, field activity and learning from outcomes.

### Scalability belongs here too---but briefly.

Show:

`1 Branch → Multiple Branches → Regional Operations → Multi-Lender Platform`

Security is primarily Slide 3. Scalability transition can appear on
Slide 3, and the resulting impact can appear on Slide 4.

------------------------------------------------------------------------

# Slide 5 --- Business Model & Market Analysis

This slide should show that RinSetu is not only technically possible,
but has a real customer, a market, and a way to earn revenue.

The template explicitly requires the value proposition, target
customers, revenue streams, cost structure, competitor comparison,
competitive advantage, and the pitch video link.

## Recommended layout

-   **TOP --- MARKET OPPORTUNITY**
    -   Target customer
    -   Customer pain
    -   RinSetu's value
-   **LEFT --- COMPETITORS**
    -   Credgenics
    -   Mobicule
    -   LeadSquared
    -   Feature comparison
-   **RIGHT --- BUSINESS MODEL**
    -   Subscription
    -   Per-agent pricing
    -   Pilot offer
    -   Revenue streams
-   **BOTTOM --- GO-TO-MARKET + PITCH VIDEO**
    -   Initial pilot
    -   Customer acquisition
    -   Expansion
    -   Video link

## 1. Target market

Don't claim "all banks in India" as your initial customer.

Your initial customer segment should be:

-   Small and mid-sized NBFCs
-   Microfinance institutions
-   Regional lenders
-   Loan collection teams with field agents
-   Institutions still relying heavily on spreadsheets, manual
    allocation and disconnected reporting

The primary decision-makers you would sell to:

-   Collection managers
-   Operations heads
-   Branch managers
-   NBFC management
-   Recovery department heads

------------------------------------------------------------------------

## 2. Competitor analysis

You need to compare actual existing products---not claim that nobody
else has AI, GPS, offline support or digital collections.

### Three competitors worth comparing

**Credgenics**

Strengths: Digital and field collections, ML-based recovery
intelligence, communication channels, payment links, analytics, legal
workflows and enterprise functionality.

Pricing: Quote-based; public list price not available in the sources
checked.

**Mobicule mCollect**

Strengths: Field collections, geo-tagging, offline capabilities, digital
collections, contact centre and recovery workflows.

Pricing: Quote-based.

**LeadSquared**

Strengths: CRM, workflow automation, field operations, analytics,
integrations and enterprise capabilities.

Pricing: Public Sales CRM prices include ₹2,500/user/month for Sales Pro
and ₹5,000/user/month for Sales Super, billed annually; specialised
Field Operations pricing may require a quote.

### Comparison table to display

  ---------------------------------------------------------------------------------------
  Capability       Credgenics       Mobicule         LeadSquared         RinSetu
  ---------------- ---------------- ---------------- ------------------- ----------------
  Field recovery   ✓                ✓                ✓                   ✓

  Digital          ✓                ✓                ✓                   ✓
  collections                                                            

  Analytics /      ✓                ✓                ✓                   ✓
  prioritisation                                                         

  Offline field    Available        Available        Product-dependent   Planned
  work                                                                   

  GPS tracking     Available        Available        Product-dependent   Planned

  Borrower         Verify in        Verify in        Verify in product   Core
  verification of  product research product research research            differentiator
  visit notes                                                            

  Borrower         Research         Research         Research required   Core
  correction →     required         required                             differentiator
  review workflow                                                        

  Explainable      Research exact   Research exact   Research exact      Planned
  case-level       implementation   implementation   implementation      
  decision                                                               
  ---------------------------------------------------------------------------------------

**Important:** Don't use the comparison to falsely state that
competitors don't have a feature. Use "not verified in publicly reviewed
materials" where you haven't confirmed it.

Your competitive advantage is the **way you combine borrower
verification of field records, explainable prioritisation,
dispute-triggered review, and an auditable shared case workflow**---not
the claim that competitors have no AI.

### Current market evidence

The public information I found supports this positioning:

-   Credgenics is a comprehensive debt collection and resolution
    platform and does not disclose standard pricing publicly.
-   Mobicule mCollect offers digital, field and recovery workflows with
    offline/geo-tagging features; pricing is quote-based.
-   LeadSquared has publicly listed CRM pricing, while specialised field
    operations pricing is not necessarily published.

The market is already validated. Your presentation should position
RinSetu as a simpler, focused, transparent recovery workflow---not as
a competitor claiming to replace every enterprise product.

------------------------------------------------------------------------

## 3. Business model

Display three revenue streams.

### Primary --- SaaS subscription

Charge lenders based on:

-   Number of agents
-   Number of active cases
-   Number of branches
-   Feature tier

A simple proposed pricing model to explore:

  Plan         Target                      Proposed pricing
  ------------ --------------------- ----------------------
  Pilot        1 branch                    Free for 30 days
  Starter      Small recovery team     ₹999 / agent / month
  Growth       Multi-branch lender           Custom pricing
  Enterprise   Larger lender                   Custom quote

These are **our proposed prices, not verified market prices**. We need
to validate willingness to pay through interviews.

### Additional revenue

-   Setup and onboarding
-   Premium analytics
-   Integrations with lender systems
-   Additional AI usage
-   White-label deployment

### Cost structure

-   Cloud infrastructure
-   Database and backups
-   AI inference
-   Messaging
-   Payment gateway costs
-   Maintenance and customer support
-   Integration costs

------------------------------------------------------------------------

## 4. Market entry strategy

Keep this as a vertical 4-step graphic.

``` text
┌──────────────────────────────────────────┐
│ 01 — VALIDATE                            │
│ Interview collection agents, managers    │
│ and small NBFCs. Identify workflow pain. │
└──────────────────────────────────────────┘
                    ↓
┌──────────────────────────────────────────┐
│ 02 — PILOT                               │
│ One branch, limited portfolio, small     │
│ agent team. Test intake, field tracking  │
│ and verification.                        │
└──────────────────────────────────────────┘
                    ↓
┌──────────────────────────────────────────┐
│ 03 — CONVERT                             │
│ Use measured pilot outcomes to sell a    │
│ subscription to the lender.              │
└──────────────────────────────────────────┘
                    ↓
┌──────────────────────────────────────────┐
│ 04 — EXPAND                              │
│ Additional branches, regional operations,│
│ lender integrations, more languages and  │
│ advanced analytics.                     │
└──────────────────────────────────────────┘
```

## 5. Pitch video link

The template specifically requires a 1--2 minute video on this slide.

Place this in the bottom-right:

-   A QR code
-   A short shareable video link
-   A small play icon

The video should show, in order:

1.  Problem
2.  RinSetu overview
3.  Case intake and scoring
4.  Agent assignment and visit
5.  Borrower verification
6.  Payment/dispute resolution
7.  USP and impact

------------------------------------------------------------------------

# Where should research papers, APIs, references and prototype links go?

Since the template has no separate references page, use this placement:

  -----------------------------------------------------------------------
  Material                Slide                   How to display
  ----------------------- ----------------------- -----------------------
  Prototype website       Slide 1                 Short link + QR

  Demo video              Slide 1 optional,       Link / QR
                          required pitch video    
                          Slide 5                 

  System architecture     Slide 2                 Main architectural
                                                  diagram

  ML research             Slide 2                 Tiny citations beside
                                                  ML methodology

  XAI / SHAP references   Slide 2                 Citation below
                                                  explainability block

  NLP / multilingual      Slide 2                 Citation near NLP
  speech research                                 pipeline

  RBI compliance          Slide 3                 Small source footnote
  references                                      beside compliance

  Market research         Slide 5                 Competitor comparison
                                                  sources

  API integrations        Slide 2                 Integration block

  API credentials         **Nowhere**             Never put keys in the
                                                  PPT

  Open-source libraries   Slide 2                 Technology stack

  Pricing research        Slide 5                 Pricing comparison +
                                                  source

  Market expansion        Slide 5                 Go-to-market flow
  -----------------------------------------------------------------------

------------------------------------------------------------------------

# Final content checklist --- what each slide must contain

Use this checklist before submitting.

## Slide 0 --- Team

-   [ ] Team name
-   [ ] Project name: RinSetu
-   [ ] PS ID and domain
-   [ ] Country
-   [ ] Team leader and members

## Slide 1 --- Proposed Solution

-   [ ] Clear problem understanding
-   [ ] What RinSetu is
-   [ ] Four-step solution approach
-   [ ] Vertical workflow diagram
-   [ ] Risk-based channel split
-   [ ] Borrower verification flow
-   [ ] Mismatch → manager review
-   [ ] Six to eight core features
-   [ ] Unique Selling Point highlighted
-   [ ] Prototype link / QR space

## Slide 2 --- Technical Approach

-   [ ] Complete system architecture diagram
-   [ ] All user portals
-   [ ] Frontend + backend + database
-   [ ] ML model pipeline
-   [ ] Explainable AI / SHAP
-   [ ] NLP note extraction
-   [ ] Sentiment analysis
-   [ ] Offline architecture
-   [ ] Technology stack
-   [ ] External APIs
-   [ ] Innovation highlights
-   [ ] Selected technical references

## Slide 3 --- Feasibility & Viability

-   [ ] Technical feasibility
-   [ ] Economic feasibility
-   [ ] Operational feasibility
-   [ ] Security
-   [ ] Scalability / migration path
-   [ ] Challenges and mitigation
-   [ ] Prototype limitations

## Slide 4 --- Impact & Benefits

-   [ ] Agent benefits
-   [ ] Manager benefits
-   [ ] Borrower benefits
-   [ ] Lender benefits
-   [ ] Social impact
-   [ ] Economic impact
-   [ ] Environmental impact
-   [ ] Measurable KPIs
-   [ ] Expected outcomes, not fabricated results

## Slide 5 --- Business Model & Market

-   [ ] Target market
-   [ ] Customer persona
-   [ ] Competitor comparison
-   [ ] Competitive differentiation
-   [ ] Proposed pricing
-   [ ] Revenue streams
-   [ ] Cost structure
-   [ ] Market-entry strategy
-   [ ] Expansion strategy
-   [ ] Pitch video link / QR

------------------------------------------------------------------------

## My recommendation for how the PPT should feel

The template already has a black background with orange accents. Keep
that style.

-   **Slide 1:** Product story + vertical solution flow.
-   **Slide 2:** Technical architecture + ML pipeline. This should be
    your most technical slide.
-   **Slide 3:** Four feasibility blocks + security + risks.
-   **Slide 4:** Stakeholders + measurable impact.
-   **Slide 5:** Competitors + business model + go-to-market.

Avoid long paragraphs, huge decorative AI illustrations, meaningless AI
icons, or claims such as "100% accuracy", "revolutionary", "world's
first" and fabricated impact statistics.

The judges should understand the product by Slide 1, see that you
genuinely know how you're building it by Slide 2, and believe it can
work by Slide 3.

**One final important point:** the Quasar template explicitly prohibits
AI-generated PPT content. Use this as your content planning and research
blueprint, then have your team write the final slide wording yourselves
and verify every claim. The template also specifies five content slides
only and the filename format
`teamname_problemstatementnumber_projectname`.

The RinSetu PS has 17 essential requirement areas across intake,
scoring, routing, allocation, field/digital engagement, payments,
dashboards, offline, permissions, compliance, default classification,
sentiment and borrower-note capture. **We should make sure none of those
disappear just because the PPT is concise.**
