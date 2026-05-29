# ParkEase Architecture

ParkEase follows a microservices architecture because the platform has multiple business areas that can evolve independently: authentication, parking lots, spots, bookings, payments, vehicles, notifications, and analytics.

## High-Level Design

```mermaid
flowchart LR
    Frontend["Angular Frontend"] --> Gateway["API Gateway"]
    Gateway --> Eureka["Eureka Discovery Server"]
    Gateway --> Auth["Auth Service"]
    Gateway --> Lot["Parking Lot Service"]
    Gateway --> Spot["Spot Service"]
    Gateway --> Booking["Booking Service"]
    Gateway --> Payment["Payment Service"]
    Gateway --> Vehicle["Vehicle Service"]
    Gateway --> Notification["Notification Service"]
    Gateway --> Analytics["Analytics Service"]
```

## Why Microservices?

The project uses microservices so each responsibility stays separate and easier to explain, test, maintain, and scale.

- `auth-service` handles users, login, JWT, and roles.
- `parkinglot-service` handles parking lot registration and approval.
- `spot-service` handles individual parking spaces and their status.
- `booking-service` handles reservation lifecycle.
- `payment-service` handles payment records and receipts.
- `notification-service` handles user notifications.
- `vehicle-service` handles driver vehicles.
- `analytics-service` handles reporting.

If one domain changes, the whole backend does not need to be rewritten. For example, payment logic can change without changing the vehicle service.

## Why API Gateway?

The frontend should not know every backend service port. It calls one URL:

```text
http://localhost:8080/api/v1
```

The API Gateway receives the request and forwards it to the correct service.

Example:

```text
/api/v1/bookings -> booking-service
/api/v1/payments -> payment-service
/api/v1/vehicles -> vehicle-service
```

This keeps the frontend simple and gives one place for cross-cutting concerns such as routing, logging, and token validation.

## Why Eureka?

Eureka is used for service discovery. Services register themselves with Eureka using their application names.

Instead of hardcoding only fixed URLs everywhere, the gateway can use service names such as:

```text
http://booking-service
http://payment-service
http://parkinglot-service
```

This is useful in microservices because service instances may move, restart, or scale. Eureka keeps track of which services are currently available.

## API Gateway vs Eureka

API Gateway and Eureka are not the same.

| Component | Role |
| --- | --- |
| API Gateway | Entry point for frontend requests |
| Eureka | Registry that tells where services are running |

Simple explanation:

```text
Frontend asks Gateway.
Gateway asks Eureka where the service is.
Gateway forwards the request to that service.
```

## Authentication Flow

1. User logs in using the frontend.
2. `auth-service` returns a JWT.
3. Frontend stores the token.
4. Angular interceptor adds `Authorization: Bearer <token>`.
5. Gateway validates and forwards the request.
6. Backend services also validate JWT for protected endpoints.
7. Internal service calls forward the token where required.

## Async Notification Flow

Some operations should not fail just because notification delivery is slow. For that reason, booking, payment, and parking lot operations can publish events to RabbitMQ.

```mermaid
flowchart LR
    Booking["Booking Service"] --> MQ["RabbitMQ"]
    Payment["Payment Service"] --> MQ
    Lot["Parking Lot Service"] --> MQ
    MQ --> Notification["Notification Service"]
```

This makes notifications asynchronous: the main operation can complete first, and notification handling can happen separately.
