# VENU — Database Entity Relationship Overview

## Core Entity Relationships

```mermaid
erDiagram
    users ||--o{ oauth_accounts : has
    users ||--o{ user_sessions : has
    users ||--o{ bookings : places
    users ||--o{ favorites : saves
    users ||--o| user_preferences : has

    cities ||--o{ venues : contains
    cities ||--o{ user_preferences : selected_by

    categories ||--o{ events : categorizes

    venues ||--o{ venue_models : has_models
    venues ||--o{ venue_sections : divided_into
    venues ||--o{ venue_seats : contains
    venues ||--o{ venue_configurations : configured_as
    venues ||--o{ events : hosts

    venue_sections ||--o{ venue_seats : contains

    venue_seats ||--o{ seat_viewpoints : has_viewpoints
    venue_seats ||--o{ event_seat_inventory : tracked_in
    venue_seats ||--o{ booking_seats : booked_as

    venue_configurations ||--o{ seat_viewpoints : defines
    venue_configurations ||--o{ event_schedules : used_by

    events ||--o{ event_schedules : scheduled_as

    event_schedules ||--o{ event_pricing : priced_as
    event_schedules ||--o{ event_seat_inventory : inventory_for
    event_schedules ||--o{ bookings : booked_for

    ticket_categories ||--o{ event_pricing : defines_price
    ticket_categories ||--o{ event_seat_inventory : categorizes
    ticket_categories ||--o{ booking_seats : categorizes

    bookings ||--o{ booking_seats : contains
    bookings ||--o{ booking_status_history : tracks
    bookings ||--o{ payments : paid_by

    booking_seats ||--o| tickets : generates

    payments ||--o{ refunds : refunded_by
    payments ||--o{ payment_webhook_events : verified_by
```

## Inventory State Machine

```mermaid
stateDiagram-v2
    [*] --> AVAILABLE
    AVAILABLE --> HELD : User selects seat
    AVAILABLE --> BLOCKED : Admin blocks
    HELD --> SOLD : Payment confirmed
    HELD --> AVAILABLE : Hold expires / Released
    SOLD --> AVAILABLE : Refund completed
    BLOCKED --> AVAILABLE : Admin unblocks
```

## Booking State Machine

```mermaid
stateDiagram-v2
    [*] --> PENDING_PAYMENT
    PENDING_PAYMENT --> CONFIRMED : Payment captured
    PENDING_PAYMENT --> PAYMENT_FAILED : Payment failed
    PENDING_PAYMENT --> EXPIRED : Hold expired
    CONFIRMED --> CANCELLED : User cancels
    CONFIRMED --> REFUND_PENDING : Refund initiated
    PAYMENT_FAILED --> PENDING_PAYMENT : Retry
    REFUND_PENDING --> REFUNDED : Refund completed
    REFUND_PENDING --> PARTIALLY_REFUNDED : Partial refund
```

## Payment State Machine

```mermaid
stateDiagram-v2
    [*] --> CREATED
    CREATED --> PENDING : Order sent to gateway
    PENDING --> AUTHORIZED : Gateway authorized
    PENDING --> FAILED : Gateway failed
    AUTHORIZED --> CAPTURED : Payment captured
    CAPTURED --> REFUNDED : Full refund
    CAPTURED --> PARTIALLY_REFUNDED : Partial refund
```
