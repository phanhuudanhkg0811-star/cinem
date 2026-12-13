# 📊 Project Progress & Status Report

This document records the sprint-by-sprint progress, milestone tracking, and task velocity for the **Cinem** development team.

---

## 1. Project Information

| Property | Value |
|---|---|
| **Project Name** | Cinem – Cinema Ticket Booking & Theater Management System |
| **Group** | Group 01 |
| **Course** | Software Architecture & Engineering (FIT - HCMUS) |
| **Supervisor / Instructor** | MSc. Nguyen Le Hoang Dung |
| **Duration** | 10 Weeks (03/10/2026 – 12/12/2026) |

---

## 2. Team Roster & Allocation

| # | Full Name | Student ID | Primary Role | Core Responsibilities |
|---|---|---|---|---|
| 1 | **Phan Huu Danh** | 24120280 | Project Manager + FullStack | Project governance, Auth (JWT/RBAC), Redis Seat-Locking, Booking core, QR check-in, CI |
| 2 | **Phi Hoang Duc** | 24120248 | Full-Stack Developer | Customer Web UI (React + Vite + repository CSS), Seat selection map, Checkout & Payment UI, E-ticket |
| 3 | **Nguyen Van Cuong** | 24120274 | Full-Stack Developer | Admin Dashboard, Movie Catalog CRUD, Room layout editor, Showtime schedule, Counter F&B POS |
| 4 | **Dinh Sy Bao** | 24120262 | AI Engineer | PostgreSQL pgvector setup, RAG data ingestion, Gemini API integration, CinemBot chatbot |
| 5 | **Do Duc Duy Thang** | 24120442 | AI Engineer | Dynamic Pricing algorithm, Recommendation engine, AI showtime demand optimization |

---

## 3. Sprint Progress Tracking

### Sprint 1: Inception Phase (03/10/2026 – 23/10/2026)
* **Goal:** Finalize requirements, project proposal, architecture skeleton, and dev environment.
* **Deliverables:** PA0 (Proposal) & PA1 (Vision Document + SDP v1.0).

| Task Description | Assignee | Status | Deliverable / Notes |
|---|---|---|---|
| Register team & submit PA0 project idea | Phan Huu Danh | ✅ Done | Approved by instructor |
| Author Vision Document v1.0 | All members | ✅ Done | Submitted for PA1 |
| Author Software Development Plan (SDP v1.0) | Phan Huu Danh | ✅ Done | Submitted for PA1 |
| Scaffolding: Monorepo, Docker Compose, Spring Boot, React + Vite | All members | ✅ Done | Initial commit tagged |
| Team workflow setup (GitHub Flow, Jira, Slack) | Phan Huu Danh | ✅ Done | CONTRIBUTING conventions finalized |

* **Sprint 1 Outcome:** Milestone M1 successfully achieved on Moodle ahead of deadline.

---

### Sprint 2: Elaboration Phase (24/10/2026 – 07/11/2026) — *In Progress*
* **Goal:** Detailed Use Case specification (PA2), Architecture document (PA3), initial coding kickoff, and Internal Alpha (R0.1).
* **Deliverables:** PA2 (Deadline: 24/10), PA3 (Deadline: 07/11), Release R0.1 (Target: 30/10).

| Task Description | Assignee | Status | Deliverable / Notes |
|---|---|---|---|
| Author Use Case Model & Detailed Specs (UCS v1.0) | All members | ✅ Done | Submitted for PA2 on 24/10 |
| Implement Spring Security JWT & RBAC filters | Phan Huu Danh | 🟡 In Progress | Basic endpoints working |
| Implement Redis Seat-Lock Prototype (5m TTL) | Phan Huu Danh | 🟡 In Progress | Testing concurrency |
| Build Customer Web UI (Home, Movie Detail, Seat Map) | Phi Hoang Duc | 🟡 In Progress | Rendering with mock data |
| Implement Movie Catalog & Showtime CRUD APIs | Nguyen Van Cuong | 🟡 In Progress | Controller & Repository layer |
| Setup pgvector & Data Ingestion for CinemBot | Dinh Sy Bao | 🟡 In Progress | Ingestion script active |
| Design Recommendation & Dynamic Pricing Models | Do Duc Duy Thang | 🟡 In Progress | Formulating algorithms |
| Setup CI automated build pipeline on GitHub Actions | Phan Huu Danh | ✅ Done | `ci-dev.yml` active |

---

### Upcoming Sprints

* **Sprint 3 (08/11 – 21/11/2026):** End-to-end booking flow, payment sandboxes, CinemBot completion, Beta Release R0.5, PA4 submission.
* **Sprint 4 (22/11 – 05/12/2026):** Admin modules, F&B POS, QR camera check-in, Group booking, AI optimization, Release Candidate R0.9.
* **Sprint 5 (06/12 – 12/12/2026):** Final acceptance testing, bug fixing, User Manual, Docker deployment, live defense demo (PA5).

---

## 4. Revision History

| Version | Date | Author | Description |
|---|---|---|---|
| 1.0 | 24/10/2026 | Group 01 | Initial progress template. |
| 2.0 | 30/10/2026 | Group 01 | English translation and updated status for Sprint 1 completion and Sprint 2 tasks. |
