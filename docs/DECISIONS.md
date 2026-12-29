# Architecture Decision Records — DJV Run Club

This file records important decisions. Add a dated entry when a material decision changes.

## ADR-001: Browser-first OCR
**Decision:** Use PDF.js/pdf-lib and Tesseract.js in the administrator's browser for the MVP.

**Reason:** Avoid a dedicated OCR server and mandatory paid AI processing. The administrator's device performs processing while the application is open; saved data persists in Supabase.

**Trade-off:** OCR does not continue after the browser closes. Very large or complex files may be slow on low-powered devices.

## ADR-002: No Strava API integration
**Decision:** Use manually uploaded Strava screenshots.

**Reason:** Avoid OAuth, API approval, rate limits and integration maintenance.

**Trade-off:** Screenshot extraction is less reliable and less complete than structured activity API data.

## ADR-003: Admin-only application
**Decision:** No member login in the MVP.

**Reason:** The system is an internal management tool operated by the administrator.

**Trade-off:** Members cannot directly upload activities or view private dashboards themselves.

## ADR-004: Automatic activity classification with exceptions
**Decision:** Classify activities using the event date/time window. Automatically save reliable results; route ambiguous cases to an exception list.

**Reason:** Minimise routine administrative verification without silently assigning incorrect club participation.

**Trade-off:** A schedule match is an inference, not proof of physical attendance.

## ADR-005: Supabase and Vercel
**Decision:** Use managed services to reduce operational maintenance.

**Reason:** A small club does not need a self-managed server or database for the MVP.

**Trade-off:** Availability, pricing, quotas and terms depend on third-party providers.
